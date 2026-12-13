import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { getSupabaseClient } from "@/auth/auth";

type CareerPreset = { name: string; code: string };

const CAREER_PRESETS: CareerPreset[] = [
  { name: "Técnico en Informática", code: "INF" },
  { name: "Contabilidad", code: "CON" },
  { name: "Mecatrónica", code: "MEC" },
  { name: "Laboratorio Químico", code: "LQ" },
];

export function CareerRegistrationForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const trimmedName = name.trim();
    const trimmedCode = code.trim().toUpperCase();

    if (!trimmedName || !trimmedCode) {
      setError("Captura el nombre y la clave de la carrera.");
      return;
    }

    setSaving(true);
    try {
      const { error: insertError } = await getSupabaseClient()
        .from("careers")
        .insert({ name: trimmedName, code: trimmedCode, is_active: true });

      if (insertError) throw insertError;

      setSuccess(`Carrera «${trimmedName}» registrada correctamente.`);
      setName("");
      setCode("");
      onCreated();
    } catch (cause) {
      const errorCode =
        typeof cause === "object" && cause !== null && "code" in cause ? cause.code : null;
      setError(
        errorCode === "23505"
          ? "Ya existe una carrera con esa clave."
          : cause instanceof Error
            ? cause.message
            : "No se pudo guardar la carrera.",
      );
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
        aria-labelledby="create-career-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="teacher-form-header">
          <div>
            <p>Gestión académica</p>
            <h2 id="create-career-title">Crear carrera</h2>
            <span>Registra una carrera de la oferta académica del plantel.</span>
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
          <fieldset className="teacher-form-documents">
            <legend>Selección rápida</legend>
            <p>Toca una carrera para completar los campos automáticamente.</p>
            <div className="career-preset-grid">
              {CAREER_PRESETS.map((preset) => (
                <button
                  type="button"
                  className="career-preset"
                  key={preset.code}
                  onClick={() => {
                    setName(preset.name);
                    setCode(preset.code);
                  }}
                >
                  <strong>{preset.name}</strong>
                  <span>{preset.code}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="teacher-form-fields">
            <label>
              Nombre de la carrera
              <input
                name="name"
                value={name}
                placeholder="Ej. Técnico en Informática"
                required
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label>
              Clave
              <input
                name="code"
                value={code}
                placeholder="Ej. INF"
                required
                onChange={(event) => setCode(event.target.value)}
              />
            </label>
          </div>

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
            <button type="submit" className="teacher-form-submit" disabled={saving}>
              {saving ? "Guardando..." : "Guardar carrera"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
