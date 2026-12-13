import { isAuthRole, type AuthRole } from "@/auth/auth";

export type RegisteredUser = {
  id: string;
  email: string;
  full_name: string | null;
  role: AuthRole;
};

export function isRegisteredUser(value: unknown): value is RegisteredUser {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row["id"] === "string" &&
    typeof row["email"] === "string" &&
    (row["full_name"] === null || typeof row["full_name"] === "string") &&
    isAuthRole(row["role"])
  );
}

export function countRegisteredUsers(users: RegisteredUser[]) {
  return {
    total: users.length,
    admin: users.filter((user) => user.role === "admin").length,
    profesor: users.filter((user) => user.role === "profesor").length,
    alumno: users.filter((user) => user.role === "alumno").length,
  };
}

export function createRegisteredUserRows(users: RegisteredUser[], search = "") {
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const roleLabels: Record<AuthRole, string> = {
    admin: "Administrador",
    profesor: "Profesor",
    alumno: "Alumno",
  };

  return users
    .map((user) => [
      user.full_name || user.email.split("@")[0] || "Usuario",
      user.email,
      roleLabels[user.role],
      user.id,
    ])
    .filter((row) => row.join(" ").toLocaleLowerCase().includes(normalizedSearch));
}
