import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CareerRegistrationForm } from "@/components/dashboard/CareerRegistrationForm";

const { getSupabaseClientMock } = vi.hoisted(() => ({
  getSupabaseClientMock: vi.fn(),
}));

vi.mock("@/auth/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/auth/auth")>();
  return { ...actual, getSupabaseClient: getSupabaseClientMock };
});

describe("career registration form", () => {
  it("fills the fields when a quick-select preset is chosen", () => {
    getSupabaseClientMock.mockReturnValue({ from: vi.fn() });

    const { container } = render(
      <CareerRegistrationForm onClose={vi.fn()} onCreated={vi.fn()} />,
    );

    expect(screen.getByRole("dialog", { name: "Crear carrera" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Técnico en Informática/ }));

    expect(container.querySelector<HTMLInputElement>('[name="name"]')?.value).toBe(
      "Técnico en Informática",
    );
    expect(container.querySelector<HTMLInputElement>('[name="code"]')?.value).toBe("INF");
  });

  it("saves the career and triggers the refresh callback", async () => {
    const insert = vi.fn(async () => ({ error: null }));
    getSupabaseClientMock.mockReturnValue({ from: () => ({ insert }) });
    const onCreated = vi.fn();

    const { container } = render(
      <CareerRegistrationForm onClose={vi.fn()} onCreated={onCreated} />,
    );

    fireEvent.change(container.querySelector('[name="name"]')!, {
      target: { value: "Mecatrónica" },
    });
    fireEvent.change(container.querySelector('[name="code"]')!, {
      target: { value: "mec" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar carrera" }));

    expect(await screen.findByText(/registrada correctamente/)).toBeInTheDocument();
    expect(insert).toHaveBeenCalledWith({
      name: "Mecatrónica",
      code: "MEC",
      is_active: true,
    });
    expect(onCreated).toHaveBeenCalledTimes(1);
  });

  it("reports a friendly message when the code already exists", async () => {
    const insert = vi.fn(async () => ({ error: { code: "23505", message: "duplicate" } }));
    getSupabaseClientMock.mockReturnValue({ from: () => ({ insert }) });

    const { container } = render(
      <CareerRegistrationForm onClose={vi.fn()} onCreated={vi.fn()} />,
    );

    fireEvent.change(container.querySelector('[name="name"]')!, {
      target: { value: "Contabilidad" },
    });
    fireEvent.change(container.querySelector('[name="code"]')!, {
      target: { value: "CON" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar carrera" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ya existe una carrera con esa clave.",
    );
  });

  it("prevents saving when the fields are blank", () => {
    const insert = vi.fn();
    getSupabaseClientMock.mockReturnValue({ from: () => ({ insert }) });

    const { container } = render(
      <CareerRegistrationForm onClose={vi.fn()} onCreated={vi.fn()} />,
    );

    fireEvent.change(container.querySelector('[name="name"]')!, {
      target: { value: "   " },
    });
    fireEvent.change(container.querySelector('[name="code"]')!, {
      target: { value: "   " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar carrera" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Captura el nombre y la clave de la carrera.",
    );
    expect(insert).not.toHaveBeenCalled();
  });
});
