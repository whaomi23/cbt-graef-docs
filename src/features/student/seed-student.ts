export const SEED_STUDENT_TABLE = "seed_student";
export const SEED_STUDENT_BUCKET = "seed-student-documents";

export type Career = { id: string; name: string };
export type SchoolGroup = {
  id: string;
  name: string;
  school_year: string;
  career_id: string;
};
export type SeedStudentStatus = "pending" | "approved" | "rejected";
export type SeedStudentRecord = {
  id?: string;
  profile_id: string;
  full_name: string;
  email: string;
  nss: string;
  curp: string;
  blood_type: string;
  career_id: string;
  group_id: string;
  photo_path: string;
  signature_path: string;
  status: SeedStudentStatus;
  admin_note: string | null;
};

export function isCareer(value: unknown): value is Career {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return typeof row["id"] === "string" && typeof row["name"] === "string";
}

export function isSchoolGroup(value: unknown): value is SchoolGroup {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row["id"] === "string" &&
    typeof row["name"] === "string" &&
    typeof row["school_year"] === "string" &&
    typeof row["career_id"] === "string"
  );
}

export function isSeedStudentRecord(value: unknown): value is SeedStudentRecord {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row["profile_id"] === "string" &&
    typeof row["full_name"] === "string" &&
    typeof row["email"] === "string" &&
    typeof row["nss"] === "string" &&
    typeof row["curp"] === "string" &&
    typeof row["blood_type"] === "string" &&
    typeof row["career_id"] === "string" &&
    typeof row["group_id"] === "string" &&
    typeof row["photo_path"] === "string" &&
    typeof row["signature_path"] === "string" &&
    (row["status"] === "pending" || row["status"] === "approved" || row["status"] === "rejected") &&
    (row["admin_note"] === null || typeof row["admin_note"] === "string")
  );
}

export function getSeedStudentErrorMessage(error: unknown) {
  const code = typeof error === "object" && error !== null && "code" in error ? error.code : null;
  const message =
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
      ? error.message
      : "";
  const normalizedMessage = message.toLocaleLowerCase();

  if (
    code === "PGRST202" ||
    code === "PGRST205" ||
    normalizedMessage.includes("could not find the table") ||
    normalizedMessage.includes("could not find the function")
  ) {
    return "Falta la configuración de seed_student. Ejecuta el archivo supabase/seed_student.sql en Supabase.";
  }
  if (code === "23505") return "El NSS o la CURP ya está registrado.";
  if (code === "42501" || normalizedMessage.includes("row-level security")) {
    return "Supabase bloqueó la operación. Revisa las políticas RLS incluidas en supabase/seed_student.sql.";
  }
  if (normalizedMessage.includes("bucket not found")) {
    return `No existe el almacenamiento privado "${SEED_STUDENT_BUCKET}". Ejecuta el SQL de configuración.`;
  }
  return error instanceof Error ? error.message : "No se pudo guardar la solicitud.";
}
