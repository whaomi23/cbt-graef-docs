import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StudentCredentialForm } from "@/features/admin/StudentCredentialForm";

const { getSupabaseClientMock } = vi.hoisted(() => ({
  getSupabaseClientMock: vi.fn(),
}));

vi.mock("@/auth/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/auth/auth")>();
  return { ...actual, getSupabaseClient: getSupabaseClientMock };
});

const profile = {
  id: "student-profile-1",
  email: "student@example.com",
  full_name: "Ana López",
  role: "alumno" as const,
};

const groups = [
  {
    id: "group-1",
    name: "3A",
    school_year: "2026-2027",
    career_name: "Técnico en Informática",
  },
];

describe("student credential form", () => {
  it("updates the two-sided preview with identity and assigned academic data", () => {
    render(
      <StudentCredentialForm
        profile={profile}
        credential={null}
        groups={groups}
        photoUrl={null}
        signatureUrl={null}
        onClose={vi.fn()}
        onCreated={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText("Matrícula"), { target: { value: "TI-2026-001" } });
    fireEvent.change(screen.getByLabelText("NSS"), { target: { value: "12345678901" } });
    fireEvent.change(screen.getByLabelText("CURP"), {
      target: { value: "lopm900101mdfxxx01" },
    });
    fireEvent.change(screen.getByLabelText("Tipo de sangre"), { target: { value: "O+" } });
    fireEvent.change(screen.getByLabelText("Domicilio"), {
      target: { value: "Calle Escuela 10" },
    });

    expect(screen.getByText("TI-2026-001")).toBeInTheDocument();
    expect(screen.getByText("12345678901")).toBeInTheDocument();
    expect(screen.getByText("LOPM900101MDFXXX01")).toBeInTheDocument();
    expect(screen.getAllByText("O+").length).toBeGreaterThan(1);
    expect(screen.getByText("2026-2027")).toBeInTheDocument();
    expect(screen.getAllByText("Técnico en Informática").length).toBeGreaterThan(1);
    expect(screen.getAllByText("3A").length).toBeGreaterThan(1);
    expect(screen.getByText("Calle Escuela 10")).toBeInTheDocument();
    expect(screen.getByText("Frente")).toBeInTheDocument();
    expect(screen.getByText("Reverso")).toBeInTheDocument();
  });

  it("uploads both credential images and upserts the student record", async () => {
    const upsert = vi.fn(async () => ({ error: null }));
    const uploads: string[] = [];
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
          : { upsert },
      storage: {
        from: () => ({
          upload: async (path: string) => {
            uploads.push(path);
            return { data: { path }, error: null };
          },
          remove: async () => ({ error: null }),
        }),
      },
    });

    const originalCreateObjectUrl = URL.createObjectURL;
    const originalRevokeObjectUrl = URL.revokeObjectURL;
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: () => "blob:credential",
    });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
    const onCreated = vi.fn();

    const { container, unmount } = render(
      <StudentCredentialForm
        profile={profile}
        credential={null}
        groups={groups}
        photoUrl={null}
        signatureUrl={null}
        onClose={vi.fn()}
        onCreated={onCreated}
      />,
    );

    fireEvent.change(screen.getByLabelText("Matrícula"), { target: { value: "TI-2026-001" } });
    fireEvent.change(screen.getByLabelText("NSS"), { target: { value: "12345678901" } });
    fireEvent.change(screen.getByLabelText("CURP"), {
      target: { value: "LOPM900101MDFXXX01" },
    });
    fireEvent.change(screen.getByLabelText("Tipo de sangre"), { target: { value: "O+" } });
    fireEvent.change(screen.getByLabelText("Domicilio"), {
      target: { value: "Calle Escuela 10" },
    });
    fireEvent.change(screen.getByLabelText("Fotografía"), {
      target: { files: [new File(["foto"], "foto.png", { type: "image/png" })] },
    });
    fireEvent.change(screen.getByLabelText("Firma"), {
      target: { files: [new File(["firma"], "firma.png", { type: "image/png" })] },
    });
    expect(screen.getByLabelText("Fotografía")).toHaveProperty("files.length", 1);
    expect(screen.getByLabelText("Firma")).toHaveProperty("files.length", 1);
    fireEvent.submit(container.querySelector("form")!);

    expect(await screen.findByRole("status")).toHaveTextContent("Credencial creada correctamente.");
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        profile_id: "student-profile-1",
        enrollment_number: "TI-2026-001",
        nss: "12345678901",
        curp: "LOPM900101MDFXXX01",
        address: "Calle Escuela 10",
        blood_type: "O+",
        photo_path: expect.stringContaining("photo_path.png"),
        signature_path: expect.stringContaining("signature_path.png"),
      }),
      { onConflict: "profile_id" },
    );
    expect(uploads).toHaveLength(2);
    expect(onCreated).toHaveBeenCalledOnce();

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
