import {
  BookOpen,
  CalendarDays,
  FileText,
  FolderOpen,
  GraduationCap,
  Home,
  Users,
} from "lucide-react";
import type { AuthProfile } from "@/auth/auth";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import type { DashboardView } from "@/components/dashboard/types";

const views: DashboardView[] = [
  {
    id: "inicio",
    label: "Inicio",
    description: "Tu espacio docente para grupos, materiales y seguimiento.",
    icon: Home,
    group: "Principal",
    mode: "overview",
    metrics: [
      { label: "Mis grupos", icon: Users, tone: "mint" },
      { label: "Alumnos", icon: GraduationCap, tone: "signal" },
      { label: "Materiales", icon: BookOpen, tone: "lime" },
      { label: "Pendientes", icon: CalendarDays, tone: "amber" },
    ],
    shortcuts: [
      {
        label: "Mis grupos",
        description: "Consulta tus grupos",
        icon: Users,
        tone: "mint",
        targetId: "grupos",
      },
      {
        label: "Materiales",
        description: "Recursos de clase",
        icon: BookOpen,
        tone: "lime",
        targetId: "materiales",
      },
      {
        label: "Calificaciones",
        description: "Seguimiento académico",
        icon: GraduationCap,
        tone: "signal",
        targetId: "calificaciones",
      },
      {
        label: "Documentos",
        description: "Archivos y expediente",
        icon: FolderOpen,
        tone: "amber",
        targetId: "documentos",
      },
    ],
  },
  {
    id: "grupos",
    label: "Mis grupos",
    description: "Grupos asignados para el ciclo escolar.",
    icon: Users,
    group: "Docencia",
    mode: "table",
    columns: ["Grupo", "Carrera", "Ciclo", "Alumnos", "Horario"],
  },
  {
    id: "alumnos",
    label: "Alumnos",
    description: "Alumnos de tus grupos y su información académica.",
    icon: GraduationCap,
    group: "Docencia",
    mode: "table",
    columns: ["Nombre", "Correo", "Grupo", "Asistencia", "Seguimiento"],
  },
  {
    id: "materiales",
    label: "Materiales",
    description: "Materiales y recursos compartidos con tus grupos.",
    icon: BookOpen,
    group: "Docencia",
    mode: "table",
    columns: ["Material", "Grupo", "Tipo", "Fecha", "Visibilidad"],
  },
  {
    id: "calificaciones",
    label: "Calificaciones",
    description: "Captura y consulta el avance académico de tus alumnos.",
    icon: FileText,
    group: "Docencia",
    mode: "table",
    columns: ["Alumno", "Grupo", "Asignatura", "Periodo", "Calificación"],
  },
  {
    id: "documentos",
    label: "Documentos",
    description: "Consulta tus documentos y el estado de tu expediente.",
    icon: FolderOpen,
    group: "Expediente",
    mode: "table",
    columns: ["Documento", "Categoría", "Fecha de entrega", "Estado"],
    emptyTitle: "Tu expediente aparecerá aquí",
    emptyDescription:
      "Los requisitos y archivos se mostrarán al conectar el almacenamiento privado.",
  },
];

export function TeacherDashboard({
  profile,
  onSignOut,
}: {
  profile: AuthProfile;
  onSignOut: () => void;
}) {
  return <DashboardShell profile={profile} views={views} onSignOut={onSignOut} />;
}
