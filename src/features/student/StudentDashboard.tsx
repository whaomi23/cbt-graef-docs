import {
  BookOpen,
  CalendarDays,
  FileText,
  FolderOpen,
  GraduationCap,
  Home,
  IdCard,
  UserRound,
} from "lucide-react";
import type { AuthProfile } from "@/auth/auth";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import type { DashboardView } from "@/components/dashboard/types";
import { SeedStudentForm } from "./SeedStudentForm";

const views: DashboardView[] = [
  {
    id: "inicio",
    label: "Inicio",
    description: "Tu espacio académico para consultar materias y documentos.",
    icon: Home,
    group: "Principal",
    mode: "overview",
    metrics: [
      { label: "Materias", icon: BookOpen, tone: "mint" },
      { label: "Calificaciones", icon: GraduationCap, tone: "signal" },
      { label: "Documentos", icon: FileText, tone: "lime" },
      { label: "Pendientes", icon: CalendarDays, tone: "amber" },
    ],
    shortcuts: [
      {
        label: "Mis materias",
        description: "Materias y grupos",
        icon: BookOpen,
        tone: "mint",
        targetId: "materias",
      },
      {
        label: "Calificaciones",
        description: "Consulta tu avance",
        icon: GraduationCap,
        tone: "signal",
        targetId: "calificaciones",
      },
      {
        label: "Documentos",
        description: "Tus archivos académicos",
        icon: FolderOpen,
        tone: "lime",
        targetId: "documentos",
      },
      {
        label: "Mi perfil",
        description: "Información de tu cuenta",
        icon: UserRound,
        tone: "amber",
        targetId: "perfil",
      },
    ],
  },
  {
    id: "materias",
    label: "Mis materias",
    description: "Materias y grupos asignados para tu ciclo escolar.",
    icon: BookOpen,
    group: "Académico",
    mode: "table",
    columns: ["Materia", "Profesor", "Grupo", "Horario", "Materiales"],
  },
  {
    id: "calificaciones",
    label: "Calificaciones",
    description: "Consulta tu progreso por materia y periodo.",
    icon: GraduationCap,
    group: "Académico",
    mode: "table",
    columns: ["Materia", "Periodo", "Calificación", "Asistencia", "Estado"],
  },
  {
    id: "documentos",
    label: "Mis documentos",
    description: "Documentos y archivos de tu expediente académico.",
    icon: FolderOpen,
    group: "Académico",
    mode: "table",
    columns: ["Documento", "Categoría", "Fecha", "Estado"],
  },
  {
    id: "mi-credencial",
    label: "Mi credencial",
    description: "Registra y revisa tus datos para solicitar tu credencial escolar.",
    icon: IdCard,
    group: "Cuenta",
    mode: "settings",
  },
  {
    id: "perfil",
    label: "Mi perfil",
    description: "Consulta la información de tu cuenta escolar.",
    icon: UserRound,
    group: "Cuenta",
    mode: "settings",
  },
];

export function StudentDashboard({
  profile,
  onSignOut,
}: {
  profile: AuthProfile;
  onSignOut: () => void;
}) {
  return (
    <DashboardShell
      profile={profile}
      views={views}
      onSignOut={onSignOut}
      renderViewContent={(viewId) =>
        viewId === "mi-credencial" ? <SeedStudentForm profile={profile} /> : null
      }
    />
  );
}
