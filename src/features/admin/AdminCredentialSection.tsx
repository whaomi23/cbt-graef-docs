import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Info, PenLine } from "lucide-react";
import type { AuthProfile } from "@/auth/auth";
import { SchoolCredentialPreview } from "@/components/dashboard/SchoolCredentialPreview";

type CredentialCareer = { id: string; name: string; code: string };
type CredentialGroup = {
  id: string;
  name: string;
  school_year: string;
  career_id: string | null;
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
const CREDENTIAL_STEPS = [
  {
    title: "Datos administrativos",
    subtitle: "Área, teléfono y domicilio",
    description:
      "Indica tu área de trabajo, teléfono de contacto y domicilio del plantel. Estos datos aparecerán en tu credencial y podrás ver los cambios al instante.",
  },
  {
    title: "Identificación académica",
    subtitle: "NSS, CURP, carrera y grupo",
    description:
      "Completa NSS, CURP y tipo de sangre. Después selecciona una carrera y un grupo registrados; el ciclo escolar se obtiene de esa selección.",
  },
  {
    title: "Foto y firma",
    subtitle: "Personaliza ambos lados",
    description:
      "Carga una fotografía para el frente y tu firma para el reverso. Aceptamos JPG, PNG o WebP de hasta 10 MB; solo se mostrarán en esta vista previa.",
  },
] as const;

function getImageFileError(file: File, description: string) {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!IMAGE_EXTENSIONS.includes(extension)) {
    return `${description}: selecciona una imagen JPG, PNG o WebP.`;
  }
  if (file.size > MAX_FILE_SIZE) {
    return `${description}: la imagen no debe superar 10 MB.`;
  }
  return "";
}

export function AdminCredentialSection({
  profile,
  careers,
  groups,
  academicLoading,
  academicError,
}: {
  profile: AuthProfile;
  careers: CredentialCareer[];
  groups: CredentialGroup[];
  academicLoading: boolean;
  academicError: string;
}) {
  const [area, setArea] = useState("Administración escolar");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("Jaltenco, Estado de México");
  const [nss, setNss] = useState("");
  const [curp, setCurp] = useState("");
  const [bloodType, setBloodType] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [signatureError, setSignatureError] = useState("");
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedCareerId, setSelectedCareerId] = useState(careers[0]?.id ?? "");
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const photoObjectUrl = useRef<string | null>(null);
  const signatureObjectUrl = useRef<string | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const displayName = profile.fullName.trim() || profile.email.split("@")[0] || "Administrador";
  const activeCareerId = selectedCareerId || careers[0]?.id || "";
  const selectedCareer = careers.find((career) => career.id === activeCareerId);
  const careerGroups = groups.filter((group) => group.career_id === activeCareerId);
  const selectedGroup =
    careerGroups.find((group) => group.id === selectedGroupId) ?? careerGroups[0];

  useEffect(
    () => () => {
      if (photoObjectUrl.current) URL.revokeObjectURL(photoObjectUrl.current);
      if (signatureObjectUrl.current) URL.revokeObjectURL(signatureObjectUrl.current);
    },
    [],
  );

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    const error = getImageFileError(file, "La fotografía");
    if (error) {
      setPhotoError(error);
      event.currentTarget.value = "";
      return;
    }

    setPhotoError("");
    if (photoObjectUrl.current) URL.revokeObjectURL(photoObjectUrl.current);
    const objectUrl = URL.createObjectURL(file);
    photoObjectUrl.current = objectUrl;
    setPhotoUrl(objectUrl);
  };

  const handleSignatureChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    const error = getImageFileError(file, "La firma");
    if (error) {
      setSignatureError(error);
      event.currentTarget.value = "";
      return;
    }

    setSignatureError("");
    if (signatureObjectUrl.current) URL.revokeObjectURL(signatureObjectUrl.current);
    const objectUrl = URL.createObjectURL(file);
    signatureObjectUrl.current = objectUrl;
    setSignatureUrl(objectUrl);
  };

  return (
    <div className="admin-credential-content">
      <section className="admin-credential-editor" aria-label="Datos para la credencial">
        <div className="admin-credential-intro">
          <p>Personaliza los datos visibles</p>
          <h3>Credencial de administrador</h3>
          <span>
            Tu nombre y correo vienen de tu cuenta. Los datos personales, académicos, la foto y la
            firma se reflejan al instante.
          </span>
        </div>
        <nav className="admin-credential-stepper" aria-label="Secciones del formulario">
          {CREDENTIAL_STEPS.map((step, index) => (
            <button
              type="button"
              key={step.title}
              className={index === currentStep ? "active" : ""}
              aria-label={`Paso ${index + 1}: ${step.title}`}
              aria-current={index === currentStep ? "step" : undefined}
              onClick={() => setCurrentStep(index)}
            >
              <span className="admin-credential-step-number">{index + 1}</span>
            </button>
          ))}
        </nav>

        <section
          key={currentStep}
          className="admin-credential-step-content"
          aria-label={CREDENTIAL_STEPS[currentStep].title}
        >
          <div className="admin-credential-step-heading" aria-live="polite">
            <span>
              Paso {currentStep + 1} de {CREDENTIAL_STEPS.length}
            </span>
            <h4>{CREDENTIAL_STEPS[currentStep].title}</h4>
            <p>{CREDENTIAL_STEPS[currentStep].subtitle}</p>
          </div>
          <div className="admin-credential-step-guide" role="note">
            <Info aria-hidden="true" />
            <p>{CREDENTIAL_STEPS[currentStep].description}</p>
          </div>

          {currentStep === 0 && (
            <div className="admin-credential-fields">
              <label>
                Área administrativa
                <input
                  value={area}
                  maxLength={70}
                  onChange={(event) => setArea(event.target.value)}
                />
              </label>
              <label>
                Teléfono de contacto
                <input
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  maxLength={30}
                  onChange={(event) => setPhone(event.target.value)}
                />
              </label>
              <label className="wide">
                Plantel o domicilio
                <input
                  value={address}
                  maxLength={120}
                  onChange={(event) => setAddress(event.target.value)}
                />
              </label>
            </div>
          )}

          {currentStep === 1 && (
            <div className="admin-credential-fields">
              <label>
                NSS
                <input
                  value={nss}
                  inputMode="numeric"
                  minLength={11}
                  maxLength={11}
                  pattern="[0-9]{11}"
                  title="Escribe los 11 dígitos del NSS."
                  onChange={(event) => setNss(event.target.value)}
                />
              </label>
              <label>
                CURP
                <input
                  value={curp}
                  minLength={18}
                  maxLength={18}
                  pattern="[A-Za-z0-9]{18}"
                  title="Escribe los 18 caracteres de la CURP."
                  onChange={(event) => setCurp(event.target.value.toLocaleUpperCase())}
                />
              </label>
              <label>
                Tipo de sangre
                <select value={bloodType} onChange={(event) => setBloodType(event.target.value)}>
                  <option value="">Selecciona tipo de sangre</option>
                  {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "No lo sé"].map((type) => (
                    <option value={type} key={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Carrera registrada
                <select
                  value={activeCareerId}
                  disabled={academicLoading || careers.length === 0}
                  onChange={(event) => {
                    const nextCareerId = event.target.value;
                    setSelectedCareerId(nextCareerId);
                    setSelectedGroupId(
                      groups.find((group) => group.career_id === nextCareerId)?.id ?? "",
                    );
                  }}
                >
                  <option value="">
                    {academicLoading ? "Cargando carreras..." : "Sin carreras registradas"}
                  </option>
                  {careers.map((career) => (
                    <option value={career.id} key={career.id}>
                      {career.name} · {career.code}
                    </option>
                  ))}
                </select>
              </label>
              <label className="wide">
                Grupo y ciclo escolar
                <select
                  value={selectedGroup?.id ?? ""}
                  disabled={academicLoading || careerGroups.length === 0}
                  onChange={(event) => setSelectedGroupId(event.target.value)}
                >
                  <option value="">
                    {academicLoading ? "Cargando grupos..." : "Sin grupos para esta carrera"}
                  </option>
                  {careerGroups.map((group) => (
                    <option value={group.id} key={group.id}>
                      {group.name} · {group.school_year}
                    </option>
                  ))}
                </select>
              </label>
              {academicError && (
                <p className="admin-credential-note error wide" role="alert">
                  No se pudieron cargar las carreras o grupos: {academicError}
                </p>
              )}
            </div>
          )}

          {currentStep === 2 && (
            <>
              <div className="admin-credential-upload-grid">
                <label className={`admin-credential-upload${photoUrl ? " has-image" : ""}`}>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    aria-label="Fotografía para la credencial"
                    onChange={handlePhotoChange}
                  />
                  {photoUrl && (
                    <img
                      className="admin-credential-upload-preview"
                      src={photoUrl}
                      alt={`Vista previa de la fotografía de ${displayName}`}
                    />
                  )}
                  <span className="admin-credential-upload-content">
                    <span className="admin-credential-upload-icon">
                      <ImagePlus aria-hidden="true" />
                    </span>
                    <strong>{photoUrl ? "Cambiar fotografía" : "Cargar fotografía"}</strong>
                    <small>JPG, PNG o WebP · máximo 10 MB</small>
                  </span>
                </label>
                <label className={`admin-credential-upload${signatureUrl ? " has-image" : ""}`}>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    aria-label="Firma para la credencial"
                    onChange={handleSignatureChange}
                  />
                  {signatureUrl && (
                    <img
                      className="admin-credential-upload-signature"
                      src={signatureUrl}
                      alt={`Vista previa de la firma de ${displayName}`}
                    />
                  )}
                  <span className="admin-credential-upload-content">
                    <span className="admin-credential-upload-icon">
                      <PenLine aria-hidden="true" />
                    </span>
                    <strong>{signatureUrl ? "Cambiar firma" : "Cargar firma"}</strong>
                    <small>JPG, PNG o WebP · máximo 10 MB</small>
                  </span>
                </label>
              </div>
              {[photoError, signatureError]
                .filter(Boolean)
                .map((error) => (
                  <p className="admin-credential-note error" role="alert" key={error}>
                    {error}
                  </p>
                ))}
              <p className="admin-credential-note">
                Puedes cambiar las imágenes cuando quieras. Se muestran al instante en la
                credencial.
              </p>
            </>
          )}
        </section>

        <div className="admin-credential-navigation">
          <button
            type="button"
            className="admin-credential-back"
            disabled={currentStep === 0}
            onClick={() => setCurrentStep((step) => Math.max(step - 1, 0))}
          >
            <ArrowLeft aria-hidden="true" />
            Anterior
          </button>
          {currentStep < CREDENTIAL_STEPS.length - 1 ? (
            <button
              type="button"
              className="admin-credential-next"
              onClick={() =>
                setCurrentStep((step) => Math.min(step + 1, CREDENTIAL_STEPS.length - 1))
              }
            >
              Continuar
              <ArrowRight aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              className="admin-credential-next"
              onClick={() => {
                const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "auto"
                  : "smooth";
                previewRef.current?.scrollIntoView({ behavior, block: "start" });
              }}
            >
              Revisar credencial
              <ArrowRight aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="admin-credential-note">
          Esta vista previa no guarda datos ni archivos. Imprime o guarda como PDF para conservar
          la credencial.
        </p>
      </section>

      <div ref={previewRef}>
        <SchoolCredentialPreview
          identity={{
            displayName,
            email: profile.email,
            roleLabel: "Administrador",
            categoryLabel: "Administración escolar",
            focusLabel: "Área",
            focusValue: area,
            phone,
            address,
            photoUrl,
            signatureUrl,
            nss,
            curp,
            bloodType,
            ...(selectedCareer ? { career: selectedCareer.name } : {}),
            ...(selectedGroup
              ? {
                  schoolCycle: selectedGroup.school_year,
                  gradeGroup: selectedGroup.name,
                }
              : {}),
          }}
        />
      </div>
    </div>
  );
}
