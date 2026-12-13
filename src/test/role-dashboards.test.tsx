import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminDashboard } from "@/features/admin/AdminDashboard";
import { TeacherDashboard } from "@/features/teacher/TeacherDashboard";
import { StudentDashboard } from "@/features/student/StudentDashboard";
import { OverviewCharts } from "@/components/dashboard/OverviewCharts";
import type { AuthProfile } from "@/auth/auth";

const profiles: Record<AuthProfile["role"], AuthProfile> = {
  admin: { email: "admin@example.com", fullName: "Admin CBT", role: "admin" },
  profesor: { email: "teacher@example.com", fullName: "Docente CBT", role: "profesor" },
  alumno: { email: "student@example.com", fullName: "Alumno CBT", role: "alumno" },
};

describe("role dashboards", () => {
  it("shows professor and student directories as cards instead of tables", () => {
    render(<AdminDashboard profile={profiles.admin} onSignOut={vi.fn()} />);

    const teacherButton = screen
      .getAllByRole("button", { name: "Profesores" })
      .find((button) => button.closest(".desktop-sidebar"));
    if (!teacherButton) throw new Error("No se encontró el acceso de escritorio a Profesores.");
    fireEvent.click(teacherButton);

    expect(screen.getByRole("heading", { name: "Profesores" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Profesores registrados" })).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    const studentButton = screen
      .getAllByRole("button", { name: "Alumnos" })
      .find((button) => button.closest(".desktop-sidebar"));
    if (!studentButton) throw new Error("No se encontró el acceso de escritorio a Alumnos.");
    fireEvent.click(studentButton);

    expect(screen.getByRole("heading", { name: "Alumnos" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Alumnos registrados" })).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("shows teacher-specific navigation", () => {
    render(<TeacherDashboard profile={profiles.profesor} onSignOut={vi.fn()} />);

    expect(screen.getAllByRole("button", { name: "Mis grupos" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: "Calificaciones" }).length).toBeGreaterThan(0);
    expect(screen.queryAllByRole("button", { name: "Profesores" })).toHaveLength(0);
  });

  it("shows student-specific navigation", () => {
    render(<StudentDashboard profile={profiles.alumno} onSignOut={vi.fn()} />);

    expect(screen.getAllByRole("button", { name: "Mis materias" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: "Mis documentos" }).length).toBeGreaterThan(0);
    expect(screen.queryAllByRole("button", { name: "Profesores" })).toHaveLength(0);
  });

  it("supports collapsing, filtering sections, and signing out from the sidebar", () => {
    const onSignOut = vi.fn();
    const { container } = render(
      <TeacherDashboard profile={profiles.profesor} onSignOut={onSignOut} />,
    );

    const collapseButton = screen.getByRole("button", { name: "Contraer menú" });
    expect(collapseButton).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(collapseButton);
    expect(container.querySelector(".dashboard-app")).toHaveClass("sidebar-collapsed");
    expect(screen.getByRole("button", { name: "Expandir menú" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    fireEvent.click(screen.getByRole("button", { name: "Buscar sección" }));
    expect(container.querySelector(".dashboard-app")).not.toHaveClass("sidebar-collapsed");

    const searchInput = screen
      .getAllByLabelText("Buscar sección")
      .find((input) => input.closest(".desktop-sidebar"));
    if (!searchInput) throw new Error("No se encontró el buscador de escritorio.");
    fireEvent.change(searchInput, { target: { value: "Calificaciones" } });

    expect(
      screen
        .getAllByRole("button", { name: "Calificaciones" })
        .some((b) => b.closest(".desktop-sidebar")),
    ).toBe(true);
    expect(
      screen
        .queryAllByRole("button", { name: "Mis grupos" })
        .some((b) => b.closest(".desktop-sidebar")),
    ).toBe(false);

    const clearButton = screen
      .getAllByRole("button", { name: "Limpiar búsqueda" })
      .find((button) => button.closest(".desktop-sidebar"));
    if (!clearButton) throw new Error("No se encontró el botón para limpiar búsqueda.");
    fireEvent.click(clearButton);
    expect(
      screen
        .getAllByRole("button", { name: "Mis grupos" })
        .some((b) => b.closest(".desktop-sidebar")),
    ).toBe(true);

    const profileTrigger = screen.getByRole("button", {
      name: "Opciones de cuenta de Docente CBT",
    });
    fireEvent.click(profileTrigger);
    expect(screen.getByRole("region", { name: "Cuenta actual" })).toHaveTextContent(
      "teacher@example.com",
    );

    const sidebarLogout = screen
      .getAllByRole("button", { name: "Cerrar sesión" })
      .find((button) => button.closest(".desktop-sidebar"));
    if (!sidebarLogout) throw new Error("No se encontró el botón de cerrar sesión.");
    fireEvent.click(sidebarLogout);
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it("renders pie and bar charts on the admin Inicio overview", async () => {
    render(<AdminDashboard profile={profiles.admin} onSignOut={vi.fn()} />);

    expect(
      screen.getByRole("region", { name: "Gráficas estadísticas de inicio" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Usuarios registrados" })).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Expedientes docentes" })).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Resumen institucional" })).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Grupos por carrera" })).toBeInTheDocument();

    const donutButton = screen
      .getAllByRole("button", { name: "Dona" })
      .find((button) => button.closest('[aria-label="Vista de Usuarios registrados"]'));
    if (!donutButton) throw new Error("No se encontró el selector Dona.");
    fireEvent.click(donutButton);
    expect(donutButton).toHaveAttribute("aria-pressed", "true");
  });

  it("renders pie percentages and bar totals from registered user counts", () => {
    render(
      <OverviewCharts
        charts={[
          {
            id: "users-pie",
            title: "Usuarios registrados",
            subtitle: "Distribución por rol",
            type: "pie",
            totalLabel: "Usuarios",
            segments: [
              { id: "alumnos", label: "Alumnos", value: 60, tone: "lime" },
              { id: "profesores", label: "Profesores", value: 30, tone: "signal" },
              { id: "admins", label: "Administradores", value: 10, tone: "amber" },
            ],
          },
          {
            id: "summary-bar",
            title: "Resumen institucional",
            subtitle: "Módulos activos",
            type: "bar",
            totalLabel: "Registros",
            segments: [
              { id: "carreras", label: "Carreras", value: 4, tone: "mint" },
              { id: "grupos", label: "Grupos", value: 8, tone: "signal" },
            ],
          },
        ]}
      />,
    );

    expect(
      screen.getByRole("img", { name: "Usuarios registrados: total 100" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("60%").length).toBeGreaterThan(0);
    expect(screen.getAllByText("30%").length).toBeGreaterThan(0);
    expect(screen.getAllByText("10%").length).toBeGreaterThan(0);
    expect(screen.getByText("Registros: 12")).toBeInTheDocument();
  });

  it("navigates from pending notifications and opens the header account menu", () => {
    const onSignOut = vi.fn();
    render(<TeacherDashboard profile={profiles.profesor} onSignOut={onSignOut} />);

    const bellButton = screen.getByRole("button", { name: /Ver secciones pendientes/i });
    fireEvent.click(bellButton);
    const notifRegion = screen.getByRole("region", { name: "Secciones pendientes" });
    const califButton = Array.from(notifRegion.querySelectorAll("button")).find((button) =>
      button.textContent?.includes("Calificaciones"),
    );
    if (!califButton) throw new Error("No se encontró el acceso a Calificaciones.");
    fireEvent.click(califButton);
    expect(screen.getByRole("heading", { name: "Calificaciones" })).toBeInTheDocument();

    const headerProfileButton = screen.getByRole("button", { name: "Cuenta de Docente CBT" });
    fireEvent.click(headerProfileButton);
    const accountMenu = screen.getByRole("region", { name: "Menú de cuenta" });
    expect(accountMenu).toHaveTextContent("teacher@example.com");

    const logoutButton = Array.from(accountMenu.querySelectorAll("button")).find((button) =>
      button.textContent?.includes("Cerrar sesión"),
    );
    if (!logoutButton) throw new Error("No se encontró el botón de cerrar sesión.");
    fireEvent.click(logoutButton);
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});
