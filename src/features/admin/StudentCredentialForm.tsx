import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { X } from "lucide-react";
import { getSupabaseClient } from "@/auth/auth";
import { SchoolCredentialPreview } from "@/components/dashboard/SchoolCredentialPreview";
import type { RegisteredUser } from "./user-directory";
import {
  SCHOOL_CREDENTIALS_BUCKET,
  STUDENT_CREDENTIALS_TABLE,
  type StudentCredentialGroup,
  type StudentCredentialRecord,
} from "./student-credentials";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];

function createUploadFolderName() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function isUploadedFile(value: FormDataEntryValue | null): value is File {
  return value !== null && typeof value !== "string" && value.size > 0;
}

function getStudentCredentialError(error: unknown) {
  const errorCode =
    typeof error === "object" && error !== null && "code" in error ? error.code : null;
  const errorText =
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
      ? error.message.toLocaleLowerCase()
      : "";

  if (errorCode === "23505") return "La matrícula o el NSS ya están registrados.";
  if (errorCode === "42501" || errorText.includes("row-level security policy")) {
    return "Supabase bloqueó el guardado. Pide al administrador de la base de datos que revise las políticas RLS de student_credentials y school-credentials.";
  }
  if (errorText.includes("bucket not found")) {
    return `No existe el bucket privado "${SCHOOL_CREDENTIALS_BUCKET}".`;
  }
  return error instanceof Error ? error.message : "No se pudo guardar la credencial.";
}

export function StudentCredentialForm({
  profile,
  credential,
  groups,
  photoUrl,
  signatureUrl,
  onClose,
  onCreated,
}: {
  profile: RegisteredUser;
  credential: StudentCredentialRecord | null;
  groups: StudentCredentialGroup[];
  photoUrl: string | null;
  signatureUrl: string | null;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState(groups[0]?.id ?? "");
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(photoUrl);
  const [signaturePreviewUrl, setSignaturePreviewUrl] = useState<string | null>(signatureUrl);
  const photoObjectUrl = useRef<string | null>(null);
  const signatureObjectUrl = useRef<string | null>(null);
  const [draft, setDraft] = useState({
    enrollmentNumber: credential?.enrollment_number ?? "",
    nss: credential?.nss ?? "",
    curp: credential?.curp ?? "",
    address: credential?.address ?? "",
    bloodType: credential?.blood_type ?? "",
  });
  const selectedGroup = groups.find((group) => group.id === selectedGroupId);
  const displayName = profile.full_name || profile.email.split("@")[0] || "Alumno";

  useEffect(
    () => () => {
      if (photoObjectUrl.current) URL.revokeObjectURL(photoObjectUrl.current);
      if (signatureObjectUrl.current) URL.revokeObjectURL(signatureObjectUrl.current);
    },
    [],
  );

  const updatePreviewFile = (
    event: ChangeEvent<HTMLInputElement>,
    field: "photo" | "signature",
  ) => {
    const objectUrlRef = field === "photo" ? photoObjectUrl : signatureObjectUrl;
    const setPreviewUrl = field === "photo" ? setPhotoPreviewUrl : setSignaturePreviewUrl;
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    const file = event.currentTarget.files?.[0];
    if (!file) {
      setPreviewUrl(field === "photo" ? photoUrl : signatureUrl);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    objectUrlRef.current = objectUrl;
    setPreviewUrl(objectUrl);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    const form = event.currentTarget;

    if (!groups.length) {
      setErrorMessage("Asigna primero al alumno a un grupo para incluir ciclo y carrera.");
      return;
    }
    if (
      !selectedGroup ||
      selectedGroup.career_name === "Carrera sin asignar" ||
      !selectedGroup.school_year.trim() ||
      !selectedGroup.name.trim()
    ) {
      setErrorMessage("Selecciona un grupo con carrera y ciclo escolar asignados.");
      return;
    }
    const formData = new FormData(form);
    const enrollmentNumber = String(formData.get("enrollment_number") ?? "").trim();
    const nss = String(formData.get("nss") ?? "").trim();
    const curp = String(formData.get("curp") ?? "")
      .trim()
      .toUpperCase();
    const address = String(formData.get("address") ?? "").trim();
    const bloodType = String(formData.get("blood_type") ?? "");

    if (!enrollmentNumber || !address || !bloodType) {
      setErrorMessage("Completa matrícula, domicilio y tipo de sangre.");
      return;
    }
    if (!/^[0-9]{11}$/.test(nss)) {
      setErrorMessage("El NSS debe contener exactamente 11 dígitos.");
      return;
    }
    if (!/^[A-Z0-9]{18}$/.test(curp)) {
      setErrorMessage("La CURP debe contener exactamente 18 caracteres alfanuméricos.");
      return;
    }
    if (!credential?.photo_path && !isUploadedFile(formData.get("photo_file"))) {
      setErrorMessage("Carga una fotografía para completar la credencial.");
      return;
    }
    if (!credential?.signature_path && !isUploadedFile(formData.get("signature_file"))) {
      setErrorMessage("Carga una imagen de la firma del alumno para completar la credencial.");
      return;
    }

    setSaving(true);
    let supabase: ReturnType<typeof getSupabaseClient> | null = null;
    const uploadedFiles: string[] = [];

    try {
      supabase = getSupabaseClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error("Inicia sesión como administrador para continuar.");

      const { data: currentProfile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      if (profileError) throw profileError;
      if (currentProfile.role !== "admin") {
        throw new Error("Solo un administrador puede crear credenciales de alumnos.");
      }

      const storedPaths = {
        photo_path: credential?.photo_path ?? null,
        signature_path: credential?.signature_path ?? null,
      };
      const replacedPaths: string[] = [];
      const folder = `${profile.id}/${createUploadFolderName()}`;
      const uploadFields = [
        { name: "photo_path" as const, formName: "photo_file", label: "Fotografía" },
        { name: "signature_path" as const, formName: "signature_file", label: "Firma" },
      ];

      for (const field of uploadFields) {
        const file = formData.get(field.formName);
        if (!file || typeof file === "string" || file.size === 0) continue;

        const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
        if (!IMAGE_EXTENSIONS.includes(extension)) {
          throw new Error(`El archivo de ${field.label} debe ser JPG, PNG o WebP.`);
        }
        if (file.size > MAX_FILE_SIZE) {
          throw new Error(`El archivo de ${field.label} supera el límite de 10 MB.`);
        }

        const path = `${folder}/${field.name}.${extension}`;
        const { data, error: uploadError } = await supabase.storage
          .from(SCHOOL_CREDENTIALS_BUCKET)
          .upload(path, file, { contentType: file.type || undefined, upsert: false });
        if (uploadError) throw uploadError;

        uploadedFiles.push(data.path);
        const previousPath = storedPaths[field.name];
        if (previousPath) replacedPaths.push(previousPath);
        storedPaths[field.name] = data.path;
      }

      const { error: saveError } = await supabase.from(STUDENT_CREDENTIALS_TABLE).upsert(
        {
          profile_id: profile.id,
          enrollment_number: enrollmentNumber,
          nss,
          curp,
          address,
          blood_type: bloodType,
          photo_path: storedPaths.photo_path,
          signature_path: storedPaths.signature_path,
        },
        { onConflict: "profile_id" },
      );
      if (saveError) throw saveError;

      let cleanupWarning = "";
      if (replacedPaths.length) {
        const { error: cleanupError } = await supabase.storage
          .from(SCHOOL_CREDENTIALS_BUCKET)
          .remove(replacedPaths);
        if (cleanupError) {
          console.error(
            "No se pudieron eliminar archivos de credencial reemplazados.",
            cleanupError,
          );
          cleanupWarning = " No se pudieron eliminar algunos archivos anteriores.";
        }
      }

      setSaved(true);
      setSuccessMessage(
        `Credencial ${credential ? "actualizada" : "creada"} correctamente.${cleanupWarning}`,
      );
      onCreated();
    } catch (error) {
      console.error("No se pudo guardar la credencial del alumno.", error);
      let cleanupWarning = "";
      if (supabase && uploadedFiles.length) {
        const { error: cleanupError } = await supabase.storage
          .from(SCHOOL_CREDENTIALS_BUCKET)
          .remove(uploadedFiles);
        if (cleanupError) {
          console.error("No se pudieron limpiar archivos de la credencial.", cleanupError);
          cleanupWarning = " Revisa los archivos cargados en el bucket privado.";
        }
      }
      setErrorMessage(`${getStudentCredentialError(error)}${cleanupWarning}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="teacher-form-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        className="teacher-form-dialog student-credential-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-credential-title"
      >
        <header className="teacher-form-header">
          <div>
            <p>Administración · Alumnos</p>
            <h2 id="student-credential-title">
              {credential ? "Editar credencial" : "Crear credencial"}
            </h2>
            <span>
              {displayName} · {profile.email}
            </span>
          </div>
          <button
            type="button"
            className="teacher-form-close"
            aria-label="Cerrar formulario de credencial"
            disabled={saving}
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </button>
        </header>

        <form
          className="student-credential-form"
          noValidate
          onSubmit={(event) => void handleSubmit(event)}
        >
          <div className="student-credential-fields">
            <h3>Datos de identificación</h3>
            <label>
              Matrícula
              <input
                name="enrollment_number"
                value={draft.enrollmentNumber}
                maxLength={40}
                required
                disabled={saving || saved}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, enrollmentNumber: event.target.value }))
                }
              />
            </label>
            <label>
              NSS
              <input
                name="nss"
                value={draft.nss}
                inputMode="numeric"
                minLength={11}
                maxLength={11}
                pattern="[0-9]{11}"
                title="Escribe los 11 dígitos del NSS."
                required
                disabled={saving || saved}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, nss: event.target.value }))
                }
              />
            </label>
            <label>
              CURP
              <input
                name="curp"
                value={draft.curp}
                minLength={18}
                maxLength={18}
                pattern="[A-Za-z0-9]{18}"
                title="Escribe los 18 caracteres de la CURP."
                required
                disabled={saving || saved}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    curp: event.target.value.toLocaleUpperCase(),
                  }))
                }
              />
            </label>
            <label>
              Tipo de sangre
              <select
                name="blood_type"
                value={draft.bloodType}
                required
                disabled={saving || saved}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, bloodType: event.target.value }))
                }
              >
                <option value="" disabled>
                  Selecciona tipo de sangre
                </option>
                {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "No lo sé"].map((type) => (
                  <option value={type} key={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
            <label className="student-credential-full">
              Domicilio
              <textarea
                name="address"
                value={draft.address}
                maxLength={500}
                rows={2}
                required
                disabled={saving || saved}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, address: event.target.value }))
                }
              />
            </label>
            <label className="student-credential-full">
              Carrera, ciclo y grupo
              <select
                value={selectedGroupId}
                required
                disabled={saving || saved || groups.length === 0}
                onChange={(event) => setSelectedGroupId(event.target.value)}
              >
                {groups.length === 0 ? (
                  <option value="">Alumno sin grupo asignado</option>
                ) : (
                  groups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.career_name} · {group.school_year} · {group.name}
                    </option>
                  ))
                )}
              </select>
              {groups.length === 0 && (
                <small className="student-credential-group-warning" role="note">
                  Asigna primero al alumno a un grupo en la sección Grupos.
                </small>
              )}
              {selectedGroup?.career_name === "Carrera sin asignar" && (
                <small className="student-credential-group-warning" role="note">
                  Este grupo necesita una carrera antes de crear la credencial.
                </small>
              )}
            </label>
            <label>
              Fotografía
              {credential?.photo_path && <small>Foto guardada</small>}
              <input
                name="photo_file"
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                required={!credential?.photo_path}
                disabled={saving || saved}
                onChange={(event) => updatePreviewFile(event, "photo")}
              />
            </label>
            <label>
              Firma
              {credential?.signature_path && <small>Firma guardada</small>}
              <input
                name="signature_file"
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                required={!credential?.signature_path}
                disabled={saving || saved}
                onChange={(event) => updatePreviewFile(event, "signature")}
              />
            </label>
            <p className="student-credential-privacy">
              El NSS, CURP y tipo de sangre aparecen en el reverso. Comparte la credencial solo con
              quien corresponda.
            </p>
          </div>

          <SchoolCredentialPreview
            identity={{
              displayName,
              email: profile.email,
              roleLabel: "Alumno",
              categoryLabel: "Comunidad estudiantil",
              focusLabel: "Carrera",
              focusValue: selectedGroup?.career_name ?? "Sin carrera asignada",
              phone: "",
              address: draft.address,
              photoUrl: photoPreviewUrl,
              signatureUrl: signaturePreviewUrl,
              enrollmentNumber: draft.enrollmentNumber,
              nss: draft.nss,
              curp: draft.curp,
              bloodType: draft.bloodType,
              ...(selectedGroup
                ? {
                    schoolCycle: selectedGroup.school_year,
                    career: selectedGroup.career_name,
                    gradeGroup: selectedGroup.name,
                  }
                : {}),
            }}
          />

          {errorMessage && (
            <p className="teacher-form-message error" role="alert">
              {errorMessage}
            </p>
          )}
          {successMessage && (
            <p className="teacher-form-message success" role="status">
              {successMessage}
            </p>
          )}
          <footer className="teacher-form-actions">
            <button
              type="button"
              className="teacher-form-cancel"
              disabled={saving}
              onClick={onClose}
            >
              Cerrar
            </button>
            <button type="submit" className="teacher-form-submit" disabled={saving || saved}>
              {saving ? "Guardando..." : saved ? "Guardado" : "Guardar credencial"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
