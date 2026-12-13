import { describe, expect, it } from "vitest";
import {
  countRegisteredUsers,
  createRegisteredUserRows,
  isRegisteredUser,
  type RegisteredUser,
} from "@/features/admin/user-directory";

const users: RegisteredUser[] = [
  { id: "1", email: "admin@example.com", full_name: "Admin", role: "admin" },
  { id: "2", email: "teacher@example.com", full_name: "Teacher", role: "profesor" },
  { id: "3", email: "student@example.com", full_name: null, role: "alumno" },
];

describe("registered user directory", () => {
  it("counts all profiles by role", () => {
    expect(countRegisteredUsers(users)).toEqual({
      total: 3,
      admin: 1,
      profesor: 1,
      alumno: 1,
    });
  });

  it("shows each profile's email, role, and id and filters by email", () => {
    expect(createRegisteredUserRows(users, "teacher@example.com")).toEqual([
      ["Teacher", "teacher@example.com", "Profesor", "2"],
    ]);
  });

  it("can build professor and student directories from profiles alone", () => {
    expect(createRegisteredUserRows(users.filter((user) => user.role === "profesor"))).toEqual([
      ["Teacher", "teacher@example.com", "Profesor", "2"],
    ]);
    expect(createRegisteredUserRows(users.filter((user) => user.role === "alumno"))).toEqual([
      ["student", "student@example.com", "Alumno", "3"],
    ]);
  });

  it("rejects profiles with unsupported roles or missing fields", () => {
    expect(isRegisteredUser(users[0])).toBe(true);
    expect(
      isRegisteredUser({ id: "4", email: "x@example.com", full_name: "X", role: "staff" }),
    ).toBe(false);
  });
});
