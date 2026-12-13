import type { RegisteredUser } from "./user-directory";

export const SCHOOL_CREDENTIALS_BUCKET = "school-credentials";
export const STUDENT_CREDENTIALS_TABLE = "student_credentials";

export type StudentCredentialRecord = {
  profile_id: string;
  enrollment_number: string;
  nss: string;
  curp: string;
  address: string;
  blood_type: string;
  photo_path: string | null;
  signature_path: string | null;
};

export type GroupStudentRecord = {
  group_id: string;
  student_profile_id: string;
};

export type StudentCredentialGroup = {
  id: string;
  name: string;
  school_year: string;
  career_name: string;
};

export function isStudentCredentialRecord(value: unknown): value is StudentCredentialRecord {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row["profile_id"] === "string" &&
    typeof row["enrollment_number"] === "string" &&
    typeof row["nss"] === "string" &&
    typeof row["curp"] === "string" &&
    typeof row["address"] === "string" &&
    typeof row["blood_type"] === "string" &&
    (row["photo_path"] === null || typeof row["photo_path"] === "string") &&
    (row["signature_path"] === null || typeof row["signature_path"] === "string")
  );
}

export function isGroupStudentRecord(value: unknown): value is GroupStudentRecord {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return typeof row["group_id"] === "string" && typeof row["student_profile_id"] === "string";
}

export function getStudentDisplayName(profile: RegisteredUser) {
  return profile.full_name || profile.email.split("@")[0] || "Alumno";
}
