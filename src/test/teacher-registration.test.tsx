import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TeacherRegistrationForm } from "@/features/admin/TeacherRegistrationForm";

const { getSupabaseClientMock } = vi.hoisted(() => ({
  getSupabaseClientMock: vi.fn(),
}));

vi.mock("@/auth/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/auth/auth")>();
  return { ...actual, getSupabaseClient: getSupabaseClientMock };
});

const profile = {
  id: "profile-1",
  email: "ana@example.com",
  full_name: "Ana López",
  role: "profesor" as const,
};

describe("teacher registration form", () => {
  it("shows only expediente fields and uses the existing profile for name and email", () => {
    const { container } = render(
      <TeacherRegistrationForm
        profile={profile}
        teacher={null}
        onClose={vi.fn()}
        onCreated={vi.fn()}
      />,
    );

    expect(screen.getByRole("dialog", { name: "Completar expediente" })).toBeInTheDocument();
    expect(screen.getByText("Ana López · ana@example.com")).toBeInTheDocument();

    const expectedFields = [
      "age",
      "specialty",
      "blood_type",
      "nss",
      "curp",
      "address",
      "phone",
      "photo_path",
      "birth_certificate_path",
      "proof_of_address_path",
      "ine_path",
      "rfc_path",
      "visa_path",
      "signature_file",
    ];

    for (const field of expectedFields) {
      expect(container.querySelector(`[name="${field}"]`)).not.toBeNull();
    }

    expect(container.querySelector('[name="full_name"]')).toBeNull();
    expect(container.querySelector('[name="email"]')).toBeNull();
    expect(container.querySelector('[name="is_active"]')).toBeNull();
  });

  it("advances to the document phase after validating the required expediente data", () => {
    render(
      <TeacherRegistrationForm
        profile={profile}
        teacher={null}
        onClose={vi.fn()}
        onCreated={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText("Edad"), { target: { value: "35" } });
    fireEvent.change(screen.getByLabelText("Especialidad"), {
      target: { value: "Matemáticas" },
    });
    fireEvent.change(screen.getByLabelText("Tipo de sangre"), { target: { value: "O+" } });
    fireEvent.change(screen.getByLabelText("NSS"), { target: { value: "12345678901" } });
    fireEvent.change(screen.getByLabelText("CURP"), {
      target: { value: "LOPM900101MDFXXX01" },
    });
    fireEvent.change(screen.getByLabelText("Número telefónico"), {
      target: { value: "5512345678" },
    });
    fireEvent.change(screen.getByLabelText("Domicilio"), {
      target: { value: "Calle de prueba 123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));

    expect(screen.getByText("Paso 2 de 3")).toBeInTheDocument();
    expect(screen.getByLabelText("Acta de nacimiento")).toBeInTheDocument();
  });

  it("renders both credential sides and updates the preview with the specialty", () => {
    render(
      <TeacherRegistrationForm
        profile={profile}
        teacher={null}
        photoUrl="/teacher-profile.jpg"
        onClose={vi.fn()}
        onCreated={vi.fn()}
      />,
    );

    expect(screen.getByRole("region", { name: "Credencial escolar" })).toBeInTheDocument();
    expect(screen.getByText("Frente")).toBeInTheDocument();
    expect(screen.getByText("Reverso")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Emblema CBT Dr. Carlos Graef Fernández" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Fotografía de Ana López" })).toHaveAttribute(
      "src",
      "/teacher-profile.jpg",
    );

    fireEvent.change(screen.getByLabelText("Especialidad"), {
      target: { value: "Matemáticas" },
    });

    expect(screen.getByText("Matemáticas")).toBeInTheDocument();
  });

  it("saves when randomUUID is unavailable in the browser", async () => {
    const insertSingle = vi.fn(async () => ({ data: { id: "teacher-1" }, error: null }));
    const insert = vi.fn(() => ({ select: () => ({ single: insertSingle }) }));
    getSupabaseClientMock.mockReturnValue({
      auth: {
        getUser: async () => ({ data: { user: { id: "admin-1" } }, error: null }),
      },
      from: (table: string) =>
        table === "profiles"
          ? {
              select: () => ({
                eq: () => ({
                  single: async () => ({ data: { role: "admin" }, error: null }),
                }),
              }),
            }
          : { insert },
      storage: {
        from: () => ({
          upload: async (path: string) => ({ data: { path }, error: null }),
          remove: async () => ({ data: [], error: null }),
        }),
      },
    });

    const originalRandomUuid = crypto.randomUUID;
    const originalCreateObjectUrl = URL.createObjectURL;
    const originalRevokeObjectUrl = URL.revokeObjectURL;
    Object.defineProperty(crypto, "randomUUID", { configurable: true, value: undefined });
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: () => "blob:signature",
    });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
    try {
      const { container, unmount } = render(
        <TeacherRegistrationForm
          profile={profile}
          teacher={null}
          onClose={vi.fn()}
          onCreated={vi.fn()}
        />,
      );

      fireEvent.change(screen.getByLabelText("Edad"), { target: { value: "35" } });
      fireEvent.change(screen.getByLabelText("Especialidad"), {
        target: { value: "Matemáticas" },
      });
      fireEvent.change(screen.getByLabelText("Tipo de sangre"), { target: { value: "O+" } });
      fireEvent.change(screen.getByLabelText("NSS"), { target: { value: "12345678901" } });
      fireEvent.change(screen.getByLabelText("CURP"), {
        target: { value: "LOPM900101MDFXXX01" },
      });
      fireEvent.change(screen.getByLabelText("Número telefónico"), {
        target: { value: "5512345678" },
      });
      fireEvent.change(screen.getByLabelText("Domicilio"), {
        target: { value: "Calle de prueba 123" },
      });
      fireEvent.change(screen.getByLabelText("Fotografía"), {
        target: {
          files: [new File(["foto"], "foto.png", { type: "image/png" })],
        },
      });
      fireEvent.change(screen.getByLabelText("Firma para credencial escolar"), {
        target: {
          files: [new File(["firma"], "firma.png", { type: "image/png" })],
        },
      });
      expect(screen.getByLabelText("Firma para credencial escolar")).toHaveProperty(
        "files.length",
        1,
      );
      fireEvent.submit(container.querySelector("form")!);

      expect(await screen.findByText("Expediente creado correctamente.")).toBeInTheDocument();
      expect(insert).toHaveBeenCalledOnce();
      unmount();
    } finally {
      Object.defineProperty(crypto, "randomUUID", {
        configurable: true,
        value: originalRandomUuid,
      });
      Object.defineProperty(URL, "createObjectURL", {
        configurable: true,
        value: originalCreateObjectUrl,
      });
      Object.defineProperty(URL, "revokeObjectURL", {
        configurable: true,
        value: originalRevokeObjectUrl,
      });
    }
  });

  it("explains how to resolve an RLS rejection while saving", async () => {
    const insertSingle = vi.fn(async () => ({
      data: null,
      error: new Error("new row violates row-level security policy"),
    }));
    const insert = vi.fn(() => ({ select: () => ({ single: insertSingle }) }));
    getSupabaseClientMock.mockReturnValue({
      auth: {
        getUser: async () => ({ data: { user: { id: "admin-1" } }, error: null }),
      },
      from: (table: string) =>
        table === "profiles"
          ? {
              select: () => ({
                eq: () => ({
                  single: async () => ({ data: { role: "admin" }, error: null }),
                }),
              }),
            }
          : { insert },
      storage: {
        from: () => ({
          upload: async (path: string) => ({ data: { path }, error: null }),
          remove: async () => ({ data: [], error: null }),
        }),
      },
    });

    const { container, unmount } = render(
      <TeacherRegistrationForm
        profile={profile}
        teacher={null}
        onClose={vi.fn()}
        onCreated={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("Edad"), { target: { value: "35" } });
    fireEvent.change(screen.getByLabelText("Especialidad"), {
      target: { value: "Matemáticas" },
    });
    fireEvent.change(screen.getByLabelText("Tipo de sangre"), { target: { value: "O+" } });
    fireEvent.change(screen.getByLabelText("NSS"), { target: { value: "12345678901" } });
    fireEvent.change(screen.getByLabelText("CURP"), {
      target: { value: "LOPM900101MDFXXX01" },
    });
    fireEvent.change(screen.getByLabelText("Número telefónico"), {
      target: { value: "5512345678" },
    });
    fireEvent.change(screen.getByLabelText("Domicilio"), {
      target: { value: "Calle de prueba 123" },
    });
    const originalCreateObjectUrl = URL.createObjectURL;
    const originalRevokeObjectUrl = URL.revokeObjectURL;
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: () => "blob:signature",
    });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
    fireEvent.change(screen.getByLabelText("Fotografía"), {
      target: {
        files: [new File(["foto"], "foto.png", { type: "image/png" })],
      },
    });
    fireEvent.change(screen.getByLabelText("Firma para credencial escolar"), {
      target: {
        files: [new File(["firma"], "firma.png", { type: "image/png" })],
      },
    });
    fireEvent.submit(container.querySelector("form")!);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Supabase bloqueó el guardado por RLS.",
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
