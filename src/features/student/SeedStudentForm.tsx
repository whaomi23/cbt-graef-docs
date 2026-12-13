import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  FileImage,
  Fingerprint,
  GraduationCap,
  IdCard,
  PenLine,
  ShieldCheck,
} from "lucide-react";
import { getSupabaseClient, type AuthProfile } from "@/auth/auth";
import { SchoolCredentialPreview } from "@/components/dashboard/SchoolCredentialPreview";
import {
  getSeedStudentErrorMessage,
  isSeedStudentRecord,
  SEED_STUDENT_BUCKET,
  SEED_STUDENT_TABLE,
  type Career,
  type SchoolGroup,
  type SeedStudentRecord,
} from "./seed-student";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};
const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "No lo sé"];
const OFFICIAL_LOOKUPS = {
  curp: {
    label: "CURP",
    url: "https://www.gob.mx/curp/",
  },
  nss: {
    label: "NSS",
    url: "https://serviciosdigitales.imss.gob.mx/gestionAsegurados-web-externo/asignacionNSS",
  },
} as const;
const FORM_STEPS = [
  {
    title: "Datos personales",
    description: "Confirma tu identidad y la información necesaria para tu credencial.",
    icon: IdCard,
  },
  {
    title: "Datos escolares",
    description: "Elige tu carrera técnica y el grupo en el que estás inscrito.",
    icon: GraduationCap,
  },
  {
    title: "Foto y firma",
    description: "Carga tus imágenes y revisa cómo aparecerán en la credencial.",
    icon: FileImage,
  },
] as const;

type SeedStudentDraft = Omit<
  SeedStudentRecord,
  "profile_id" | "photo_path" | "signature_path" | "status" | "admin_note"
>;
type FormStepIndex = 0 | 1 | 2;
type OfficialLookup = keyof typeof OFFICIAL_LOOKUPS;
type UploadKind = "photo" | "signature";
type CatalogRow = {
  career_id: string;
  career_name: string;
  group_id: string | null;
  group_name: string | null;
  school_year: string | null;
};

function isCatalogRow(value: unknown): value is CatalogRow {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row["career_id"] === "string" &&
    typeof row["career_name"] === "string" &&
    (row["group_id"] === null || typeof row["group_id"] === "string") &&
    (row["group_name"] === null || typeof row["group_name"] === "string") &&
    (row["school_year"] === null || typeof row["school_year"] === "string")
  );
}

function getFileExtension(file: File) {
  return file.name.split(".").pop()?.toLocaleLowerCase() ?? "";
}

function createUploadFolderName() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function SeedStudentForm({ profile }: { profile: AuthProfile }) {
  const [careers, setCareers] = useState<Career[]>([]);
  const [groups, setGroups] = useState<SchoolGroup[]>([]);
  const [record, setRecord] = useState<SeedStudentRecord | null>(null);
  const [draft, setDraft] = useState<SeedStudentDraft>({
    full_name: profile.fullName,
    email: profile.email,
    nss: "",
    curp: "",
    blood_type: "",
    career_id: "",
    group_id: "",
  });
  const [files, setFiles] = useState<Record<UploadKind, File | null>>({
    photo: null,
    signature: null,
  });
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [signaturePreviewUrl, setSignaturePreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeStep, setActiveStep] = useState<FormStepIndex>(0);
  const [activeLookup, setActiveLookup] = useState<OfficialLookup | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const photoObjectUrl = useRef<string | null>(null);
  const signatureObjectUrl = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (photoObjectUrl.current) URL.revokeObjectURL(photoObjectUrl.current);
      if (signatureObjectUrl.current) URL.revokeObjectURL(signatureObjectUrl.current);
    },
    [],
  );

  useEffect(() => {
    if (activeStep !== 0) setActiveLookup(null);
  }, [activeStep]);

  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const supabase = getSupabaseClient();
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!user) throw new Error("Inicia sesión con tu cuenta de estudiante para continuar.");

        const [catalogResult, recordResult] = await Promise.all([
          supabase.rpc("seed_student_catalog_options"),
          supabase
            .from(SEED_STUDENT_TABLE)
            .select(
              "profile_id, full_name, email, nss, curp, blood_type, career_id, group_id, photo_path, signature_path, status, admin_note",
            )
            .eq("profile_id", user.id)
            .maybeSingle(),
        ]);

        if (catalogResult.error) throw catalogResult.error;
        if (recordResult.error) throw recordResult.error;

        const catalogRows: unknown[] = catalogResult.data ?? [];
        if (!catalogRows.every(isCatalogRow)) {
          throw new Error("Los catálogos de carreras o grupos tienen datos incompletos.");
        }
        const careerMap = new Map<string, Career>();
        const groupRows: SchoolGroup[] = [];
        for (const row of catalogRows) {
          careerMap.set(row.career_id, { id: row.career_id, name: row.career_name });
          if (row.group_id && row.group_name && row.school_year) {
            groupRows.push({
              id: row.group_id,
              name: row.group_name,
              school_year: row.school_year,
              career_id: row.career_id,
            });
          }
        }

        const currentRecord = recordResult.data;
        if (currentRecord !== null && !isSeedStudentRecord(currentRecord)) {
          throw new Error("Los datos guardados de la solicitud no tienen el formato esperado.");
        }

        let currentPhotoUrl: string | null = null;
        let currentSignatureUrl: string | null = null;
        if (currentRecord) {
          const storage = supabase.storage.from(SEED_STUDENT_BUCKET);
          const [photoResult, signatureResult] = await Promise.all([
            storage.createSignedUrl(currentRecord.photo_path, 60 * 60),
            storage.createSignedUrl(currentRecord.signature_path, 60 * 60),
          ]);
          if (photoResult.error) throw photoResult.error;
          if (signatureResult.error) throw signatureResult.error;
          currentPhotoUrl = photoResult.data.signedUrl;
          currentSignatureUrl = signatureResult.data.signedUrl;
        }

        if (!active) return;
        setCareers([...careerMap.values()]);
        setGroups(groupRows);
        setRecord(currentRecord);
        setDraft({
          full_name: currentRecord?.full_name ?? profile.fullName,
          email: profile.email,
          nss: currentRecord?.nss ?? "",
          curp: currentRecord?.curp ?? "",
          blood_type: currentRecord?.blood_type ?? "",
          career_id: currentRecord?.career_id ?? "",
          group_id: currentRecord?.group_id ?? "",
        });
        setPhotoUrl(currentPhotoUrl);
        setSignatureUrl(currentSignatureUrl);
      } catch (error) {
        console.error("No se pudo cargar la solicitud de credencial del estudiante.", error);
        if (active) setErrorMessage(getSeedStudentErrorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [profile.email, profile.fullName]);

  const availableGroups = groups.filter((group) => group.career_id === draft.career_id);
  const selectedCareer = careers.find((career) => career.id === draft.career_id);
  const selectedGroup = availableGroups.find((group) => group.id === draft.group_id);
  const displayName = draft.full_name || profile.fullName || "Estudiante";
  const locked = saving || saved || record?.status === "approved";

  const validateUploads = () => {
    for (const [field, label] of [
      ["photo", "fotografía personal"],
      ["signature", "firma"],
    ] as const) {
      const file = files[field];
      const savedPath = field === "photo" ? record?.photo_path : record?.signature_path;
      if (!file && !savedPath) {
        return `Carga tu ${label} para completar la solicitud.`;
      }
      if (file) {
        const extension = getFileExtension(file);
        if (!IMAGE_TYPES[extension] || (file.type && file.type !== IMAGE_TYPES[extension])) {
          return `El archivo de ${label} debe ser JPG, PNG o WebP.`;
        }
        if (file.size > MAX_FILE_SIZE) {
          return `El archivo de ${label} supera el límite de 10 MB.`;
        }
      }
    }
    return "";
  };

  const goToNextStep = () => {
    setErrorMessage("");
    if (activeStep === 0) {
      if (draft.full_name.trim().length < 3) {
        setErrorMessage("Escribe tu nombre completo para continuar.");
        return;
      }
      if (!/^[0-9]{11}$/.test(draft.nss.trim())) {
        setErrorMessage("El NSS debe contener exactamente 11 dígitos.");
        return;
      }
      if (!/^[A-Z0-9]{18}$/.test(draft.curp.trim().toLocaleUpperCase())) {
        setErrorMessage("La CURP debe contener exactamente 18 caracteres alfanuméricos.");
        return;
      }
      if (!BLOOD_TYPES.includes(draft.blood_type)) {
        setErrorMessage("Selecciona tu tipo de sangre para continuar.");
        return;
      }
    }
    if (activeStep === 1 && (!selectedCareer || !selectedGroup)) {
      setErrorMessage("Selecciona una carrera y un grupo registrado para continuar.");
      return;
    }
    setActiveStep((step) => (step === 0 ? 1 : 2));
  };

  const updatePreviewFile = (event: ChangeEvent<HTMLInputElement>, field: UploadKind) => {
    const file = event.currentTarget.files?.[0] ?? null;
    const objectUrlRef = field === "photo" ? photoObjectUrl : signatureObjectUrl;
    const savedUrl = field === "photo" ? photoUrl : signatureUrl;
    const setPreviewUrl = field === "photo" ? setPhotoPreviewUrl : setSignaturePreviewUrl;

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    setFiles((current) => ({ ...current, [field]: file }));
    if (!file) {
      setPreviewUrl(savedUrl);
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
    if (activeStep !== FORM_STEPS.length - 1) {
      goToNextStep();
      return;
    }

    const fullName = draft.full_name.trim();
    const nss = draft.nss.trim();
    const curp = draft.curp.trim().toLocaleUpperCase();
    if (fullName.length < 3) {
      setErrorMessage("Escribe tu nombre completo.");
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
    if (!BLOOD_TYPES.includes(draft.blood_type)) {
      setErrorMessage("Selecciona tu tipo de sangre.");
      return;
    }
    if (!selectedCareer || !selectedGroup) {
      setErrorMessage("Selecciona una carrera y un grupo registrado.");
      return;
    }
    const uploadError = validateUploads();
    if (uploadError) {
      setErrorMessage(uploadError);
      return;
    }

    setSaving(true);
    let supabase: ReturnType<typeof getSupabaseClient> | null = null;
    let persisted = false;
    const uploadedPaths: string[] = [];

    try {
      supabase = getSupabaseClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error("Tu sesión terminó. Inicia sesión de nuevo.");

      const nextPaths = {
        photo_path: record?.photo_path ?? null,
        signature_path: record?.signature_path ?? null,
      };
      const uploadFolder = `${user.id}/${createUploadFolderName()}`;
      const uploadFields = [
        { field: "photo" as const, pathField: "photo_path" as const },
        { field: "signature" as const, pathField: "signature_path" as const },
      ];

      for (const item of uploadFields) {
        const file = files[item.field];
        if (!file) continue;

        const extension = getFileExtension(file);
        const path = `${uploadFolder}/${item.field}.${extension}`;
        const { data, error: uploadError } = await supabase.storage
          .from(SEED_STUDENT_BUCKET)
          .upload(path, file, {
            contentType: IMAGE_TYPES[extension],
            upsert: false,
          });
        if (uploadError) throw uploadError;

        uploadedPaths.push(data.path);
        nextPaths[item.pathField] = data.path;
      }

      if (!nextPaths.photo_path || !nextPaths.signature_path) {
        throw new Error("Falta cargar una fotografía personal o una firma.");
      }

      const payload = {
        profile_id: user.id,
        full_name: fullName,
        email: profile.email,
        nss,
        curp,
        blood_type: draft.blood_type,
        career_id: selectedCareer.id,
        group_id: selectedGroup.id,
        photo_path: nextPaths.photo_path,
        signature_path: nextPaths.signature_path,
      };
      const saveResult = record
        ? await supabase
            .from(SEED_STUDENT_TABLE)
            .update(payload)
            .eq("profile_id", user.id)
            .select("profile_id")
            .single()
        : await supabase.from(SEED_STUDENT_TABLE).insert(payload).select("profile_id").single();

      if (saveResult.error) throw saveResult.error;
      persisted = true;

      const previousPaths = [
        record?.photo_path && record.photo_path !== nextPaths.photo_path ? record.photo_path : null,
        record?.signature_path && record.signature_path !== nextPaths.signature_path
          ? record.signature_path
          : null,
      ].filter((path): path is string => path !== null);
      let cleanupWarning = "";
      if (previousPaths.length) {
        const { error: cleanupError } = await supabase.storage
          .from(SEED_STUDENT_BUCKET)
          .remove(previousPaths);
        if (cleanupError) {
          console.error(
            "No se pudieron eliminar imágenes anteriores de la solicitud.",
            cleanupError,
          );
          cleanupWarning = " No se pudieron eliminar algunas imágenes anteriores.";
        }
      }

      setRecord({
        ...payload,
        status: record?.status === "rejected" ? "pending" : (record?.status ?? "pending"),
        admin_note: null,
      });
      setSaved(true);
      setSuccessMessage(
        `Tus datos se guardaron correctamente y están listos para revisión.${cleanupWarning}`,
      );
    } catch (error) {
      console.error("No se pudo guardar la solicitud de credencial del estudiante.", error);
      let cleanupWarning = "";
      if (supabase && uploadedPaths.length && !persisted) {
        const { error: cleanupError } = await supabase.storage
          .from(SEED_STUDENT_BUCKET)
          .remove(uploadedPaths);
        if (cleanupError) {
          console.error("No se pudieron limpiar imágenes de una solicitud fallida.", cleanupError);
          cleanupWarning = " Revisa las imágenes cargadas en el almacenamiento privado.";
        }
      }
      setErrorMessage(`${getSeedStudentErrorMessage(error)}${cleanupWarning}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {loading ? (
        <div className="dashboard-empty-state" role="status">
          Cargando tus datos de estudiante...
        </div>
      ) : errorMessage && !careers.length ? (
        <p className="teacher-form-message error" role="alert">
          {errorMessage}
        </p>
      ) : (
        <form
          className="student-credential-form seed-student-form"
          noValidate
          onSubmit={(event) => void handleSubmit(event)}
        >
          <div className="seed-student-wizard-heading">
            <div>
              <span className="seed-student-eyebrow">SOLICITUD DE CREDENCIAL</span>
              <h2>Completa tu expediente escolar</h2>
              <p>Avanza por las fases y revisa tus datos antes de enviarlos.</p>
            </div>
            <span className="seed-student-step-count">
              Fase {activeStep + 1} <span>/ {FORM_STEPS.length}</span>
            </span>
          </div>

          <ol className="seed-student-stepper" aria-label="Fases del formulario">
            {FORM_STEPS.map(({ title, icon: StepIcon }, index) => (
              <li
                className={
                  index === activeStep ? "is-active" : index < activeStep ? "is-complete" : ""
                }
                key={title}
                aria-current={index === activeStep ? "step" : undefined}
              >
                <span className="seed-student-step-icon">
                  {index < activeStep ? (
                    <Check aria-hidden="true" />
                  ) : (
                    <StepIcon aria-hidden="true" />
                  )}
                </span>
                <span className="seed-student-step-title">{title}</span>
              </li>
            ))}
          </ol>
          <div
            className="seed-student-progress"
            role="progressbar"
            aria-label="Progreso del formulario"
            aria-valuemin={1}
            aria-valuemax={FORM_STEPS.length}
            aria-valuenow={activeStep + 1}
          >
            <span style={{ width: `${((activeStep + 1) / FORM_STEPS.length) * 100}%` }} />
          </div>

          <section className="student-credential-fields seed-student-step-content" key={activeStep}>
            <header className="seed-student-section-heading">
              <span className="seed-student-section-number">0{activeStep + 1}</span>
              <div>
                <h3>{FORM_STEPS[activeStep].title}</h3>
                <p>{FORM_STEPS[activeStep].description}</p>
              </div>
            </header>

            {activeStep === 0 && (
              <>
                <label className="student-credential-full">
                  Nombre completo
                  <input
                    name="full_name"
                    autoComplete="name"
                    value={draft.full_name}
                    minLength={3}
                    maxLength={120}
                    required
                    disabled={locked}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, full_name: event.target.value }))
                    }
                  />
                </label>
                <label>
                  Correo electrónico
                  <input name="email" type="email" value={profile.email} readOnly />
                  <small>Se toma de tu cuenta escolar.</small>
                </label>
                <label>
                  NSS
                  <input
                    name="nss"
                    aria-label="NSS"
                    aria-describedby="seed-student-nss-hint"
                    inputMode="numeric"
                    autoComplete="off"
                    value={draft.nss}
                    maxLength={11}
                    pattern="[0-9]{11}"
                    required
                    disabled={locked}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        nss: event.target.value.replace(/[^0-9]/g, "").slice(0, 11),
                      }))
                    }
                  />
                  <small id="seed-student-nss-hint">Ingresa los 11 dígitos, sin espacios.</small>
                </label>
                <label>
                  CURP
                  <input
                    name="curp"
                    aria-label="CURP"
                    aria-describedby="seed-student-curp-hint"
                    autoComplete="off"
                    value={draft.curp}
                    minLength={18}
                    maxLength={18}
                    pattern="[A-Za-z0-9]{18}"
                    required
                    disabled={locked}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        curp: event.target.value.toLocaleUpperCase(),
                      }))
                    }
                  />
                  <small id="seed-student-curp-hint">Se guardará en mayúsculas.</small>
                </label>
                <label>
                  Tipo de sangre
                  <select
                    name="blood_type"
                    value={draft.blood_type}
                    required
                    disabled={locked}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, blood_type: event.target.value }))
                    }
                  >
                    <option value="" disabled>
                      Selecciona tipo de sangre
                    </option>
                    {BLOOD_TYPES.map((bloodType) => (
                      <option value={bloodType} key={bloodType}>
                        {bloodType}
                      </option>
                    ))}
                  </select>
                </label>
                <section
                  className="seed-student-lookup"
                  aria-labelledby="seed-student-lookup-title"
                >
                  <div className="seed-student-lookup-heading">
                    <span className="seed-student-lookup-icon">
                      <ShieldCheck aria-hidden="true" />
                    </span>
                    <div>
                      <h4 id="seed-student-lookup-title">¿No recuerdas tu CURP o NSS?</h4>
                      <p>
                        Consulta los datos directamente en los portales oficiales. No se envían
                        desde este formulario.
                      </p>
                    </div>
                  </div>
                  <div
                    className="seed-student-lookup-actions"
                    role="group"
                    aria-label="Consultas oficiales"
                  >
                    <button
                      type="button"
                      aria-expanded={activeLookup === "curp"}
                      aria-controls="seed-student-lookup-frame"
                      onClick={() =>
                        setActiveLookup((current) => (current === "curp" ? null : "curp"))
                      }
                    >
                      <Fingerprint aria-hidden="true" />
                      Consultar CURP
                    </button>
                    <button
                      type="button"
                      aria-expanded={activeLookup === "nss"}
                      aria-controls="seed-student-lookup-frame"
                      onClick={() =>
                        setActiveLookup((current) => (current === "nss" ? null : "nss"))
                      }
                    >
                      <ShieldCheck aria-hidden="true" />
                      Consultar NSS
                    </button>
                  </div>
                  {activeLookup && (
                    <div className="seed-student-lookup-frame" id="seed-student-lookup-frame">
                      <header>
                        <div>
                          <span>PORTAL OFICIAL</span>
                          <strong>Consulta de {OFFICIAL_LOOKUPS[activeLookup].label}</strong>
                        </div>
                        <a
                          href={OFFICIAL_LOOKUPS[activeLookup].url}
                          target="_blank"
                          rel="noopener noreferrer"
                          referrerPolicy="no-referrer"
                        >
                          Abrir aparte
                          <ExternalLink aria-hidden="true" />
                        </a>
                      </header>
                      <iframe
                        src={OFFICIAL_LOOKUPS[activeLookup].url}
                        title={`Portal oficial para consultar ${OFFICIAL_LOOKUPS[activeLookup].label}`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                      <p>
                        Si el portal no aparece o no funciona dentro de esta ventana, usa “Abrir
                        aparte”.
                      </p>
                    </div>
                  )}
                </section>
              </>
            )}

            {activeStep === 1 && (
              <>
                <label className="student-credential-full">
                  Carrera técnica
                  <select
                    name="career_id"
                    value={draft.career_id}
                    required
                    disabled={locked || careers.length === 0}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        career_id: event.target.value,
                        group_id: "",
                      }))
                    }
                  >
                    <option value="" disabled>
                      Selecciona una carrera registrada
                    </option>
                    {careers.map((career) => (
                      <option value={career.id} key={career.id}>
                        {career.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Grupo
                  <select
                    name="group_id"
                    value={draft.group_id}
                    required
                    disabled={locked || !draft.career_id || availableGroups.length === 0}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, group_id: event.target.value }))
                    }
                  >
                    <option value="" disabled>
                      {draft.career_id ? "Selecciona tu grupo" : "Primero selecciona una carrera"}
                    </option>
                    {availableGroups.map((group) => (
                      <option value={group.id} key={group.id}>
                        {group.name} · {group.school_year}
                      </option>
                    ))}
                  </select>
                  {draft.career_id && availableGroups.length === 0 && (
                    <small className="student-credential-group-warning">
                      No hay grupos registrados para esta carrera.
                    </small>
                  )}
                </label>
                <div className="seed-student-school-note">
                  <GraduationCap aria-hidden="true" />
                  <p>
                    Selecciona opciones del catálogo escolar. El ciclo y el grupo se mostrarán en tu
                    credencial.
                  </p>
                </div>
              </>
            )}

            {activeStep === 2 && (
              <>
                <p className="seed-student-upload-intro">
                  Usa imágenes nítidas, recientes y centradas. Puedes reemplazarlas antes de enviar.
                </p>
                <div className="seed-student-upload-grid">
                  {(
                    [
                      {
                        field: "photo",
                        label: "Fotografía personal",
                        description: "JPG, PNG o WebP · Máximo 10 MB",
                        preview: photoPreviewUrl ?? photoUrl,
                        icon: FileImage,
                        selected: files.photo,
                      },
                      {
                        field: "signature",
                        label: "Firma",
                        description: "Imagen clara de tu firma · Máximo 10 MB",
                        preview: signaturePreviewUrl ?? signatureUrl,
                        icon: PenLine,
                        selected: files.signature,
                      },
                    ] as const
                  ).map(({ field, label, description, preview, icon: UploadIcon, selected }) => (
                    <label
                      className={`seed-student-upload-card${preview ? " has-image" : ""}${locked ? " is-locked" : ""}`}
                      key={field}
                    >
                      {preview ? (
                        <img
                          className={`seed-student-upload-preview ${field === "signature" ? "is-signature" : ""}`}
                          src={preview}
                          alt=""
                        />
                      ) : (
                        <span className="seed-student-upload-icon">
                          <UploadIcon aria-hidden="true" />
                        </span>
                      )}
                      <span className="seed-student-upload-copy">
                        <strong>{label}</strong>
                        <span>
                          {selected
                            ? selected.name
                            : preview
                              ? "Imagen guardada · Selecciona para reemplazar"
                              : "Selecciona una imagen"}
                        </span>
                        <small>{description}</small>
                      </span>
                      {preview && (
                        <span className="seed-student-upload-change">Cambiar imagen</span>
                      )}
                      <input
                        name={`${field}_file`}
                        type="file"
                        aria-label={label}
                        accept=".jpg,.jpeg,.png,.webp"
                        required={!record?.[field === "photo" ? "photo_path" : "signature_path"]}
                        disabled={locked}
                        onChange={(event) => updatePreviewFile(event, field)}
                      />
                    </label>
                  ))}
                </div>
                <p className="student-credential-privacy">
                  Tus imágenes y datos personales son privados. Solo tú y el personal autorizado
                  pueden consultarlos.
                </p>
              </>
            )}

            {record?.status === "pending" && (
              <p className="seed-student-status-note" role="status">
                Tu información está pendiente de revisión.
              </p>
            )}
            {record?.status === "approved" && (
              <p className="teacher-form-message success" role="status">
                Tus datos fueron aprobados. El administrador podrá continuar con la credencial.
              </p>
            )}
            {record?.status === "rejected" && record.admin_note && (
              <p className="teacher-form-message error" role="status">
                Revisión del administrador: {record.admin_note}. Al guardar cambios, la solicitud
                volverá a revisión.
              </p>
            )}
          </section>

          {activeStep === 2 && (
            <section className="seed-student-preview-section">
              <div className="seed-student-preview-heading">
                <span className="seed-student-preview-icon">
                  <IdCard aria-hidden="true" />
                </span>
                <div>
                  <h3>Vista previa en tiempo real</h3>
                  <p>Verifica la información antes de enviar tu solicitud.</p>
                </div>
              </div>
              <SchoolCredentialPreview
                allowPrint={false}
                identity={{
                  displayName,
                  email: profile.email,
                  roleLabel: "Alumno",
                  categoryLabel: "Comunidad estudiantil",
                  focusLabel: "Carrera técnica",
                  focusValue: selectedCareer?.name ?? "",
                  phone: "",
                  address: "",
                  photoUrl: photoPreviewUrl ?? photoUrl,
                  signatureUrl: signaturePreviewUrl ?? signatureUrl,
                  nss: draft.nss,
                  curp: draft.curp.toLocaleUpperCase(),
                  bloodType: draft.blood_type,
                  ...(selectedGroup
                    ? {
                        schoolCycle: selectedGroup.school_year,
                        career: selectedCareer?.name ?? "",
                        gradeGroup: selectedGroup.name,
                      }
                    : {}),
                }}
              />
            </section>
          )}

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
          {careers.length === 0 && (
            <p className="teacher-form-message error" role="alert">
              No hay carreras técnicas activas. Pide al administrador registrar una antes de
              continuar.
            </p>
          )}
          <footer className="teacher-form-actions">
            {activeStep > 0 ? (
              <button
                type="button"
                className="teacher-form-cancel seed-student-back"
                onClick={() => {
                  setErrorMessage("");
                  setActiveStep((step) => (step === 2 ? 1 : 0));
                }}
              >
                <ArrowLeft aria-hidden="true" />
                Anterior
              </button>
            ) : (
              <span className="seed-student-actions-hint">
                Tus datos se guardarán de forma privada.
              </span>
            )}
            {activeStep < FORM_STEPS.length - 1 ? (
              <button
                type="button"
                className="teacher-form-submit seed-student-next"
                onClick={goToNextStep}
              >
                Continuar
                <ArrowRight aria-hidden="true" />
              </button>
            ) : (
              <button
                type="submit"
                className="teacher-form-submit seed-student-next"
                disabled={locked || !careers.length}
              >
                {saving
                  ? "Guardando..."
                  : saved
                    ? "Solicitud enviada"
                    : record
                      ? "Guardar cambios"
                      : "Enviar solicitud"}
                {!saving && !saved && <Check aria-hidden="true" />}
              </button>
            )}
          </footer>
        </form>
      )}
    </>
  );
}
