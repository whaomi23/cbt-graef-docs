import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminCredentialSection } from "@/features/admin/AdminCredentialSection";

describe("admin credential section", () => {
  it("uses registered career and group options and updates personal details live", () => {
    const originalCreateObjectUrl = URL.createObjectURL;
    const originalRevokeObjectUrl = URL.revokeObjectURL;
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: () => "blob:admin-signature",
    });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });

    const { unmount } = render(
      <AdminCredentialSection
        profile={{ email: "admin@example.com", fullName: "Admin CBT", role: "admin" }}
        careers={[
          { id: "career-1", name: "Técnico en Informática", code: "TI" },
          { id: "career-2", name: "Contabilidad", code: "CO" },
        ]}
        groups={[
          {
            id: "group-1",
            name: "3A",
            school_year: "2026-2027",
            career_id: "career-1",
          },
          {
            id: "group-2",
            name: "4B",
            school_year: "2027-2028",
            career_id: "career-2",
          },
          {
            id: "group-3",
            name: "5A",
            school_year: "2028-2029",
            career_id: "career-2",
          },
        ]}
        academicLoading={false}
        academicError=""
      />,
    );

    expect(
      screen.getByText(/Indica tu área de trabajo, teléfono de contacto y domicilio del plantel/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Identificación académica/ }));
    expect(
      screen.getByText(/Completa NSS, CURP y tipo de sangre/),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("NSS"), { target: { value: "12345678901" } });
    fireEvent.change(screen.getByLabelText("CURP"), {
      target: { value: "lopm900101mdfxxx01" },
    });
    fireEvent.change(screen.getByLabelText("Tipo de sangre"), { target: { value: "O+" } });
    fireEvent.change(screen.getByLabelText("Carrera registrada"), {
      target: { value: "career-2" },
    });
    fireEvent.change(screen.getByLabelText("Grupo y ciclo escolar"), {
      target: { value: "group-3" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Foto y firma/ }));
    expect(
      screen.getByText(/Carga una fotografía para el frente y tu firma para el reverso/),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Fotografía para la credencial"), {
      target: {
        files: [new File(["foto"], "foto.jpg", { type: "image/jpeg" })],
      },
    });
    fireEvent.change(screen.getByLabelText("Firma para la credencial"), {
      target: {
        files: [new File(["firma"], "firma.png", { type: "image/png" })],
      },
    });

    expect(screen.getByText("12345678901")).toBeInTheDocument();
    expect(screen.getByText("LOPM900101MDFXXX01")).toBeInTheDocument();
    expect(screen.getByText("O+")).toBeInTheDocument();
    expect(screen.getByText("Contabilidad")).toBeInTheDocument();
    expect(screen.getByText("2028-2029")).toBeInTheDocument();
    expect(screen.getByText("5A")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Vista previa de la fotografía de Admin CBT" }),
    ).toHaveAttribute("src", "blob:admin-signature");
    expect(screen.getByRole("img", { name: "Firma de Admin CBT" })).toHaveAttribute(
      "src",
      "blob:admin-signature",
    );

    unmount();
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: originalCreateObjectUrl,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: originalRevokeObjectUrl,
    });
  });
});
