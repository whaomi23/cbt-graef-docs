import {
  BookOpen,
  Fingerprint,
  GraduationCap,
  IdCard,
  Mail,
  MapPin,
  Phone,
  Printer,
  ShieldCheck,
  Users,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import schoolLogo from "@/assets/image.png";

export type SchoolCredentialIdentity = {
  displayName: string;
  email: string;
  roleLabel: string;
  categoryLabel: string;
  focusLabel: string;
  focusValue: string;
  phone: string;
  address: string;
  photoUrl: string | null;
  signatureUrl?: string | null;
  enrollmentNumber?: string;
  nss?: string;
  curp?: string;
  bloodType?: string;
  schoolCycle?: string;
  career?: string;
  gradeGroup?: string;
};

export function SchoolCredentialPreview({
  identity,
  formStep,
  allowPrint = true,
}: {
  identity: SchoolCredentialIdentity;
  formStep?: { index: number; isActive: boolean };
  allowPrint?: boolean;
}) {
  const detailRows: Array<{
    label: string;
    value: string;
    icon: LucideIcon;
    fullWidth?: boolean;
  }> = [
    { label: "Correo", value: identity.email, icon: Mail, fullWidth: true },
    ...(identity.enrollmentNumber
      ? [{ label: "Matrícula", value: identity.enrollmentNumber, icon: IdCard }]
      : []),
    ...(identity.nss ? [{ label: "NSS", value: identity.nss, icon: ShieldCheck }] : []),
    ...(identity.curp ? [{ label: "CURP", value: identity.curp, icon: Fingerprint }] : []),
    ...(identity.bloodType
      ? [{ label: "Tipo de sangre", value: identity.bloodType, icon: ShieldCheck }]
      : []),
    ...(identity.schoolCycle
      ? [{ label: "Ciclo escolar", value: identity.schoolCycle, icon: BookOpen }]
      : []),
    ...(identity.career ? [{ label: "Carrera", value: identity.career, icon: GraduationCap }] : []),
    ...(identity.gradeGroup
      ? [{ label: "Grado y grupo", value: identity.gradeGroup, icon: Users }]
      : []),
    ...(identity.phone ? [{ label: "Teléfono", value: identity.phone, icon: Phone }] : []),
    ...(identity.address
      ? [{ label: "Domicilio", value: identity.address, icon: MapPin, fullWidth: true }]
      : []),
    {
      label: "Función",
      value: `${identity.roleLabel} · ${identity.categoryLabel}`,
      icon: ShieldCheck,
      fullWidth: true,
    },
  ];

  return (
    <section
      className={`teacher-credential-section ${formStep ? "teacher-form-step" : ""}`}
      data-form-step={formStep?.index}
      data-current={formStep?.isActive}
      aria-label="Credencial escolar"
    >
      <div className="teacher-credential-heading">
        <div>
          <p>Identificación institucional</p>
          <h3>Credencial escolar</h3>
          <span>
            La vista se actualiza al cambiar los datos. Imprime ambas caras o guarda como PDF.
          </span>
        </div>
        {allowPrint && (
          <button type="button" className="teacher-credential-print" onClick={() => window.print()}>
            <Printer aria-hidden="true" />
            <span>Imprimir / Guardar PDF</span>
          </button>
        )}
      </div>

      <div className="teacher-credential-preview-grid" aria-label="Vista previa de ambos lados">
        <div className="teacher-credential-preview-side">
          <p className="teacher-credential-side-label">Frente</p>
          <article className="school-credential-card school-credential-front">
            <header className="school-credential-header">
              <img src={schoolLogo} alt="Emblema CBT Dr. Carlos Graef Fernández" />
              <div>
                <strong>CBT Dr. Carlos Graef Fernández</strong>
                <span>Jaltenco · Estado de México</span>
              </div>
            </header>
            <div className="school-credential-ribbon">
              {identity.categoryLabel.toLocaleUpperCase()}
            </div>
            <div className="school-credential-portrait">
              {identity.photoUrl ? (
                <img src={identity.photoUrl} alt={`Fotografía de ${identity.displayName}`} />
              ) : (
                <UserRound aria-hidden="true" />
              )}
            </div>
            <h4>{identity.displayName}</h4>
            <p className="school-credential-role">{identity.roleLabel.toLocaleUpperCase()}</p>
            <div className="school-credential-specialty">
              <span>{identity.focusLabel.toLocaleUpperCase()}</span>
              <strong>{identity.focusValue.trim() || "Por registrar"}</strong>
            </div>
            <footer className="school-credential-footer">
              <span>IDENTIFICACIÓN INSTITUCIONAL</span>
              <span>{identity.roleLabel.toLocaleUpperCase()}</span>
            </footer>
          </article>
        </div>

        <div className="teacher-credential-preview-side">
          <p className="teacher-credential-side-label">Reverso</p>
          <article className="school-credential-card school-credential-back">
            <header className="school-credential-back-heading">
              <img src={schoolLogo} alt="" />
              <div>
                <strong>DATOS DE LA PERSONA</strong>
                <span>CBT Dr. Carlos Graef Fernández</span>
              </div>
            </header>
            <dl className="school-credential-details">
              {detailRows.map(({ label, value, icon: DetailIcon, fullWidth }) => (
                <div className={fullWidth ? "wide" : undefined} key={label}>
                  <dt>
                    <DetailIcon aria-hidden="true" /> {label}
                  </dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className="school-credential-notice">
              Esta credencial es personal e intransferible. Si la encuentras, favor de devolverla al
              plantel.
            </div>
            <div className="school-credential-signature">
              <span>Firma de la persona titular</span>
              {identity.signatureUrl && (
                <img
                  src={identity.signatureUrl}
                  alt={`Firma de ${identity.displayName}`}
                  loading="eager"
                />
              )}
              <i aria-hidden="true" />
            </div>
            <footer className="school-credential-back-footer">
              CBT Dr. Carlos Graef Fernández · Jaltenco
            </footer>
          </article>
        </div>
      </div>
      <p className="teacher-credential-note">
        Verifica los datos personales antes de imprimir. NSS, CURP y tipo de sangre se muestran en
        el reverso.
      </p>
    </section>
  );
}
