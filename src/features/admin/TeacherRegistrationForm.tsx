import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { X } from "lucide-react";
import { getSupabaseClient } from "@/auth/auth";
import { SchoolCredentialPreview } from "@/components/dashboard/SchoolCredentialPreview";
import type { RegisteredUser } from "./user-directory";
import type { TeacherRecord } from "./teacher-directory";
import { SCHOOL_CREDENTIALS_BUCKET } from "./student-credentials";

export const STORAGE_BUCKET = "teacher-documents";
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const FORM_STEPS = ["Datos del expediente", "Documentos", "Credencial escolar"] as const;

type CredentialData = {
  specialty: string;
  phone: string;
  address: string;
  nss: string;
  curp: string;
  bloodType: string;
};

const DOCUMENT_FIELDS = [
  {
    name: "photo_path",
    label: "Fotografía",
    accept: ".jpg,.jpeg,.png,.webp",
    extensions: ["jpg", "jpeg", "png", "webp"],
  },
  {
    name: "birth_certificate_path",
    label: "Acta de nacimiento",
    accept: ".pdf,.jpg,.jpeg,.png",
    extensions: ["pdf", "jpg", "jpeg", "png"],
  },
  {
    name: "proof_of_address_path",
    label: "Comprobante de domicilio",
    accept: ".pdf,.jpg,.jpeg,.png",
    extensions: ["pdf", "jpg", "jpeg", "png"],
  },
  {
    name: "ine_path",
    label: "INE",
    accept: ".pdf,.jpg,.jpeg,.png",
    extensions: ["pdf", "jpg", "jpeg", "png"],
  },
  {
    name: "rfc_path",
    label: "Constancia de RFC",
    accept: ".pdf,.jpg,.jpeg,.png",
    extensions: ["pdf", "jpg", "jpeg", "png"],
  },
  {
    name: "visa_path",
    label: "Visa",
    accept: ".pdf,.jpg,.jpeg,.png",
    extensions: ["pdf", "jpg", "jpeg", "png"],
  },
] as const;

type DocumentFieldName = (typeof DOCUMENT_FIELDS)[number]["name"];

type TeacherInsert = {
  full_name: string;
  age: number;
  specialty: string;
  nss: string;
  curp: string;
  address: string;
  phone: string;
  blood_type: string;
  signature_path: string | null;
  email: string;
  is_active: boolean;
} & Record<DocumentFieldName, string | null>;

type StoredFile = { bucket: string; path: string };

async function removeStoredFiles(
  supabase: ReturnType<typeof getSupabaseClient>,
  files: StoredFile[],
) {
  const pathsByBucket = new Map<string, string[]>();
  for (const file of files) {
    const bucketPaths = pathsByBucket.get(file.bucket) ?? [];
    bucketPaths.push(file.path);
    pathsByBucket.set(file.bucket, bucketPaths);
  }

  let cleanupFailed = false;
  for (const [bucket, paths] of pathsByBucket) {
    const { error } = await supabase.storage.from(bucket).remove(paths);
    if (error) {
      console.error(`No se pudieron eliminar archivos en ${bucket}.`, error);
      cleanupFailed = true;
    }
  }
  return cleanupFailed;
}

function createUploadFolderName() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function getSubmitErrorMessage(error: unknown) {
  const errorCode =
    typeof error === "object" && error !== null && "code" in error ? error.code : null;
  const errorText =
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
      ? error.message.toLocaleLowerCase()
      : "";

  if (errorCode === "23505") {
    return "Ya existe un registro con ese NSS o CURP.";
  }
  if (errorCode === "42501" || errorText.includes("row-level security policy")) {
    return "Supabase bloqueó el guardado por RLS. Pide al administrador de la base de datos que revise los permisos de consulta y escritura de teachers, teacher-documents y school-credentials.";
  }
  if (errorText.includes("bucket not found")) {
    return `No existe el bucket privado "${STORAGE_BUCKET}" o "${SCHOOL_CREDENTIALS_BUCKET}". Créalo en Supabase Storage antes de cargar documentos.`;
  }
  if (error instanceof Error) return error.message;
  return "No se pudo guardar el expediente. Inténtalo de nuevo.";
}

export function TeacherRegistrationForm({
  profile,
  teacher,
  photoUrl,
  signatureUrl,
  onClose,
  onCreated,
}: {
  profile: Pick<RegisteredUser, "email" | "full_name">;
  teacher: TeacherRecord | null;
  photoUrl?: string | null;
  signatureUrl?: string | null;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [isSaving, setIsSaving] = useState(false);
  const [saveCompleted, setSaveCompleted] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [currentStep, setCurrentStep] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const credentialPhotoObjectUrl = useRef<string | null>(null);
  const credentialSignatureObjectUrl = useRef<string | null>(null);
  const [credentialPhotoUrl, setCredentialPhotoUrl] = useState<string | null>(photoUrl ?? null);
  const [credentialSignatureUrl, setCredentialSignatureUrl] = useState<string | null>(
    signatureUrl ?? null,
  );
  const [credentialData, setCredentialData] = useState<CredentialData>({
    specialty: teacher?.specialty ?? "",
    phone: teacher?.phone ?? "",
    address: teacher?.address ?? "",
    nss: teacher?.nss ?? "",
    curp: teacher?.curp ?? "",
    bloodType: teacher?.blood_type ?? "",
  });

  useEffect(
    () => () => {
      if (credentialPhotoObjectUrl.current) {
        URL.revokeObjectURL(credentialPhotoObjectUrl.current);
      }
      if (credentialSignatureObjectUrl.current) {
        URL.revokeObjectURL(credentialSignatureObjectUrl.current);
      }
    },
    [],
  );

  const handleCredentialPhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (credentialPhotoObjectUrl.current) {
      URL.revokeObjectURL(credentialPhotoObjectUrl.current);
      credentialPhotoObjectUrl.current = null;
    }

    const file = event.currentTarget.files?.[0];
    if (!file) {
      setCredentialPhotoUrl(photoUrl ?? null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    credentialPhotoObjectUrl.current = objectUrl;
    setCredentialPhotoUrl(objectUrl);
  };

  const handleCredentialSignatureChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (credentialSignatureObjectUrl.current) {
      URL.revokeObjectURL(credentialSignatureObjectUrl.current);
      credentialSignatureObjectUrl.current = null;
    }
    const file = event.currentTarget.files?.[0];
    if (!file) {
      setCredentialSignatureUrl(signatureUrl ?? null);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    credentialSignatureObjectUrl.current = objectUrl;
    setCredentialSignatureUrl(objectUrl);
  };

  const validateStep = (stepIndex: number) => {
    const form = formRef.current;
    const step = form?.querySelector<HTMLElement>(`[data-form-step="${stepIndex}"]`);
    if (!step) return false;

    for (const field of step.querySelectorAll<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >("input[required]:not([type=\"file\"]), textarea[required], select[required]")) {
      if (!field.checkValidity()) {
        field.reportValidity();
        return false;
      }
    }
    return true;
  };

  const validateAllSteps = () => {
    for (let stepIndex = 0; stepIndex < FORM_STEPS.length; stepIndex += 1) {
      if (validateStep(stepIndex)) continue;
      setCurrentStep(stepIndex);
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((step) => Math.min(step + 1, FORM_STEPS.length - 1));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const form = event.currentTarget;
    if (!validateAllSteps()) return;

    setIsSaving(true);
    const formData = new FormData(form);
    const photoFile = formData.get("photo_path");
    if (
      !teacher?.photo_path &&
      (!photoFile || typeof photoFile === "string" || photoFile.size === 0)
    ) {
      setCurrentStep(1);
      setErrorMessage("Carga una fotografía para completar la credencial escolar.");
      setIsSaving(false);
      return;
    }
    const signatureFile = formData.get("signature_file");
    if (
      !teacher?.signature_path &&
      (!signatureFile || typeof signatureFile === "string" || signatureFile.size === 0)
    ) {
      setCurrentStep(1);
      setErrorMessage("Carga una imagen de tu firma para completar la credencial escolar.");
      setIsSaving(false);
      return;
    }
    const age = Number(formData.get("age"));
    if (!Number.isInteger(age) || age < 18 || age > 100) {
      setErrorMessage("La edad debe ser un número entero entre 18 y 100.");
      setIsSaving(false);
      return;
    }

    let supabase: ReturnType<typeof getSupabaseClient> | null = null;
    const uploadedFiles: StoredFile[] = [];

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
        throw new Error("Solo un administrador puede completar el expediente de un maestro.");
      }

      const record: TeacherInsert = {
        full_name: profile.full_name?.trim() || profile.email.split("@")[0] || "Usuario",
        age,
        specialty: String(formData.get("specialty") ?? "").trim(),
        nss: String(formData.get("nss") ?? "").trim(),
        curp: String(formData.get("curp") ?? "")
          .trim()
          .toUpperCase(),
        address: String(formData.get("address") ?? "").trim(),
        phone: String(formData.get("phone") ?? "").trim(),
        blood_type: String(formData.get("blood_type") ?? ""),
        signature_path: teacher?.signature_path ?? null,
        email: profile.email.trim().toLowerCase(),
        photo_path: teacher?.photo_path ?? null,
        birth_certificate_path: teacher?.birth_certificate_path ?? null,
        proof_of_address_path: teacher?.proof_of_address_path ?? null,
        ine_path: teacher?.ine_path ?? null,
        rfc_path: teacher?.rfc_path ?? null,
        visa_path: teacher?.visa_path ?? null,
        is_active: teacher?.is_active ?? true,
      };

      const folder = createUploadFolderName();
      const replacedFiles: StoredFile[] = [];
      for (const field of DOCUMENT_FIELDS) {
        const file = formData.get(field.name);
        if (!file || typeof file === "string" || file.size === 0) continue;

        const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
        if (!field.extensions.some((allowed) => allowed === extension)) {
          throw new Error(`El archivo de ${field.label} debe ser PDF o una imagen permitida.`);
        }
        if (file.size > MAX_FILE_SIZE) {
          throw new Error(`El archivo de ${field.label} supera el límite de 10 MB.`);
        }

        const path = `${folder}/${field.name}.${extension}`;
        const { data, error: uploadError } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(path, file, {
            contentType: file.type || undefined,
            upsert: false,
          });
        if (uploadError) throw uploadError;

        uploadedFiles.push({ bucket: STORAGE_BUCKET, path: data.path });
        const previousPath = record[field.name];
        if (previousPath) replacedFiles.push({ bucket: STORAGE_BUCKET, path: previousPath });
        record[field.name] = data.path;
      }

      if (signatureFile && typeof signatureFile !== "string" && signatureFile.size > 0) {
        const extension = signatureFile.name.split(".").pop()?.toLowerCase() ?? "";
        if (!["jpg", "jpeg", "png", "webp"].includes(extension)) {
          throw new Error("El archivo de Firma debe ser JPG, PNG o WebP.");
        }
        if (signatureFile.size > MAX_FILE_SIZE) {
          throw new Error("El archivo de Firma supera el límite de 10 MB.");
        }

        const { data, error: uploadError } = await supabase.storage
          .from(SCHOOL_CREDENTIALS_BUCKET)
          .upload(`${folder}/signature_path.${extension}`, signatureFile, {
            contentType: signatureFile.type || undefined,
            upsert: false,
          });
        if (uploadError) throw uploadError;

        uploadedFiles.push({ bucket: SCHOOL_CREDENTIALS_BUCKET, path: data.path });
        if (record.signature_path) {
          replacedFiles.push({ bucket: SCHOOL_CREDENTIALS_BUCKET, path: record.signature_path });
        }
        record.signature_path = data.path;
      }

      if (teacher) {
        const { error: updateError } = await supabase
          .from("teachers")
          .update(record)
          .eq("id", teacher.id)
          .select("id")
          .single();
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from("teachers")
          .insert(record)
          .select("id")
          .single();
        if (insertError) throw insertError;
      }

      const cleanupWarning = (await removeStoredFiles(supabase, replacedFiles))
        ? " No se pudieron eliminar algunos archivos anteriores."
        : "";

      setSaveCompleted(true);
      setSuccessMessage(
        `${teacher ? "Expediente actualizado" : "Expediente creado"} correctamente.${cleanupWarning}`,
      );
      onCreated();
    } catch (error) {
      console.error("No se pudo guardar el expediente del maestro.", error);
      let cleanupMessage = "";
      if (supabase && uploadedFiles.length > 0) {
        const cleanupFailed = await removeStoredFiles(supabase, uploadedFiles);
        cleanupMessage = cleanupFailed
          ? " No se pudieron eliminar los archivos cargados; revisa los buckets privados."
          : " Los archivos cargados antes del error se eliminaron.";
      }
      setErrorMessage(`${getSubmitErrorMessage(error)}${cleanupMessage}`);
    } finally {
      setIsSaving(false);
    }
  };

  const displayName = profile.full_name?.trim() || profile.email.split("@")[0] || "Usuario";

  return (
    <div
      className="teacher-form-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
    >
      <section
        className="teacher-form-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="teacher-form-title"
      >
        <header className="teacher-form-header">
          <div>
            <p>Administración · Profesores</p>
            <h2 id="teacher-form-title">
              {teacher ? "Editar expediente" : "Completar expediente"}
            </h2>
            <span>
              {displayName} · {profile.email}
            </span>
          </div>
          <button
            type="button"
            className="teacher-form-close"
            aria-label="Cerrar formulario"
            disabled={isSaving}
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </button>
        </header>

        <form
          ref={formRef}
          className="teacher-form"
          noValidate
          onSubmit={(event) => void handleSubmit(event)}
        >
          <div className="teacher-form-progress" aria-live="polite">
            <span>
              Paso {currentStep + 1} de {FORM_STEPS.length}
            </span>
            <strong>{FORM_STEPS[currentStep]}</strong>
            <div>
              {FORM_STEPS.map((step, index) => (
                <span
                  key={step}
                  className={index <= currentStep ? "complete" : ""}
                  aria-hidden="true"
                />
              ))}
            </div>
          </div>

          <section
            className="teacher-form-step"
            data-form-step={0}
            data-current={currentStep === 0}
            aria-label="Datos del expediente"
          >
            <h3>Datos requeridos</h3>
            <div className="teacher-form-fields">
              <label>
                Edad
                <input
                  name="age"
                  type="number"
                  min={18}
                  max={100}
                  step={1}
                  defaultValue={teacher?.age ?? ""}
                  disabled={isSaving || saveCompleted}
                  required
                />
              </label>
              <label>
                Especialidad
                <input
                  name="specialty"
                  defaultValue={teacher?.specialty ?? ""}
                  maxLength={160}
                  disabled={isSaving || saveCompleted}
                  required
                  onChange={(event) =>
                    setCredentialData((data) => ({ ...data, specialty: event.target.value }))
                  }
                />
              </label>
              <label>
                Tipo de sangre
                <select
                  name="blood_type"
                  value={credentialData.bloodType}
                  disabled={isSaving || saveCompleted}
                  required
                  onChange={(event) =>
                    setCredentialData((data) => ({ ...data, bloodType: event.target.value }))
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
              <label>
                NSS
                <input
                  name="nss"
                  inputMode="numeric"
                  defaultValue={teacher?.nss ?? ""}
                  maxLength={20}
                  disabled={isSaving || saveCompleted}
                  required
                  onChange={(event) =>
                    setCredentialData((data) => ({ ...data, nss: event.target.value }))
                  }
                />
              </label>
              <label>
                CURP
                <input
                  name="curp"
                  defaultValue={teacher?.curp ?? ""}
                  maxLength={18}
                  disabled={isSaving || saveCompleted}
                  required
                  onChange={(event) =>
                    setCredentialData((data) => ({
                      ...data,
                      curp: event.target.value.toLocaleUpperCase(),
                    }))
                  }
                />
              </label>
              <label>
                Número telefónico
                <input
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  defaultValue={teacher?.phone ?? ""}
                  maxLength={30}
                  disabled={isSaving || saveCompleted}
                  required
                  onChange={(event) =>
                    setCredentialData((data) => ({ ...data, phone: event.target.value }))
                  }
                />
              </label>
              <label className="teacher-form-full">
                Domicilio
                <textarea
                  name="address"
                  autoComplete="street-address"
                  defaultValue={teacher?.address ?? ""}
                  maxLength={500}
                  rows={3}
                  disabled={isSaving || saveCompleted}
                  required
                  onChange={(event) =>
                    setCredentialData((data) => ({ ...data, address: event.target.value }))
                  }
                />
              </label>
            </div>
          </section>

          <section
            className="teacher-form-step"
            data-form-step={1}
            data-current={currentStep === 1}
            aria-label="Documentos"
          >
            <fieldset className="teacher-form-documents">
              <legend>Expediente digital</legend>
              <p>
                PDF o imagen, máximo 10 MB por archivo. Si no seleccionas uno, se conserva el
                documento guardado.
              </p>
              <div className="teacher-form-files">
                {DOCUMENT_FIELDS.map((field) => (
                  <label key={field.name}>
                    {field.label}
                    {teacher?.[field.name] && (
                      <small className="teacher-form-saved-file">Documento guardado</small>
                    )}
                    <input
                      name={field.name}
                      type="file"
                      accept={field.accept}
                      required={field.name === "photo_path" && !teacher?.photo_path}
                      disabled={isSaving || saveCompleted}
                      onChange={
                        field.name === "photo_path" ? handleCredentialPhotoChange : undefined
                      }
                    />
                  </label>
                ))}
                <label>
                  Firma para credencial escolar
                  {teacher?.signature_path && (
                    <small className="teacher-form-saved-file">Firma guardada</small>
                  )}
                  <input
                    name="signature_file"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    required={!teacher?.signature_path}
                    disabled={isSaving || saveCompleted}
                    onChange={handleCredentialSignatureChange}
                  />
                </label>
              </div>
            </fieldset>
          </section>

          <SchoolCredentialPreview
            identity={{
              displayName,
              email: profile.email,
              roleLabel: "Docente",
              categoryLabel: "Personal académico",
              focusLabel: "Especialidad",
              focusValue: credentialData.specialty,
              phone: credentialData.phone,
              address: credentialData.address,
              photoUrl: credentialPhotoUrl,
              signatureUrl: credentialSignatureUrl,
              nss: credentialData.nss,
              curp: credentialData.curp,
              bloodType: credentialData.bloodType,
            }}
            formStep={{ index: 2, isActive: currentStep === 2 }}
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
            <div className="teacher-form-mobile-navigation">
              <button
                type="button"
                className="teacher-form-cancel"
                disabled={isSaving || saveCompleted || currentStep === 0}
                onClick={() => setCurrentStep((step) => Math.max(step - 1, 0))}
              >
                Anterior
              </button>
              {currentStep < FORM_STEPS.length - 1 ? (
                <button
                  type="button"
                  className="teacher-form-submit"
                  disabled={isSaving || saveCompleted}
                  onClick={handleNextStep}
                >
                  Continuar
                </button>
              ) : (
                <button
                  type="submit"
                  className="teacher-form-submit"
                  disabled={isSaving || saveCompleted}
                >
                  {isSaving ? "Guardando..." : saveCompleted ? "Guardado" : "Guardar expediente"}
                </button>
              )}
            </div>
            <div className="teacher-form-desktop-actions">
              <button
                type="button"
                className="teacher-form-cancel"
                disabled={isSaving}
                onClick={onClose}
              >
                Cerrar
              </button>
              <button
                type="submit"
                className="teacher-form-submit"
                disabled={isSaving || saveCompleted}
              >
                {isSaving ? "Guardando..." : saveCompleted ? "Guardado" : "Guardar expediente"}
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
}
