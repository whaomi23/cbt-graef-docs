import type { RegisteredUser } from "./user-directory";

export type TeacherRecord = {
  id: string;
  full_name: string;
  age: number;
  specialty: string;
  nss: string;
  curp: string;
  address: string;
  phone: string;
  blood_type: string | null;
  signature_path: string | null;
  email: string;
  photo_path: string | null;
  birth_certificate_path: string | null;
  proof_of_address_path: string | null;
  ine_path: string | null;
  rfc_path: string | null;
  visa_path: string | null;
  is_active: boolean;
};

export type TeacherDirectoryEntry = {
  profile: RegisteredUser;
  record: TeacherRecord | null;
};

export function isTeacherRecord(value: unknown): value is TeacherRecord {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  const nullablePaths = [
    "photo_path",
    "signature_path",
    "birth_certificate_path",
    "proof_of_address_path",
    "ine_path",
    "rfc_path",
    "visa_path",
  ];

  return (
    typeof row["id"] === "string" &&
    typeof row["full_name"] === "string" &&
    typeof row["age"] === "number" &&
    typeof row["specialty"] === "string" &&
    typeof row["nss"] === "string" &&
    typeof row["curp"] === "string" &&
    typeof row["address"] === "string" &&
    typeof row["phone"] === "string" &&
    (row["blood_type"] === null || typeof row["blood_type"] === "string") &&
    typeof row["email"] === "string" &&
    typeof row["is_active"] === "boolean" &&
    nullablePaths.every((field) => row[field] === null || typeof row[field] === "string")
  );
}

export function createTeacherDirectoryEntries(
  teachers: TeacherRecord[],
  profiles: RegisteredUser[],
): TeacherDirectoryEntry[] {
  const recordsByEmail = new Map<string, TeacherRecord>();
  for (const teacher of teachers) {
    const email = teacher.email.trim().toLowerCase();
    if (!recordsByEmail.has(email)) recordsByEmail.set(email, teacher);
  }

  return profiles
    .filter((profile) => profile.role === "profesor")
    .map((profile) => ({
      profile,
      record: recordsByEmail.get(profile.email.trim().toLowerCase()) ?? null,
    }));
}

export function countTeacherDocuments(teacher: TeacherRecord | null) {
  if (!teacher) return 0;
  return [
    teacher.photo_path,
    teacher.birth_certificate_path,
    teacher.proof_of_address_path,
    teacher.ine_path,
    teacher.rfc_path,
    teacher.visa_path,
  ].filter(Boolean).length;
}
