import { describe, expect, it } from "vitest";
import {
  countTeacherDocuments,
  createTeacherDirectoryEntries,
  type TeacherRecord,
} from "@/features/admin/teacher-directory";

const teacher: TeacherRecord = {
  id: "teacher-1",
  full_name: "Ana López",
  age: 35,
  specialty: "Matemáticas",
  nss: "12345678901",
  curp: "LOPA900101MDFXXX01",
  address: "Calle 1",
  phone: "5512345678",
  blood_type: "O+",
  signature_path: null,
  email: "ana@example.com",
  photo_path: null,
  birth_certificate_path: null,
  proof_of_address_path: null,
  ine_path: null,
  rfc_path: null,
  visa_path: null,
  is_active: true,
};

describe("teacher directory", () => {
  it("matches teacher records with professor profiles by normalized email", () => {
    const profiles = [
      {
        id: "profile-1",
        email: " ANA@EXAMPLE.COM ",
        full_name: "Ana López",
        role: "profesor" as const,
      },
    ];

    const [entry] = createTeacherDirectoryEntries([teacher], profiles);

    expect(entry?.profile.id).toBe("profile-1");
    expect(entry?.record).toEqual(teacher);
  });

  it("includes professor profiles that have no expediente record", () => {
    const profiles = [
      {
        id: "profile-2",
        email: "nuevo@example.com",
        full_name: "Nuevo Docente",
        role: "profesor" as const,
      },
    ];

    const [entry] = createTeacherDirectoryEntries([], profiles);

    expect(entry?.profile.full_name).toBe("Nuevo Docente");
    expect(entry?.record).toBeNull();
  });

  it("excludes non-professor profiles from the teacher cards", () => {
    const profiles = [
      {
        id: "student-1",
        email: "alumno@example.com",
        full_name: "Alumno",
        role: "alumno" as const,
      },
    ];

    expect(createTeacherDirectoryEntries([], profiles)).toEqual([]);
  });

  it("counts the digital expediente documents already stored", () => {
    expect(countTeacherDocuments(teacher)).toBe(0);
    expect(
      countTeacherDocuments({
        ...teacher,
        photo_path: "photo.png",
        ine_path: "ine.pdf",
      }),
    ).toBe(2);
  });
});
