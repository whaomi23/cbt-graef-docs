import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminDashboard } from "@/features/admin/AdminDashboard";

const { getSupabaseClientMock } = vi.hoisted(() => ({
  getSupabaseClientMock: vi.fn(),
}));

vi.mock("@/auth/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/auth/auth")>();
  return { ...actual, getSupabaseClient: getSupabaseClientMock };
});

describe("admin teacher cards", () => {
  beforeEach(() => {
    getSupabaseClientMock.mockReturnValue({
      from: (table: string) => ({
        select: () => ({
          order: async () =>
            table === "profiles"
              ? {
                  data: [
                    {
                      id: "profile-1",
                      email: "teacher@example.com",
                      full_name: "Teacher Example",
                      role: "profesor",
                    },
                  ],
                  error: null,
                }
              : { data: null, error: new Error("No se pudo consultar teachers.") },
        }),
      }),
    });
  });

  it("opens the completion form when the teacher-record query fails", async () => {
    render(
      <AdminDashboard
        profile={{ email: "admin@example.com", fullName: "Admin", role: "admin" }}
        onSignOut={vi.fn()}
      />,
    );

    const professorNavigation = screen
      .getAllByRole("button", { name: "Profesores" })
      .find((button) => button.closest(".desktop-sidebar"));
    if (!professorNavigation) throw new Error("No se encontró la sección Profesores.");
    fireEvent.click(professorNavigation);

    const completeButton = await screen.findByRole("button", {
      name: "Completar expediente",
    });
    expect(completeButton).toBeEnabled();
    fireEvent.click(completeButton);

    expect(screen.getByRole("dialog", { name: "Completar expediente" })).toBeInTheDocument();
    expect(screen.getByLabelText("Edad")).toBeInTheDocument();
    expect(screen.getByLabelText("NSS")).toBeInTheDocument();
    expect(screen.getByLabelText("Número telefónico")).toBeInTheDocument();
    expect(screen.getByLabelText("Domicilio")).toBeInTheDocument();
    expect(screen.getByLabelText("CURP")).toBeInTheDocument();
    expect(screen.getByLabelText("Acta de nacimiento")).toBeInTheDocument();
  });

  it("highlights the academic role and labels teacher profile details with relevant icons", async () => {
    render(
      <AdminDashboard
        profile={{ email: "admin@example.com", fullName: "Admin", role: "admin" }}
        onSignOut={vi.fn()}
      />,
    );

    const professorNavigation = screen
      .getAllByRole("button", { name: "Profesores" })
      .find((button) => button.closest(".desktop-sidebar"));
    if (!professorNavigation) throw new Error("No se encontró la sección Profesores.");
    fireEvent.click(professorNavigation);

    expect(await screen.findByText("Docente académico · CBT Graef Docs")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Profesores registrados" })).toHaveClass(
      "teacher-grid",
    );
    fireEvent.click(screen.getByRole("button", { name: "Ver datos de Teacher Example" }));

    expect(screen.getByText("Rol académico")).toBeInTheDocument();
    expect(screen.getByText("Profesor")).toBeInTheDocument();
    expect(screen.getByText("Correo institucional")).toBeInTheDocument();
    expect(screen.getByText("teacher@example.com")).toBeInTheDocument();
    expect(screen.getByText("Expediente digital")).toBeInTheDocument();
  });

  it("offers administrators a live two-sided credential preview", async () => {
    render(
      <AdminDashboard
        profile={{ email: "admin@example.com", fullName: "Admin CBT", role: "admin" }}
        onSignOut={vi.fn()}
      />,
    );

    const credentialNavigation = screen
      .getAllByRole("button", { name: "Mi credencial" })
      .find((button) => button.closest(".desktop-sidebar"));
    if (!credentialNavigation) throw new Error("No se encontró la sección Mi credencial.");
    fireEvent.click(credentialNavigation);

    expect(
      await screen.findByRole("heading", { name: "Mi credencial", level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getByText("Frente")).toBeInTheDocument();
    expect(screen.getByText("Reverso")).toBeInTheDocument();
    expect(screen.getByText("admin@example.com")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Área administrativa"), {
      target: { value: "Control escolar" },
    });
    fireEvent.change(screen.getByLabelText("NSS"), { target: { value: "12345678901" } });
    fireEvent.change(screen.getByLabelText("CURP"), {
      target: { value: "LOPM900101MDFXXX01" },
    });
    fireEvent.change(screen.getByLabelText("Tipo de sangre"), { target: { value: "O+" } });

    expect(screen.getByText("Control escolar")).toBeInTheDocument();
    expect(screen.getByText("12345678901")).toBeInTheDocument();
    expect(screen.getByText("LOPM900101MDFXXX01")).toBeInTheDocument();
    expect(screen.getAllByText("O+").length).toBeGreaterThan(1);
    expect(screen.getByLabelText("Carrera registrada")).toBeInTheDocument();
    expect(screen.getByLabelText("Grupo y ciclo escolar")).toBeInTheDocument();
    expect(screen.getByLabelText("Firma para la credencial")).toBeInTheDocument();
  });
});
