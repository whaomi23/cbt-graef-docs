import { useEffect, useState } from "react";
import { getSupabaseClient } from "@/auth/auth";
import {
  getSeedStudentErrorMessage,
  isCareer,
  isSchoolGroup,
  isSeedStudentRecord,
  SEED_STUDENT_BUCKET,
  SEED_STUDENT_TABLE,
  type Career,
  type SchoolGroup,
  type SeedStudentRecord,
  type SeedStudentStatus,
} from "@/features/student/seed-student";

type ReviewRecord = SeedStudentRecord & {
  id: string;
  created_at: string;
  photo_url: string;
  signature_url: string;
};

const STATUS_LABELS: Record<SeedStudentStatus, string> = {
  pending: "Pendiente",
  approved: "Aprobada",
  rejected: "Rechazada",
};

function isReviewRecord(value: unknown): value is ReviewRecord {
  if (typeof value !== "object" || value === null || !isSeedStudentRecord(value)) return false;
  const row = value as Record<string, unknown>;
  return typeof row["id"] === "string" && typeof row["created_at"] === "string";
}

export function SeedStudentReview({
  onConnectionChange,
}: {
  onConnectionChange?: (connected: boolean) => void;
}) {
  const [records, setRecords] = useState<ReviewRecord[]>([]);
  const [careers, setCareers] = useState<Career[]>([]);
  const [groups, setGroups] = useState<SchoolGroup[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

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
        if (!user) throw new Error("Inicia sesión como administrador para revisar solicitudes.");

        const { data: currentProfile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();
        if (profileError) throw profileError;
        if (currentProfile.role !== "admin") {
          throw new Error("Solo un administrador puede revisar estas solicitudes.");
        }

        const { data, error } = await supabase
          .from(SEED_STUDENT_TABLE)
          .select(
            "id, profile_id, full_name, email, nss, curp, blood_type, career_id, group_id, photo_path, signature_path, status, admin_note, created_at",
          )
          .order("created_at", { ascending: false });
        if (error) throw error;

        const rowValues: unknown[] = data ?? [];
        if (!rowValues.every(isReviewRecord)) {
          throw new Error("La tabla contiene una solicitud con datos incompletos.");
        }

        const careerIds = [...new Set(rowValues.map((row) => row.career_id))];
        const groupIds = [...new Set(rowValues.map((row) => row.group_id))];
        const [careerResult, groupResult] = await Promise.all([
          careerIds.length
            ? supabase.from("careers").select("id, name").in("id", careerIds)
            : Promise.resolve({ data: [], error: null }),
          groupIds.length
            ? supabase
                .from("school_groups")
                .select("id, name, school_year, career_id")
                .in("id", groupIds)
            : Promise.resolve({ data: [], error: null }),
        ]);
        if (careerResult.error) throw careerResult.error;
        if (groupResult.error) throw groupResult.error;

        const careerRows: unknown[] = careerResult.data ?? [];
        const groupRows: unknown[] = groupResult.data ?? [];
        if (!careerRows.every(isCareer) || !groupRows.every(isSchoolGroup)) {
          throw new Error("No se pudieron leer los catálogos de carrera y grupo.");
        }

        const storage = supabase.storage.from(SEED_STUDENT_BUCKET);
        const recordsWithUrls = await Promise.all(
          rowValues.map(async (row) => {
            const [photoResult, signatureResult] = await Promise.all([
              storage.createSignedUrl(row.photo_path, 60 * 60),
              storage.createSignedUrl(row.signature_path, 60 * 60),
            ]);
            if (photoResult.error) throw photoResult.error;
            if (signatureResult.error) throw signatureResult.error;
            return {
              ...row,
              photo_url: photoResult.data.signedUrl,
              signature_url: signatureResult.data.signedUrl,
            };
          }),
        );

        if (!active) return;
        setCareers(careerRows);
        setGroups(groupRows);
        setRecords(recordsWithUrls);
        onConnectionChange?.(true);
        setNotes(
          Object.fromEntries(recordsWithUrls.map((record) => [record.id, record.admin_note ?? ""])),
        );
      } catch (error) {
        console.error("No se pudieron cargar las solicitudes de credencial.", error);
        if (active) {
          onConnectionChange?.(false);
          setErrorMessage(getSeedStudentErrorMessage(error));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [onConnectionChange, reloadKey]);

  const updateStatus = async (record: ReviewRecord, status: SeedStudentStatus) => {
    setErrorMessage("");
    setSuccessMessage("");
    const note = notes[record.id]?.trim() ?? "";
    if (status === "rejected" && !note) {
      setErrorMessage("Escribe el motivo antes de rechazar la solicitud.");
      return;
    }

    setSavingId(record.id);
    try {
      const supabase = getSupabaseClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error("Tu sesión terminó. Inicia sesión de nuevo.");

      const reviewedAt = new Date().toISOString();
      const { error } = await supabase
        .from(SEED_STUDENT_TABLE)
        .update({
          status,
          admin_note: note || null,
          reviewed_by: user.id,
          reviewed_at: reviewedAt,
        })
        .eq("id", record.id)
        .select("id")
        .single();
      if (error) throw error;

      setRecords((current) =>
        current.map((item) =>
          item.id === record.id
            ? {
                ...item,
                status,
                admin_note: note || null,
              }
            : item,
        ),
      );
      setSuccessMessage(
        `Solicitud de ${record.full_name}: ${STATUS_LABELS[status].toLocaleLowerCase()}.`,
      );
    } catch (error) {
      console.error("No se pudo actualizar el estado de la solicitud.", error);
      setErrorMessage(getSeedStudentErrorMessage(error));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="seed-student-review">
      <div className="seed-student-review-toolbar">
        <p>
          Revisa los datos privados enviados por cada estudiante antes de generar la credencial.
        </p>
        <button
          type="button"
          className="teacher-form-cancel"
          disabled={loading || savingId !== null}
          onClick={() => {
            setLoading(true);
            setErrorMessage("");
            setReloadKey((key) => key + 1);
          }}
        >
          Actualizar solicitudes
        </button>
      </div>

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
      {loading ? (
        <div className="dashboard-empty-state" role="status">
          Cargando solicitudes...
        </div>
      ) : records.length === 0 ? (
        <div className="dashboard-empty-state">
          <strong>Aún no hay solicitudes</strong>
          <span>Las solicitudes enviadas desde el portal de estudiantes aparecerán aquí.</span>
        </div>
      ) : (
        <div className="seed-student-review-list">
          {records.map((record) => {
            const career = careers.find((item) => item.id === record.career_id);
            const group = groups.find((item) => item.id === record.group_id);
            const isSaving = savingId === record.id;

            return (
              <article className="seed-student-review-card" key={record.id}>
                <div className="seed-student-review-images">
                  <figure>
                    <img src={record.photo_url} alt={`Fotografía de ${record.full_name}`} />
                    <figcaption>Fotografía personal</figcaption>
                  </figure>
                  <figure>
                    <img src={record.signature_url} alt={`Firma de ${record.full_name}`} />
                    <figcaption>Firma</figcaption>
                  </figure>
                </div>
                <div className="seed-student-review-details">
                  <header>
                    <div>
                      <h3>{record.full_name}</h3>
                      <span>{record.email}</span>
                    </div>
                    <span className={`seed-student-status ${record.status}`}>
                      {STATUS_LABELS[record.status]}
                    </span>
                  </header>
                  <dl>
                    <div>
                      <dt>NSS</dt>
                      <dd>{record.nss}</dd>
                    </div>
                    <div>
                      <dt>CURP</dt>
                      <dd>{record.curp}</dd>
                    </div>
                    <div>
                      <dt>Tipo de sangre</dt>
                      <dd>{record.blood_type}</dd>
                    </div>
                    <div>
                      <dt>Carrera</dt>
                      <dd>{career?.name ?? "Carrera no disponible"}</dd>
                    </div>
                    <div>
                      <dt>Grupo</dt>
                      <dd>
                        {group ? `${group.name} · ${group.school_year}` : "Grupo no disponible"}
                      </dd>
                    </div>
                    <div>
                      <dt>Enviado</dt>
                      <dd>{new Date(record.created_at).toLocaleDateString()}</dd>
                    </div>
                  </dl>
                  <label>
                    Nota para el estudiante
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={notes[record.id] ?? ""}
                      disabled={isSaving}
                      onChange={(event) =>
                        setNotes((current) => ({ ...current, [record.id]: event.target.value }))
                      }
                    />
                  </label>
                  <div className="seed-student-review-actions">
                    <button
                      type="button"
                      className="teacher-form-cancel"
                      disabled={isSaving}
                      onClick={() => void updateStatus(record, "rejected")}
                    >
                      {isSaving ? "Guardando..." : "Rechazar"}
                    </button>
                    <button
                      type="button"
                      className="teacher-form-submit"
                      disabled={isSaving}
                      onClick={() => void updateStatus(record, "approved")}
                    >
                      {isSaving ? "Guardando..." : "Aprobar"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
