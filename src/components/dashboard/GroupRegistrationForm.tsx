import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { getSupabaseClient } from "@/auth/auth";
import type { RegisteredUser } from "@/features/admin/user-directory";

type Career = { id: string; name: string; code: string };

const weekdays = [
  { key: "lunes", label: "Lunes", value: 1 },
  { key: "martes", label: "Martes", value: 2 },
  { key: "miercoles", label: "Miércoles", value: 3 },
  { key: "jueves", label: "Jueves", value: 4 },
  { key: "viernes", label: "Viernes", value: 5 },
] as const;

export function GroupRegistrationForm({
  profiles,
  profilesLoading,
  onClose,
  onCreated,
}: {
  profiles: RegisteredUser[];
  profilesLoading: boolean;
  onClose: () => void;
  onCreated?: () => void;
}) {
  const [careers, setCareers] = useState<Career[]>([]);
  const [careersLoading, setCareersLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const { data, error: queryError } = await getSupabaseClient()
          .from("careers")
          .select("id, name, code")
          .eq("is_active", true)
          .order("name");

        if (queryError) throw queryError;
        if (active) setCareers((data ?? []) as Career[]);
      } catch (cause) {
        if (active) {
          setError(cause instanceof Error ? cause.message : "No se pudieron cargar las carreras.");
        }
      } finally {
        if (active) setCareersLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const teachers = profiles.filter((profile) => profile.role === "profesor");
  const students = profiles.filter((profile) => profile.role === "alumno");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const form = event.currentTarget;
    const values = new FormData(form);
    const careerId = String(values.get("career_id") ?? "");
    const teacherId = String(values.get("teacher_profile_id") ?? "");
    const studentIds = values.getAll("students").map(String);
    const schedule = weekdays.map((day) => ({
      weekday: day.value,
      subject: String(values.get(`subject-${day.key}`) ?? "").trim(),
      startsAt: String(values.get(`start-${day.key}`) ?? ""),
      endsAt: String(values.get(`end-${day.key}`) ?? ""),
    }));

    if (!studentIds.length) {
      setError("Selecciona al menos un alumno.");
      return;
    }
    if (schedule.some((day) => !day.subject || !day.startsAt || !day.endsAt)) {
      setError("Completa materia e inicio/fin para cada día de lunes a viernes.");
      return;
    }
    if (schedule.some((day) => day.endsAt <= day.startsAt)) {
      setError("La hora de fin debe ser posterior a la hora de inicio.");
      return;
    }

    setSaving(true);
    let groupId: string | null = null;
    const supabase = getSupabaseClient();

    try {
      const { data: group, error: groupError } = await supabase
        .from("school_groups")
        .insert({
          name: String(values.get("group_name") ?? "").trim(),
          school_year: String(values.get("school_year") ?? "").trim(),
          career_id: careerId,
          teacher_profile_id: teacherId,
        })
        .select("id")
        .single();

      if (groupError) throw groupError;
      groupId = group.id;

      const { error: studentsError } = await supabase.from("group_students").insert(
        studentIds.map((studentId) => ({
          group_id: group.id,
          student_profile_id: studentId,
        })),
      );
      if (studentsError) throw studentsError;

      for (const day of schedule) {
        const { data: subject, error: subjectError } = await supabase
          .from("subjects")
          .upsert({ career_id: careerId, name: day.subject }, { onConflict: "career_id,name" })
          .select("id")
          .single();

        if (subjectError) throw subjectError;

        const { error: scheduleError } = await supabase.from("group_schedules").insert({
          group_id: group.id,
          subject_id: subject.id,
          weekday: day.weekday,
          starts_at: day.startsAt,
          ends_at: day.endsAt,
        });
        if (scheduleError) throw scheduleError;
      }

      setSuccess("Grupo registrado con sus alumnos y horarios.");
      form.reset();
      onCreated?.();
    } catch (cause) {
      if (groupId) {
        await supabase.from("school_groups").delete().eq("id", groupId);
      }
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el grupo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="teacher-form-backdrop" onClick={() => !saving && onClose()}>
      <section
        className="teacher-form-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-group-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="teacher-form-header">
          <div>
            <p>Gestión académica</p>
            <h2 id="create-group-title">Crear grupo</h2>
            <span>Selecciona carrera, maestro, alumnos y materias.</span>
          </div>
          <button
            type="button"
            className="teacher-form-close"
            aria-label="Cerrar formulario"
            disabled={saving}
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </button>
        </header>

        <form className="teacher-form" onSubmit={(event) => void handleSubmit(event)}>
          <div className="teacher-form-fields">
            <label>
              Nombre del grupo
              <input name="group_name" placeholder="Ej. 1° A" required />
            </label>
            <label>
              Carrera
              <select name="career_id" defaultValue="" required disabled={careersLoading}>
                <option value="" disabled>
                  {careersLoading ? "Cargando carreras..." : "Selecciona carrera"}
                </option>
                {careers.map((career) => (
                  <option key={career.id} value={career.id}>
                    {career.name} ({career.code})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Ciclo escolar
              <input name="school_year" placeholder="Ej. 2026-2027" required />
            </label>
            <label>
              Maestro
              <select name="teacher_profile_id" defaultValue="" required disabled={profilesLoading}>
                <option value="" disabled>
                  Selecciona un maestro
                </option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.full_name || teacher.email} · {teacher.email}
                  </option>
                ))}
              </select>
            </label>
            <label className="teacher-form-full">
              Alumnos (usa Ctrl o Cmd para seleccionar varios)
              <select name="students" multiple size={5} disabled={profilesLoading}>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.full_name || student.email} · {student.email}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <fieldset className="teacher-form-documents">
            <legend>Materias y horario</legend>
            <p>Registra una materia y su horario para cada día hábil.</p>
            <div className="group-weekday-grid">
              {weekdays.map((day) => (
                <div className="group-weekday" key={day.key}>
                  <strong>{day.label}</strong>
                  <label>
                    Materia
                    <input name={`subject-${day.key}`} required />
                  </label>
                  <label>
                    Inicio
                    <input name={`start-${day.key}`} type="time" required />
                  </label>
                  <label>
                    Fin
                    <input name={`end-${day.key}`} type="time" required />
                  </label>
                </div>
              ))}
            </div>
          </fieldset>

          {!careersLoading && !careers.length && (
            <p className="teacher-form-message error" role="alert">
              No hay carreras activas. Registra una carrera antes de crear el grupo.
            </p>
          )}
          {error && (
            <p className="teacher-form-message error" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="teacher-form-message success" role="status">
              {success}
            </p>
          )}

          <div className="teacher-form-actions">
            <button
              type="button"
              className="teacher-form-cancel"
              disabled={saving}
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="teacher-form-submit"
              disabled={saving || careersLoading || profilesLoading || !careers.length}
            >
              {saving ? "Guardando..." : "Guardar grupo"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
