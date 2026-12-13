import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SeedStudentReview } from "@/features/admin/SeedStudentReview";
import { SeedStudentForm } from "@/features/student/SeedStudentForm";

const { getSupabaseClientMock } = vi.hoisted(() => ({
  getSupabaseClientMock: vi.fn(),
}));

vi.mock("@/auth/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/auth/auth")>();
  return { ...actual, getSupabaseClient: getSupabaseClientMock };
});

const profile = {
  email: "student@example.com",
  fullName: "Ana López",
  role: "alumno" as const,
};

function setupSupabaseMock(insert: (payload: unknown) => void) {
  const careerQuery = {
    select: () => ({
      eq: () => ({
        order: async () => ({
          data: [{ id: "career-1", name: "Técnico en Informática" }],
          error: null,
        }),
      }),
    }),
  };
  const groupQuery = {
    select: () => ({
      order: async () => ({
        data: [
          {
            id: "group-1",
            name: "3A",
            school_year: "2026-2027",
            career_id: "career-1",
          },
        ],
        error: null,
      }),
    }),
  };
  const studentQuery = {
    select: () => ({
      eq: () => ({
        maybeSingle: async () => ({ data: null, error: null }),
      }),
    }),
    insert: (payload: unknown) => {
      insert(payload);
      return {
        select: () => ({
          single: async () => ({ data: { profile_id: "student-1" }, error: null }),
        }),
      };
    },
  };

  getSupabaseClientMock.mockReturnValue({
    auth: {
      getUser: async () => ({ data: { user: { id: "student-1" } }, error: null }),
    },
    rpc: async () => ({
      data: [
        {
          career_id: "career-1",
          career_name: "Técnico en Informática",
          group_id: "group-1",
          group_name: "3A",
          school_year: "2026-2027",
        },
      ],
      error: null,
    }),
    from: (table: string) => {
      if (table === "careers") return careerQuery;
      if (table === "school_groups") return groupQuery;
      return studentQuery;
    },
    storage: {
      from: (bucket: string) => ({
        upload: async (path: string) => ({ data: { path, bucket }, error: null }),
        createSignedUrl: async () => ({
          data: { signedUrl: "https://signed.example/file" },
          error: null,
        }),
        remove: async () => ({ error: null }),
      }),
    },
  });
}

describe("student credential request form", () => {
  it("shows registered career and group options and updates the live preview", async () => {
    setupSupabaseMock(vi.fn());
    render(<SeedStudentForm profile={profile} />);

    await screen.findByLabelText("Nombre completo");
    fireEvent.change(screen.getByLabelText("NSS"), { target: { value: "12345678901" } });
    fireEvent.change(screen.getByLabelText("CURP"), {
      target: { value: "lopm900101mdfxxx01" },
    });
    fireEvent.change(screen.getByLabelText("Tipo de sangre"), { target: { value: "O+" } });
    expect(screen.getByDisplayValue("student@example.com")).toHaveAttribute("readonly");
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));

    await screen.findByLabelText("Carrera técnica");
    fireEvent.change(screen.getByLabelText("Carrera técnica"), {
      target: { value: "career-1" },
    });
    fireEvent.change(screen.getByLabelText("Grupo"), { target: { value: "group-1" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));

    expect(screen.getByText("student@example.com")).toBeInTheDocument();
    expect(screen.getByText("12345678901")).toBeInTheDocument();
    expect(screen.getByText("LOPM900101MDFXXX01")).toBeInTheDocument();
    expect(screen.getByText("2026-2027")).toBeInTheDocument();
    expect(screen.getAllByText("Técnico en Informática").length).toBeGreaterThan(1);
    expect(screen.getByText("3A")).toBeInTheDocument();
    expect(screen.getByText("Grado y grupo")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Imprimir / Guardar PDF" }),
    ).not.toBeInTheDocument();
  });

  it("keeps the student in the personal-data phase until required fields are complete", async () => {
    setupSupabaseMock(vi.fn());
    render(<SeedStudentForm profile={profile} />);

    await screen.findByLabelText("Nombre completo");
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El NSS debe contener exactamente 11 dígitos.",
    );
    expect(screen.queryByLabelText("Carrera técnica")).not.toBeInTheDocument();
  });

  it("embeds official CURP and NSS lookups without a session identifier", async () => {
    setupSupabaseMock(vi.fn());
    render(<SeedStudentForm profile={profile} />);

    await screen.findByLabelText("Nombre completo");
    fireEvent.click(screen.getByRole("button", { name: "Consultar CURP" }));
    expect(screen.getByTitle("Portal oficial para consultar CURP")).toHaveAttribute(
      "src",
      "https://www.gob.mx/curp/",
    );

    fireEvent.click(screen.getByRole("button", { name: "Consultar NSS" }));
    expect(screen.getByTitle("Portal oficial para consultar NSS")).toHaveAttribute(
      "src",
      "https://serviciosdigitales.imss.gob.mx/gestionAsegurados-web-externo/asignacionNSS",
    );
    expect(screen.getByRole("link", { name: "Abrir aparte" })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
  });

  it("uploads both images and saves the student's submitted fields", async () => {
    const insert = vi.fn<(payload: unknown) => void>();
    setupSupabaseMock(insert);
    const originalCreateObjectUrl = URL.createObjectURL;
    const originalRevokeObjectUrl = URL.revokeObjectURL;
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: () => "blob:seed-student",
    });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });

    const { container, unmount } = render(<SeedStudentForm profile={profile} />);
    await screen.findByLabelText("Nombre completo");
    fireEvent.change(screen.getByLabelText("Nombre completo"), {
      target: { value: "Ana López" },
    });
    fireEvent.change(screen.getByLabelText("NSS"), { target: { value: "12345678901" } });
    fireEvent.change(screen.getByLabelText("CURP"), {
      target: { value: "LOPM900101MDFXXX01" },
    });
    fireEvent.change(screen.getByLabelText("Tipo de sangre"), { target: { value: "O+" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));

    await screen.findByLabelText("Carrera técnica");
    fireEvent.change(screen.getByLabelText("Carrera técnica"), {
      target: { value: "career-1" },
    });
    fireEvent.change(screen.getByLabelText("Grupo"), { target: { value: "group-1" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));

    fireEvent.change(screen.getByLabelText("Fotografía personal"), {
      target: { files: [new File(["foto"], "foto.png", { type: "image/png" })] },
    });
    fireEvent.change(screen.getByLabelText("Firma"), {
      target: { files: [new File(["firma"], "firma.png", { type: "image/png" })] },
    });
    fireEvent.submit(container.querySelector("form")!);

    expect(
      await screen.findByText("Tus datos se guardaron correctamente y están listos para revisión."),
    ).toBeInTheDocument();
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        profile_id: "student-1",
        full_name: "Ana López",
        email: "student@example.com",
        nss: "12345678901",
        curp: "LOPM900101MDFXXX01",
        blood_type: "O+",
        career_id: "career-1",
        group_id: "group-1",
        photo_path: expect.stringContaining("/photo.png"),
        signature_path: expect.stringContaining("/signature.png"),
      }),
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

  describe("admin student request review", () => {
    it("approves a submitted student request", async () => {
      const update = vi.fn();
      const row = {
        id: "request-1",
        profile_id: "student-1",
        full_name: "Ana López",
        email: "student@example.com",
        nss: "12345678901",
        curp: "LOPM900101MDFXXX01",
        blood_type: "O+",
        career_id: "career-1",
        group_id: "group-1",
        photo_path: "student-1/request/photo.png",
        signature_path: "student-1/request/signature.png",
        status: "pending",
        admin_note: null,
        created_at: "2026-01-02T00:00:00.000Z",
      };
      const seedStudentQuery = {
        select: () => ({
          order: async () => ({ data: [row], error: null }),
        }),
        update: (payload: unknown) => {
          update(payload);
          return {
            eq: () => ({
              select: () => ({
                single: async () => ({ data: { id: row.id }, error: null }),
              }),
            }),
          };
        },
      };
      getSupabaseClientMock.mockReturnValue({
        auth: {
          getUser: async () => ({ data: { user: { id: "admin-1" } }, error: null }),
        },
        from: (table: string) => {
          if (table === "profiles") {
            return {
              select: () => ({
                eq: () => ({
                  single: async () => ({ data: { role: "admin" }, error: null }),
                }),
              }),
            };
          }
          if (table === "careers") {
            return {
              select: () => ({
                in: async () => ({
                  data: [{ id: "career-1", name: "Técnico en Informática" }],
                  error: null,
                }),
              }),
            };
          }
          if (table === "school_groups") {
            return {
              select: () => ({
                in: async () => ({
                  data: [
                    {
                      id: "group-1",
                      name: "3A",
                      school_year: "2026-2027",
                      career_id: "career-1",
                    },
                  ],
                  error: null,
                }),
              }),
            };
          }
          return seedStudentQuery;
        },
        storage: {
          from: () => ({
            createSignedUrl: async (path: string) => ({
              data: { signedUrl: `https://signed.example/${path}` },
              error: null,
            }),
          }),
        },
      });

      render(<SeedStudentReview />);
      await screen.findByText("Ana López");
      fireEvent.click(screen.getByRole("button", { name: "Aprobar" }));

      expect(await screen.findByText("Solicitud de Ana López: aprobada.")).toBeInTheDocument();
      expect(update).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "approved",
          admin_note: null,
          reviewed_by: "admin-1",
        }),
      );
    });
  });
});
