import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  FileText,
  FolderOpen,
  GraduationCap,
  Home,
  IdCard,
  Presentation,
  Plus,
  RotateCw,
  Search,
  Settings,
  ShieldCheck,
  Users,
  UsersRound,
} from "lucide-react";
import { getSupabaseClient, type AuthProfile } from "@/auth/auth";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import type { DashboardView } from "@/components/dashboard/types";
import { CareerRegistrationForm } from "@/components/dashboard/CareerRegistrationForm";
import { GroupRegistrationForm } from "@/components/dashboard/GroupRegistrationForm";
import { AdminCredentialSection } from "./AdminCredentialSection";
import { SeedStudentReview } from "./SeedStudentReview";
import { StudentCredentialForm } from "./StudentCredentialForm";
import { TeacherRegistrationForm, STORAGE_BUCKET } from "./TeacherRegistrationForm";
import {
  countTeacherDocuments,
  createTeacherDirectoryEntries,
  isTeacherRecord,
  type TeacherRecord,
} from "./teacher-directory";
import {
  SCHOOL_CREDENTIALS_BUCKET,
  STUDENT_CREDENTIALS_TABLE,
  getStudentDisplayName,
  isGroupStudentRecord,
  isStudentCredentialRecord,
  type GroupStudentRecord,
  type StudentCredentialGroup,
  type StudentCredentialRecord,
} from "./student-credentials";
import { countRegisteredUsers, isRegisteredUser, type RegisteredUser } from "./user-directory";

const views: DashboardView[] = [
  {
    id: "inicio",
    label: "Inicio",
    description: "Resumen de la gestión académica y documental.",
    icon: Home,
    group: "Principal",
    mode: "overview",
    metrics: [
      { label: "Usuarios registrados", icon: Users, tone: "mint" },
      { label: "Profesores", icon: Presentation, tone: "signal" },
      { label: "Alumnos", icon: GraduationCap, tone: "lime" },
      { label: "Administradores", icon: ShieldCheck, tone: "amber" },
    ],
    shortcuts: [
      {
        label: "Usuarios",
        description: "Cuentas registradas en Supabase",
        icon: Users,
        tone: "mint",
        targetId: "usuarios",
      },
      {
        label: "Profesores",
        description: "Directorio y expedientes",
        icon: Presentation,
        tone: "mint",
        targetId: "profesores",
      },
      {
        label: "Alumnos",
        description: "Registros y grupos",
        icon: Users,
        tone: "signal",
        targetId: "alumnos",
      },
      {
        label: "Documentos",
        description: "Archivos y requisitos",
        icon: FolderOpen,
        tone: "lime",
        targetId: "documentos",
      },
      {
        label: "Reportes",
        description: "Resumen institucional",
        icon: BarChart3,
        tone: "amber",
        targetId: "reportes",
      },
    ],
  },
  {
    id: "usuarios",
    label: "Usuarios",
    description: "Cuentas registradas en la tabla profiles de Supabase.",
    icon: Users,
    group: "Comunidad",
    mode: "cards",
    metrics: [
      { label: "Total perfiles", icon: Users, tone: "mint" },
      { label: "Profesores", icon: Presentation, tone: "signal" },
      { label: "Alumnos", icon: GraduationCap, tone: "lime" },
      { label: "Administradores", icon: ShieldCheck, tone: "amber" },
    ],
    emptyTitle: "No hay usuarios registrados",
    emptyDescription: "Los perfiles existentes en Supabase aparecerán aquí.",
  },
  {
    id: "profesores",
    label: "Profesores",
    description: "Cuentas con rol profesor registradas en la tabla profiles de Supabase.",
    icon: Presentation,
    group: "Comunidad",
    mode: "cards",
    cardsSingleColumn: true,
    metrics: [
      { label: "Profesores en profiles", icon: Presentation, tone: "mint" },
      { label: "Usuarios registrados", icon: Users, tone: "signal" },
      { label: "Alumnos", icon: GraduationCap, tone: "lime" },
      { label: "Administradores", icon: ShieldCheck, tone: "amber" },
    ],
    emptyTitle: "No hay perfiles de profesor",
    emptyDescription: "Los profesores registrados en la tabla profiles aparecerán aquí.",
  },
  {
    id: "alumnos",
    label: "Alumnos",
    description: "Cuentas con rol alumno registradas en la tabla profiles de Supabase.",
    icon: Users,
    group: "Comunidad",
    mode: "cards",
    metrics: [
      { label: "Alumnos en profiles", icon: GraduationCap, tone: "mint" },
      { label: "Usuarios registrados", icon: Users, tone: "signal" },
      { label: "Profesores", icon: Presentation, tone: "lime" },
      { label: "Administradores", icon: ShieldCheck, tone: "amber" },
    ],
    emptyTitle: "No hay perfiles de alumno",
    emptyDescription: "Los alumnos registrados en la tabla profiles aparecerán aquí.",
  },
  {
    id: "solicitudes-alumno",
    label: "Solicitudes de credencial",
    description: "Revisa, aprueba o rechaza los datos enviados por los estudiantes.",
    icon: IdCard,
    group: "Comunidad",
    mode: "table",
  },
  {
    id: "documentos",
    label: "Documentos",
    description: "Organiza los documentos institucionales y los expedientes.",
    icon: FolderOpen,
    group: "Académico",
    mode: "table",
    columns: ["Documento", "Propietario", "Categoría", "Fecha", "Estado"],
    emptyTitle: "No hay documentos para revisar",
    emptyDescription:
      "Los archivos y requisitos aparecerán cuando se configure el almacenamiento privado.",
  },
  {
    id: "grupos",
    label: "Grupos",
    description: "Administra los grupos, sus profesores y alumnos.",
    icon: UsersRound,
    group: "Académico",
    mode: "cards",
  },
  {
    id: "carreras",
    label: "Carreras",
    description: "Consulta y organiza la oferta académica.",
    icon: GraduationCap,
    group: "Académico",
    mode: "cards",
  },
  {
    id: "materias",
    label: "Materias y horarios",
    description: "Consulta qué materia imparte cada profesor, con su grupo, carrera y horario.",
    icon: FileText,
    group: "Académico",
    mode: "cards",
    cardsSingleColumn: true,
  },
  {
    id: "reportes",
    label: "Reportes",
    description: "Revisa indicadores académicos y documentales.",
    icon: BarChart3,
    group: "Sistema",
    mode: "table",
    columns: ["Reporte", "Periodo", "Actualizado", "Responsable", "Acción"],
  },
  {
    id: "configuracion",
    label: "Configuración",
    description: "Preferencias generales de CBT Graef Docs.",
    icon: Settings,
    group: "Sistema",
    mode: "settings",
  },
  {
    id: "mi-credencial",
    label: "Mi credencial",
    description: "Crea e imprime tu credencial como administrador del plantel.",
    icon: IdCard,
    group: "Cuenta",
    mode: "settings",
    dataConnected: true,
  },
];

type CareerRecord = {
  id: string;
  name: string;
  code: string;
  is_active: boolean;
};

function isCareerRecord(value: unknown): value is CareerRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record["id"] === "string" &&
    typeof record["name"] === "string" &&
    typeof record["code"] === "string" &&
    typeof record["is_active"] === "boolean"
  );
}

function normalizeCareerKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase();
}

const CAREER_DURATIONS: Record<string, string> = {
  "tecnico en informatica": "6 semestres",
  contabilidad: "6 semestres",
  mecatronica: "6 semestres",
  "laboratorio quimico": "6 semestres",
};

type GroupRecord = {
  id: string;
  name: string;
  school_year: string;
  career_id: string | null;
  teacher_profile_id: string | null;
};

function isGroupRecord(value: unknown): value is GroupRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record["id"] === "string" &&
    typeof record["name"] === "string" &&
    typeof record["school_year"] === "string" &&
    (record["career_id"] === null || typeof record["career_id"] === "string") &&
    (record["teacher_profile_id"] === null || typeof record["teacher_profile_id"] === "string")
  );
}

type SubjectRecord = {
  id: string;
  name: string;
  career_id: string | null;
};

function isSubjectRecord(value: unknown): value is SubjectRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record["id"] === "string" &&
    typeof record["name"] === "string" &&
    (record["career_id"] === null || typeof record["career_id"] === "string")
  );
}

type ScheduleRecord = {
  id: string;
  group_id: string;
  subject_id: string;
  weekday: number;
  starts_at: string;
  ends_at: string;
};

function isScheduleRecord(value: unknown): value is ScheduleRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record["id"] === "string" &&
    typeof record["group_id"] === "string" &&
    typeof record["subject_id"] === "string" &&
    typeof record["weekday"] === "number" &&
    typeof record["starts_at"] === "string" &&
    typeof record["ends_at"] === "string"
  );
}

const WEEKDAY_LABELS: Record<number, string> = {
  1: "Lunes",
  2: "Martes",
  3: "Miércoles",
  4: "Jueves",
  5: "Viernes",
};

function formatTime(value: string) {
  return value.slice(0, 5);
}

export function AdminDashboard({
  profile,
  onSignOut,
}: {
  profile: AuthProfile;
  onSignOut: () => void;
}) {
  const [teachers, setTeachers] = useState<TeacherRecord[]>([]);
  const [teacherPhotos, setTeacherPhotos] = useState<Record<string, string>>({});
  const [teacherSignatures, setTeacherSignatures] = useState<Record<string, string>>({});
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUser[]>([]);
  const [teachersLoading, setTeachersLoading] = useState(true);
  const [teachersError, setTeachersError] = useState("");
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState<RegisteredUser | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<RegisteredUser | null>(null);
  const [teacherSearch, setTeacherSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [groupFormOpen, setGroupFormOpen] = useState(false);
  const [careers, setCareers] = useState<CareerRecord[]>([]);
  const [careerGroupCounts, setCareerGroupCounts] = useState<Record<string, number>>({});
  const [careersLoading, setCareersLoading] = useState(true);
  const [careersError, setCareersError] = useState("");
  const [careerFormOpen, setCareerFormOpen] = useState(false);
  const [groups, setGroups] = useState<GroupRecord[]>([]);
  const [groupStudentMembers, setGroupStudentMembers] = useState<GroupStudentRecord[]>([]);
  const [groupStudentCounts, setGroupStudentCounts] = useState<Record<string, number>>({});
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [groupsError, setGroupsError] = useState("");
  const [studentCredentials, setStudentCredentials] = useState<StudentCredentialRecord[]>([]);
  const [studentCredentialPhotos, setStudentCredentialPhotos] = useState<Record<string, string>>(
    {},
  );
  const [studentCredentialSignatures, setStudentCredentialSignatures] = useState<
    Record<string, string>
  >({});
  const [studentCredentialsLoading, setStudentCredentialsLoading] = useState(true);
  const [studentCredentialsError, setStudentCredentialsError] = useState("");
  const [studentCredentialImagesError, setStudentCredentialImagesError] = useState("");
  const [seedStudentConnected, setSeedStudentConnected] = useState(false);
  const [schedules, setSchedules] = useState<ScheduleRecord[]>([]);
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [schedulesLoading, setSchedulesLoading] = useState(true);
  const [schedulesError, setSchedulesError] = useState("");

  const loadTeachers = useCallback(async () => {
    setTeachersLoading(true);
    setTeachersError("");

    try {
      const { data, error } = await getSupabaseClient()
        .from("teachers")
        .select(
          "id, full_name, age, specialty, nss, curp, address, phone, blood_type, signature_path, email, photo_path, birth_certificate_path, proof_of_address_path, ine_path, rfc_path, visa_path, is_active",
        )
        .order("created_at", { ascending: false });

      if (error) throw error;
      const teacherRecords: unknown = data;
      if (!Array.isArray(teacherRecords) || !teacherRecords.every(isTeacherRecord)) {
        throw new Error("La tabla teachers devolvió datos con un formato inesperado.");
      }
      setTeachers(teacherRecords);

      try {
        const storage = getSupabaseClient().storage;
        const photoEntries = await Promise.all(
          teacherRecords
            .filter((teacher) => teacher.photo_path)
            .map(async (teacher) => {
              const { data: signed, error: signedError } = await storage
                .from(STORAGE_BUCKET)
                .createSignedUrl(teacher.photo_path as string, 60 * 60);
              if (signedError || !signed?.signedUrl) return null;
              return [teacher.id, signed.signedUrl] as const;
            }),
        );
        const signatureEntries = await Promise.all(
          teacherRecords
            .filter((teacher) => teacher.signature_path)
            .map(async (teacher) => {
              const { data: signed, error: signedError } = await storage
                .from(SCHOOL_CREDENTIALS_BUCKET)
                .createSignedUrl(teacher.signature_path as string, 60 * 60);
              if (signedError || !signed?.signedUrl) return null;
              return [teacher.id, signed.signedUrl] as const;
            }),
        );
        setTeacherPhotos(Object.fromEntries(photoEntries.filter((entry) => entry !== null)));
        setTeacherSignatures(
          Object.fromEntries(signatureEntries.filter((entry) => entry !== null)),
        );
      } catch (photoError) {
        console.error("No se pudieron generar las fotografías de los profesores.", photoError);
        setTeacherPhotos({});
        setTeacherSignatures({});
      }
    } catch (error) {
      console.error("No se pudieron cargar los maestros.", error);
      setTeachersError(
        error instanceof Error
          ? error.message
          : "Error desconocido al consultar los datos de profesores.",
      );
    } finally {
      setTeachersLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError("");

    try {
      const { data, error } = await getSupabaseClient()
        .from("profiles")
        .select("id, email, full_name, role")
        .order("full_name", { ascending: true });

      if (error) throw error;
      const records: unknown = data;
      if (!Array.isArray(records) || !records.every(isRegisteredUser)) {
        throw new Error("La tabla profiles devolvió registros con un formato inesperado.");
      }
      setRegisteredUsers(records);
    } catch (error) {
      console.error("No se pudieron cargar los usuarios registrados.", error);
      setUsersError(
        error instanceof Error
          ? error.message
          : "Error desconocido al consultar la tabla profiles.",
      );
    } finally {
      setUsersLoading(false);
    }
  }, []);

  const loadCareers = useCallback(async () => {
    setCareersLoading(true);
    setCareersError("");

    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from("careers")
        .select("id, name, code, is_active")
        .order("name");

      if (error) throw error;
      const records: unknown = data;
      if (!Array.isArray(records) || !records.every(isCareerRecord)) {
        throw new Error("La tabla careers devolvió datos con un formato inesperado.");
      }
      setCareers(records);

      const { data: groupRows, error: groupsError } = await supabase
        .from("school_groups")
        .select("career_id");
      if (groupsError) throw groupsError;
      const counts: Record<string, number> = {};
      const groupList: unknown = groupRows;
      if (Array.isArray(groupList)) {
        for (const row of groupList as Array<{ career_id: string | null }>) {
          if (row.career_id) counts[row.career_id] = (counts[row.career_id] ?? 0) + 1;
        }
      }
      setCareerGroupCounts(counts);
    } catch (error) {
      console.error("No se pudieron cargar las carreras.", error);
      setCareersError(
        error instanceof Error ? error.message : "Error desconocido al consultar la tabla careers.",
      );
      setCareers([]);
      setCareerGroupCounts({});
    } finally {
      setCareersLoading(false);
    }
  }, []);

  const loadGroups = useCallback(async () => {
    setGroupsLoading(true);
    setGroupsError("");

    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from("school_groups")
        .select("id, name, school_year, career_id, teacher_profile_id")
        .order("name");

      if (error) throw error;
      const records: unknown = data;
      if (!Array.isArray(records) || !records.every(isGroupRecord)) {
        throw new Error("La tabla school_groups devolvió datos con un formato inesperado.");
      }
      setGroups(records);

      const { data: memberRows, error: membersError } = await supabase
        .from("group_students")
        .select("group_id, student_profile_id");
      if (membersError) throw membersError;
      const counts: Record<string, number> = {};
      const memberList: unknown = memberRows;
      if (!Array.isArray(memberList) || !memberList.every(isGroupStudentRecord)) {
        throw new Error("La tabla group_students devolvió datos con un formato inesperado.");
      }
      for (const row of memberList) {
        counts[row.group_id] = (counts[row.group_id] ?? 0) + 1;
      }
      setGroupStudentMembers(memberList);
      setGroupStudentCounts(counts);
    } catch (error) {
      console.error("No se pudieron cargar los grupos.", error);
      setGroupsError(
        error instanceof Error
          ? error.message
          : "Error desconocido al consultar la tabla school_groups.",
      );
      setGroups([]);
      setGroupStudentMembers([]);
      setGroupStudentCounts({});
    } finally {
      setGroupsLoading(false);
    }
  }, []);

  const loadStudentCredentials = useCallback(async () => {
    setStudentCredentialsLoading(true);
    setStudentCredentialsError("");
    setStudentCredentialImagesError("");

    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from(STUDENT_CREDENTIALS_TABLE)
        .select(
          "profile_id, enrollment_number, nss, curp, address, blood_type, photo_path, signature_path",
        )
        .order("enrollment_number");

      if (error) throw error;
      const records: unknown = data;
      if (!Array.isArray(records) || !records.every(isStudentCredentialRecord)) {
        throw new Error("La tabla student_credentials devolvió datos con un formato inesperado.");
      }
      setStudentCredentials(records);

      try {
        const storage = supabase.storage.from(SCHOOL_CREDENTIALS_BUCKET);
        const signedEntries = await Promise.all(
          records.map(async (record) => {
            const [photoResult, signatureResult] = await Promise.all([
              record.photo_path
                ? storage.createSignedUrl(record.photo_path, 60 * 60)
                : Promise.resolve({ data: null, error: null }),
              record.signature_path
                ? storage.createSignedUrl(record.signature_path, 60 * 60)
                : Promise.resolve({ data: null, error: null }),
            ]);
            if (photoResult.error) throw photoResult.error;
            if (signatureResult.error) throw signatureResult.error;
            return {
              profileId: record.profile_id,
              photo: photoResult.data?.signedUrl ?? null,
              signature: signatureResult.data?.signedUrl ?? null,
            };
          }),
        );
        setStudentCredentialPhotos(
          Object.fromEntries(
            signedEntries.flatMap((entry) => (entry.photo ? [[entry.profileId, entry.photo]] : [])),
          ),
        );
        setStudentCredentialSignatures(
          Object.fromEntries(
            signedEntries.flatMap((entry) =>
              entry.signature ? [[entry.profileId, entry.signature]] : [],
            ),
          ),
        );
      } catch (signingError) {
        console.error(
          "No se pudieron generar las imágenes de las credenciales de alumnos.",
          signingError,
        );
        setStudentCredentialPhotos({});
        setStudentCredentialSignatures({});
        setStudentCredentialImagesError(
          signingError instanceof Error
            ? `Credenciales cargadas, pero no se pudieron mostrar sus imágenes: ${signingError.message}`
            : "Credenciales cargadas, pero no se pudieron mostrar sus imágenes.",
        );
      }
    } catch (error) {
      console.error("No se pudieron cargar las credenciales de alumnos.", error);
      setStudentCredentials([]);
      setStudentCredentialPhotos({});
      setStudentCredentialSignatures({});
      setStudentCredentialsError(
        error instanceof Error
          ? error.message
          : "Error desconocido al consultar student_credentials.",
      );
    } finally {
      setStudentCredentialsLoading(false);
    }
  }, []);

  const loadSchedules = useCallback(async () => {
    setSchedulesLoading(true);
    setSchedulesError("");

    try {
      const supabase = getSupabaseClient();
      const { data: scheduleRows, error: scheduleError } = await supabase
        .from("group_schedules")
        .select("id, group_id, subject_id, weekday, starts_at, ends_at");

      if (scheduleError) throw scheduleError;
      const scheduleList: unknown = scheduleRows;
      if (!Array.isArray(scheduleList) || !scheduleList.every(isScheduleRecord)) {
        throw new Error("La tabla group_schedules devolvió datos con un formato inesperado.");
      }
      setSchedules(scheduleList);

      const { data: subjectRows, error: subjectError } = await supabase
        .from("subjects")
        .select("id, name, career_id");
      if (subjectError) throw subjectError;
      const subjectList: unknown = subjectRows;
      if (!Array.isArray(subjectList) || !subjectList.every(isSubjectRecord)) {
        throw new Error("La tabla subjects devolvió datos con un formato inesperado.");
      }
      setSubjects(subjectList);
    } catch (error) {
      console.error("No se pudieron cargar las materias y horarios.", error);
      setSchedulesError(
        error instanceof Error
          ? error.message
          : "Error desconocido al consultar las materias y horarios.",
      );
      setSchedules([]);
      setSubjects([]);
    } finally {
      setSchedulesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTeachers();
    void loadUsers();
    void loadCareers();
    void loadGroups();
    void loadStudentCredentials();
    void loadSchedules();
  }, [loadTeachers, loadUsers, loadCareers, loadGroups, loadStudentCredentials, loadSchedules]);

  const dashboardViews = useMemo(() => {
    const userCounts = countRegisteredUsers(registeredUsers);
    const credentialsByProfile = new Map(
      studentCredentials.map((credential) => [credential.profile_id, credential]),
    );
    const groupsById = new Map(groups.map((group) => [group.id, group]));
    const careersById = new Map(careers.map((career) => [career.id, career]));
    const studentGroups = new Map<string, StudentCredentialGroup[]>();
    for (const membership of groupStudentMembers) {
      const group = groupsById.get(membership.group_id);
      if (!group) continue;
      const career = group.career_id ? careersById.get(group.career_id) : undefined;
      const assignedGroups = studentGroups.get(membership.student_profile_id) ?? [];
      assignedGroups.push({
        id: group.id,
        name: group.name,
        school_year: group.school_year,
        career_name: career?.name ?? "Carrera sin asignar",
      });
      studentGroups.set(membership.student_profile_id, assignedGroups);
    }
    const countMetric = (
      label: string,
      count: number,
      icon: DashboardView["icon"],
      tone: "mint" | "signal" | "lime" | "amber",
    ) => ({
      label,
      icon,
      tone,
      value: usersError ? "—" : usersLoading ? "…" : String(count),
      detail: usersError ? "Consulta no disponible" : "En tabla profiles",
    });
    const teacherProfiles = registeredUsers.filter((user) => user.role === "profesor");
    const studentProfiles = registeredUsers.filter((user) => user.role === "alumno");
    const userRoleLabels = {
      admin: { label: "Administrador", tone: "amber" as const },
      profesor: { label: "Profesor", tone: "signal" as const },
      alumno: { label: "Alumno", tone: "lime" as const },
    };
    const normalizedUserSearch = userSearch.trim().toLocaleLowerCase();
    const userCards = registeredUsers
      .filter((user) =>
        `${user.full_name ?? ""} ${user.email} ${userRoleLabels[user.role].label} ${user.id}`
          .toLocaleLowerCase()
          .includes(normalizedUserSearch),
      )
      .map((user) => ({
        id: user.id,
        title: user.full_name || user.email.split("@")[0] || "Usuario",
        subtitle: user.email,
        status: userRoleLabels[user.role],
        details: [
          { label: "Correo", value: user.email },
          { label: "ID de perfil", value: user.id },
        ],
      }));
    const teacherEntries = createTeacherDirectoryEntries(teachers, teacherProfiles);
    const normalizedTeacherSearch = teacherSearch.trim().toLocaleLowerCase();
    const teacherCards = teacherEntries
      .map(({ profile: user, record }) => {
        const documentCount = countTeacherDocuments(record);
        const displayName = user.full_name || user.email.split("@")[0] || "Usuario";
        const fields = [
          {
            label: "Rol académico",
            value: "Profesor",
            icon: "graduation-cap" as const,
            fullSpan: true,
            pending: false,
          },
          {
            label: "Correo institucional",
            value: user.email,
            icon: "mail" as const,
            pending: false,
          },
          {
            label: "Especialidad",
            value: record?.specialty ?? "Por registrar",
            icon: "book" as const,
            pending: !record,
          },
          {
            label: "Edad",
            value: record ? `${record.age} años` : "Por registrar",
            icon: "user" as const,
            pending: !record,
          },
          {
            label: "NSS",
            value: record?.nss ?? "Por registrar",
            icon: "shield" as const,
            pending: !record,
          },
          {
            label: "Tipo de sangre",
            value: record?.blood_type ?? "Por registrar",
            icon: "shield" as const,
            pending: !record || !record.blood_type,
          },
          {
            label: "Teléfono",
            value: record?.phone ?? "Por registrar",
            icon: "phone" as const,
            pending: !record,
          },
          {
            label: "Domicilio",
            value: record?.address ?? "Por registrar",
            icon: "map-pin" as const,
            pending: !record,
          },
          {
            label: "CURP",
            value: record?.curp ?? "Por registrar",
            icon: "id-card" as const,
            pending: !record,
          },
          {
            label: "Expediente digital",
            value: record ? `${documentCount} de 6 documentos` : "Pendiente",
            icon: "folder-check" as const,
            pending: !record || documentCount < 6,
          },
          {
            label: "Firma de credencial",
            value: record?.signature_path ? "Firma registrada" : "Por registrar",
            icon: "id-card" as const,
            pending: !record || !record.signature_path,
          },
        ];
        const pendingCount = fields.filter((field) => field.pending).length;
        const requiredFieldCount = fields.filter((field) => field.pending !== false).length;
        const initials = displayName
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part.charAt(0).toUpperCase())
          .join("");
        const status = teachersLoading
          ? { label: "Consultando expediente", tone: "amber" as const }
          : teachersError
            ? { label: "No se pudo verificar", tone: "signal" as const }
            : pendingCount === 0
              ? { label: "Expediente completo", tone: "mint" as const }
              : pendingCount === requiredFieldCount
                ? { label: "Faltan todos los datos", tone: "signal" as const }
                : { label: "Datos pendientes", tone: "amber" as const };

        return {
          id: user.id,
          title: displayName,
          subtitle: record?.specialty
            ? `Docente académico · ${record.specialty}`
            : "Docente académico · CBT Graef Docs",
          status,
          avatar: { url: record ? (teacherPhotos[record.id] ?? null) : null, initials },
          details: fields.map(({ label, value, icon, fullSpan }) => ({
            label,
            value,
            icon,
            ...(fullSpan ? { fullSpan } : {}),
          })),
          collapsible: true,
          actionLabel: record ? "Editar expediente" : "Completar expediente",
          actionDisabled: teachersLoading,
          ...(teachersLoading || teachersError ? {} : { pendingCount }),
        };
      })
      .filter((card) =>
        `${card.title} ${card.subtitle} ${card.details.find((field) => field.label === "Correo institucional")?.value ?? ""}`
          .toLocaleLowerCase()
          .includes(normalizedTeacherSearch),
      );
    const normalizedStudentSearch = studentSearch.trim().toLocaleLowerCase();
    const studentCards = studentProfiles
      .map((user) => {
        const credential = credentialsByProfile.get(user.id);
        const assignedGroups = studentGroups.get(user.id) ?? [];
        const complete = Boolean(
          credential?.enrollment_number &&
          credential.nss &&
          credential.curp &&
          credential.address &&
          credential.blood_type &&
          credential.photo_path &&
          credential.signature_path &&
          assignedGroups.length > 0,
        );
        const pendingCount = credential
          ? [
              credential.enrollment_number,
              credential.nss,
              credential.curp,
              credential.address,
              credential.blood_type,
              credential.photo_path,
              credential.signature_path,
            ].filter((value) => !value).length + (assignedGroups.length ? 0 : 1)
          : 8;
        const groupLabel = assignedGroups.length
          ? assignedGroups.map((group) => `${group.career_name} · ${group.name}`).join(", ")
          : "Sin grupo asignado";

        return {
          id: user.id,
          title: getStudentDisplayName(user),
          subtitle: user.email,
          status: studentCredentialsLoading
            ? { label: "Consultando credencial", tone: "amber" as const }
            : studentCredentialsError
              ? { label: "No se pudo verificar", tone: "signal" as const }
              : complete
                ? { label: "Credencial lista", tone: "mint" as const }
                : { label: "Credencial pendiente", tone: "amber" as const },
          details: [
            { label: "Correo institucional", value: user.email, icon: "mail" as const },
            {
              label: "Matrícula",
              value: credential?.enrollment_number ?? "Por registrar",
              icon: "id-card" as const,
            },
            {
              label: "Carrera y grupo",
              value: groupLabel,
              icon: "graduation-cap" as const,
              fullSpan: true,
            },
          ],
          collapsible: true,
          actionLabel: credential ? "Editar credencial" : "Crear credencial",
          actionDisabled:
            studentCredentialsLoading ||
            groupsLoading ||
            careersLoading ||
            Boolean(studentCredentialsError),
          ...(studentCredentialsLoading || studentCredentialsError || complete
            ? {}
            : { pendingCount }),
        };
      })
      .filter((card) =>
        `${card.title} ${card.subtitle}`.toLocaleLowerCase().includes(normalizedStudentSearch),
      );
    const teacherRecordMetric = {
      label: "Expedientes capturados",
      icon: Presentation,
      tone: "amber" as const,
      value: teachersError ? "—" : teachersLoading ? "…" : String(teachers.length),
      detail: teachersError ? "Consulta no disponible" : "En tabla teachers",
    };

    return views.map((view) => {
      if (view.id === "solicitudes-alumno") {
        return { ...view, dataConnected: seedStudentConnected };
      }
      if (view.id === "inicio") {
        let completeTeachers = 0;
        let pendingTeachers = 0;
        let missingTeachers = 0;
        for (const entry of teacherEntries) {
          if (!entry.record) {
            missingTeachers += 1;
          } else if (countTeacherDocuments(entry.record) === 6) {
            completeTeachers += 1;
          } else {
            pendingTeachers += 1;
          }
        }
        const careerBarSegments = careers
          .slice()
          .sort((a, b) => (careerGroupCounts[b.id] ?? 0) - (careerGroupCounts[a.id] ?? 0))
          .slice(0, 6)
          .map((career, index) => {
            const tones = ["lime", "signal", "mint", "amber"] as const;
            return {
              id: career.id,
              label: career.code || career.name,
              value: careerGroupCounts[career.id] ?? 0,
              tone: tones[index % tones.length]!,
            };
          });

        return {
          ...view,
          metrics: [
            countMetric("Usuarios registrados", userCounts.total, Users, "mint"),
            countMetric("Profesores", userCounts.profesor, Presentation, "signal"),
            countMetric("Alumnos", userCounts.alumno, GraduationCap, "lime"),
            countMetric("Administradores", userCounts.admin, ShieldCheck, "amber"),
          ],
          charts: [
            {
              id: "usuarios-pastel",
              title: "Usuarios registrados",
              subtitle: "Distribución por rol en Supabase",
              type: "pie" as const,
              totalLabel: "Usuarios",
              isLoading: usersLoading,
              error: usersError,
              emptyText: "Aún no hay usuarios registrados.",
              segments: [
                {
                  id: "alumnos",
                  label: "Alumnos",
                  value: userCounts.alumno,
                  tone: "lime" as const,
                },
                {
                  id: "profesores",
                  label: "Profesores",
                  value: userCounts.profesor,
                  tone: "signal" as const,
                },
                {
                  id: "admins",
                  label: "Administradores",
                  value: userCounts.admin,
                  tone: "amber" as const,
                },
              ],
            },
            {
              id: "expedientes-docentes",
              title: "Expedientes docentes",
              subtitle: "Avance de documentación en teachers",
              type: "donut" as const,
              totalLabel: "Profesores",
              isLoading: usersLoading || teachersLoading,
              error: usersError,
              emptyText: "No hay profesores registrados.",
              segments: [
                {
                  id: "completos",
                  label: "Completos",
                  value: completeTeachers,
                  tone: "mint" as const,
                },
                {
                  id: "pendientes",
                  label: "En progreso",
                  value: pendingTeachers,
                  tone: "amber" as const,
                },
                {
                  id: "sin-expediente",
                  label: "Sin expediente",
                  value: missingTeachers,
                  tone: "signal" as const,
                },
              ],
            },
            {
              id: "estructura-academica",
              title: "Resumen institucional",
              subtitle: "Registros activos por módulo",
              type: "bar" as const,
              totalLabel: "Registros",
              isLoading: usersLoading || careersLoading || groupsLoading || schedulesLoading,
              segments: [
                {
                  id: "usuarios",
                  label: "Usuarios",
                  value: userCounts.total,
                  tone: "lime" as const,
                },
                { id: "carreras", label: "Carreras", value: careers.length, tone: "mint" as const },
                { id: "grupos", label: "Grupos", value: groups.length, tone: "signal" as const },
                {
                  id: "materias",
                  label: "Materias",
                  value: subjects.length,
                  tone: "amber" as const,
                },
                {
                  id: "horarios",
                  label: "Horarios",
                  value: schedules.length,
                  tone: "mint" as const,
                },
              ],
            },
            {
              id: "grupos-por-carrera",
              title: "Grupos por carrera",
              subtitle: "Distribución de grupos registrados",
              type: "bar" as const,
              totalLabel: "Grupos",
              isLoading: careersLoading || groupsLoading,
              error: careersError || groupsError,
              emptyText: "Registra carreras y grupos para ver esta gráfica.",
              segments: careerBarSegments,
            },
          ],
        };
      }
      if (view.id === "usuarios") {
        return {
          ...view,
          metrics: [
            countMetric("Total perfiles", userCounts.total, Users, "mint"),
            countMetric("Profesores", userCounts.profesor, Presentation, "signal"),
            countMetric("Alumnos", userCounts.alumno, GraduationCap, "lime"),
            countMetric("Administradores", userCounts.admin, ShieldCheck, "amber"),
          ],
          dataConnected: true,
          isLoading: usersLoading,
          dataError: usersError,
          cards: userCards,
          emptyTitle: userSearch.trim()
            ? "No se encontraron usuarios"
            : "No hay usuarios registrados",
          emptyDescription: userSearch.trim()
            ? "Prueba con otro nombre, correo o rol."
            : "No hay perfiles en la tabla profiles de Supabase.",
        };
      }
      if (view.id === "profesores") {
        return {
          ...view,
          metrics: [
            countMetric("Profesores registrados", userCounts.profesor, Presentation, "mint"),
            teacherRecordMetric,
            countMetric("Usuarios totales", userCounts.total, Users, "signal"),
            countMetric("Alumnos", userCounts.alumno, GraduationCap, "lime"),
          ],
          dataConnected: true,
          isLoading: usersLoading,
          dataError: usersError,
          cards: teacherCards,
          ...(teachersError
            ? {
                dataNotice:
                  "No se pudieron consultar los expedientes existentes. Puedes abrir el formulario para completar uno; guardarlo requiere permisos de escritura en teachers y en el bucket de documentos.",
              }
            : {}),
          emptyTitle: teacherSearch.trim()
            ? "No se encontraron coincidencias"
            : "No hay perfiles de profesor",
          emptyDescription: teacherSearch.trim()
            ? "Prueba con otro nombre o correo."
            : "Los perfiles con rol profesor en Supabase aparecerán aquí, aunque no tengan un expediente en teachers.",
        };
      }
      if (view.id === "alumnos") {
        const completeStudentCount = studentProfiles.filter((student) => {
          const credential = credentialsByProfile.get(student.id);
          return Boolean(
            credential?.enrollment_number &&
            credential.nss &&
            credential.curp &&
            credential.address &&
            credential.blood_type &&
            credential.photo_path &&
            credential.signature_path &&
            (studentGroups.get(student.id)?.length ?? 0) > 0,
          );
        }).length;
        const pendingStudentCount = Math.max(0, studentProfiles.length - completeStudentCount);
        return {
          ...view,
          metrics: [
            countMetric("Alumnos registrados", userCounts.alumno, GraduationCap, "mint"),
            {
              label: "Credenciales listas",
              icon: IdCard,
              tone: "signal" as const,
              value: studentCredentialsError
                ? "—"
                : studentCredentialsLoading
                  ? "…"
                  : String(completeStudentCount),
              detail: studentCredentialsError ? "Consulta no disponible" : "Foto y firma incluidas",
            },
            {
              label: "Credenciales pendientes",
              icon: IdCard,
              tone: "amber" as const,
              value: studentCredentialsError
                ? "—"
                : studentCredentialsLoading
                  ? "…"
                  : String(pendingStudentCount),
              detail: "Por completar o actualizar",
            },
            {
              label: "Asignaciones a grupos",
              icon: UsersRound,
              tone: "lime" as const,
              value: groupsError ? "—" : groupsLoading ? "…" : String(groupStudentMembers.length),
              detail: groupsError ? "Consulta no disponible" : "En tabla group_students",
            },
          ],
          dataConnected: true,
          isLoading: usersLoading || studentCredentialsLoading,
          dataError: usersError || studentCredentialsError || studentCredentialImagesError,
          ...(studentCredentialsError
            ? {
                dataNotice: `No se pudieron cargar las credenciales de alumnos: ${studentCredentialsError}`,
              }
            : studentCredentialImagesError
              ? { dataNotice: studentCredentialImagesError }
              : groupsError
                ? { dataNotice: `No se pudieron consultar los grupos asignados: ${groupsError}` }
                : careersError
                  ? { dataNotice: `No se pudieron consultar las carreras: ${careersError}` }
                  : {}),
          cards: studentCards,
          emptyTitle: studentSearch.trim()
            ? "No se encontraron coincidencias"
            : "No hay perfiles de alumno",
          emptyDescription: studentSearch.trim()
            ? "Prueba con otro nombre o correo."
            : "Los perfiles con rol alumno aparecerán aquí. Abre una ficha para crear e imprimir su credencial.",
        };
      }
      if (view.id === "carreras") {
        const careerCards = careers
          .slice()
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((career) => {
            const duration = CAREER_DURATIONS[normalizeCareerKey(career.name)] ?? "6 semestres";
            const groupCount = careerGroupCounts[career.id] ?? 0;
            const initials = career.name
              .split(/\s+/)
              .filter((part) => part.length > 0)
              .slice(0, 2)
              .map((part) => part.charAt(0))
              .join("")
              .toLocaleUpperCase();
            return {
              id: career.id,
              title: career.name,
              subtitle: `Clave ${career.code}`,
              status: {
                label: career.is_active ? "Activa" : "Inactiva",
                tone: career.is_active ? ("mint" as const) : ("amber" as const),
              },
              avatar: { url: null, initials },
              details: [
                { label: "Clave", value: career.code, icon: "book" as const },
                { label: "Duración", value: duration, icon: "calendar" as const },
                { label: "Grupos asignados", value: String(groupCount), icon: "users" as const },
                {
                  label: "Estado",
                  value: career.is_active ? "Oferta vigente" : "Oferta suspendida",
                  icon: "calendar" as const,
                },
              ],
              collapsible: true,
            };
          });
        return {
          ...view,
          metrics: [
            {
              label: "Carreras registradas",
              icon: GraduationCap,
              tone: "mint" as const,
              value: careersError ? "—" : careersLoading ? "…" : String(careers.length),
              detail: careersError ? "Consulta no disponible" : "En tabla careers",
            },
            {
              label: "Carreras activas",
              icon: GraduationCap,
              tone: "lime" as const,
              value: careersError
                ? "—"
                : careersLoading
                  ? "…"
                  : String(careers.filter((career) => career.is_active).length),
              detail: "Oferta vigente",
            },
            {
              label: "Grupos asignados",
              icon: UsersRound,
              tone: "signal" as const,
              value: careersError
                ? "—"
                : careersLoading
                  ? "…"
                  : String(
                      Object.values(careerGroupCounts).reduce((total, count) => total + count, 0),
                    ),
              detail: "En tabla school_groups",
            },
            {
              label: "Total de usuarios",
              icon: Users,
              tone: "amber" as const,
              value: usersError ? "—" : usersLoading ? "…" : String(userCounts.total),
              detail: "En tabla profiles",
            },
          ],
          dataConnected: true,
          isLoading: careersLoading,
          dataError: careersError,
          cards: careerCards,
          emptyTitle: "No hay carreras registradas",
          emptyDescription:
            "Registra la primera carrera con el botón «Registrar carrera»; se guardará en la tabla careers de Supabase.",
        };
      }
      if (view.id === "grupos") {
        const careerNames = new Map(
          careers.map((career) => [career.id, `${career.name} (${career.code})`]),
        );
        const profileNames = new Map(
          registeredUsers.map((user) => [user.id, user.full_name || user.email]),
        );
        const distinctCareers = new Set(
          groups.map((group) => group.career_id).filter((id): id is string => Boolean(id)),
        );
        const groupCards = groups
          .slice()
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((group) => {
            const careerLabel = group.career_id
              ? (careerNames.get(group.career_id) ?? "—")
              : "Sin carrera asignada";
            const teacherName = group.teacher_profile_id
              ? (profileNames.get(group.teacher_profile_id) ?? "Profesor sin asignar")
              : "Sin profesor asignado";
            const teacherEmail = group.teacher_profile_id
              ? registeredUsers.find((user) => user.id === group.teacher_profile_id)?.email
              : undefined;
            const teacherRecord = teachers.find(
              (teacher) =>
                teacher.id === group.teacher_profile_id ||
                (teacherEmail
                  ? teacher.email.toLocaleLowerCase() === teacherEmail.toLocaleLowerCase()
                  : false),
            );
            const initials = teacherName
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part.charAt(0))
              .join("")
              .toLocaleUpperCase();
            return {
              id: group.id,
              title: `Grupo ${group.name}`,
              subtitle: careerLabel,
              status: {
                label: group.school_year,
                tone: "mint" as const,
              },
              avatar: {
                url: teacherRecord ? (teacherPhotos[teacherRecord.id] ?? null) : null,
                initials,
              },
              details: [
                { label: "Carrera", value: careerLabel, fullSpan: true, icon: "book" as const },
                { label: "Profesor", value: teacherName, icon: "users" as const },
                {
                  label: "Alumnos",
                  value: `${groupStudentCounts[group.id] ?? 0} asignado${(groupStudentCounts[group.id] ?? 0) === 1 ? "" : "s"}`,
                  icon: "users" as const,
                },
              ],
              collapsible: true,
            };
          });
        return {
          ...view,
          metrics: [
            {
              label: "Grupos registrados",
              icon: UsersRound,
              tone: "mint" as const,
              value: groupsError ? "—" : groupsLoading ? "…" : String(groups.length),
              detail: groupsError ? "Consulta no disponible" : "En tabla school_groups",
            },
            {
              label: "Alumnos asignados",
              icon: GraduationCap,
              tone: "lime" as const,
              value: groupsError
                ? "—"
                : groupsLoading
                  ? "…"
                  : String(
                      Object.values(groupStudentCounts).reduce((total, count) => total + count, 0),
                    ),
              detail: "En tabla group_students",
            },
            {
              label: "Carreras con grupos",
              icon: GraduationCap,
              tone: "signal" as const,
              value: groupsError ? "—" : groupsLoading ? "…" : String(distinctCareers.size),
              detail: "Oferta con grupos activos",
            },
            {
              label: "Total de usuarios",
              icon: Users,
              tone: "amber" as const,
              value: usersError ? "—" : usersLoading ? "…" : String(userCounts.total),
              detail: "En tabla profiles",
            },
          ],
          dataConnected: true,
          isLoading: groupsLoading,
          dataError: groupsError,
          cards: groupCards,
          emptyTitle: "No hay grupos registrados",
          emptyDescription:
            "Registra el primer grupo con el botón «Crear grupo»; se guardará en la tabla school_groups de Supabase.",
        };
      }
      if (view.id === "materias") {
        const groupById = new Map(groups.map((group) => [group.id, group]));
        const subjectById = new Map(subjects.map((subject) => [subject.id, subject]));
        const careerNames = new Map(
          careers.map((career) => [career.id, `${career.name} (${career.code})`]),
        );
        const profileNames = new Map(
          registeredUsers.map((user) => [user.id, user.full_name || user.email]),
        );
        const profileEmails = new Map(
          registeredUsers.map((user) => [user.id, user.email.toLocaleLowerCase()]),
        );
        const schedulesByGroup = new Map<string, ScheduleRecord[]>();
        for (const schedule of schedules) {
          const list = schedulesByGroup.get(schedule.group_id);
          if (list) list.push(schedule);
          else schedulesByGroup.set(schedule.group_id, [schedule]);
        }

        const groupsByTeacher = new Map<string, GroupRecord[]>();
        for (const group of groups) {
          const key = group.teacher_profile_id ?? "";
          const list = groupsByTeacher.get(key);
          if (list) list.push(group);
          else groupsByTeacher.set(key, [group]);
        }

        const teacherCards = [...groupsByTeacher.entries()]
          .map(([teacherId, teacherGroups]) => {
            const careerIds = new Set<string>();
            const subjectIds = new Set<string>();
            const details: Array<{
              label: string;
              value: string;
              fullSpan?: boolean;
              icon?: "clock" | "book" | "users" | "calendar";
            }> = teacherGroups
              .slice()
              .sort((a, b) => a.name.localeCompare(b.name))
              .flatMap((group) => {
                if (group.career_id) careerIds.add(group.career_id);
                const groupSchedules = (schedulesByGroup.get(group.id) ?? [])
                  .slice()
                  .sort((a, b) => a.weekday - b.weekday || a.starts_at.localeCompare(b.starts_at));
                const careerLabel = group.career_id
                  ? (careerNames.get(group.career_id) ?? "—")
                  : "—";
                const header: {
                  label: string;
                  value: string;
                  fullSpan?: boolean;
                  icon?: "clock" | "book" | "users" | "calendar";
                } = {
                  label: `Grupo ${group.name} · ${careerLabel}`,
                  value: `${groupStudentCounts[group.id] ?? 0} alumnos`,
                  fullSpan: true,
                  icon: "users",
                };
                if (!groupSchedules.length) {
                  return [
                    header,
                    {
                      label: "Horario",
                      value: "Sin horario registrado",
                      icon: "calendar" as const,
                    },
                  ];
                }
                const dayRows: Array<{
                  label: string;
                  value: string;
                  fullSpan?: boolean;
                  icon?: "clock" | "book" | "users" | "calendar";
                }> = groupSchedules.map((schedule) => {
                  subjectIds.add(schedule.subject_id);
                  const subject = subjectById.get(schedule.subject_id);
                  if (subject?.career_id) careerIds.add(subject.career_id);
                  return {
                    label: `${WEEKDAY_LABELS[schedule.weekday] ?? "Día"} · ${subject?.name ?? "Materia"}`,
                    value: `${formatTime(schedule.starts_at)}–${formatTime(schedule.ends_at)}`,
                    icon: "clock" as const,
                  };
                });
                return [header, ...dayRows];
              });
            const teacherName = teacherId
              ? (profileNames.get(teacherId) ?? "Profesor sin nombre")
              : "Sin profesor asignado";
            const teacherEmail = teacherId ? profileEmails.get(teacherId) : undefined;
            const teacherRecord = teachers.find(
              (teacher) =>
                teacher.id === teacherId ||
                (teacherEmail ? teacher.email.toLocaleLowerCase() === teacherEmail : false),
            );
            const initials = teacherName
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part.charAt(0))
              .join("")
              .toLocaleUpperCase();
            return {
              sortKey: teacherName,
              card: {
                id: teacherId || "sin-profesor",
                title: teacherName,
                subtitle: [
                  `${teacherGroups.length} grupo${teacherGroups.length === 1 ? "" : "s"}`,
                  `${careerIds.size} carrera${careerIds.size === 1 ? "" : "s"}`,
                  teacherRecord?.specialty || "",
                ]
                  .filter(Boolean)
                  .join(" · "),
                status: {
                  label: `${subjectIds.size} materia${subjectIds.size === 1 ? "" : "s"}`,
                  tone: "mint" as const,
                },
                avatar: {
                  url: teacherRecord ? (teacherPhotos[teacherRecord.id] ?? null) : null,
                  initials,
                },
                details,
                collapsible: true,
              },
            };
          })
          .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
          .map((entry) => entry.card);
        const distinctSubjects = new Set(schedules.map((schedule) => schedule.subject_id));
        const distinctTeachers = new Set(
          schedules
            .map((schedule) => groupById.get(schedule.group_id)?.teacher_profile_id)
            .filter((id): id is string => Boolean(id)),
        );
        const distinctCareers = new Set(
          schedules
            .map((schedule) => {
              const subject = subjectById.get(schedule.subject_id);
              return subject?.career_id ?? groupById.get(schedule.group_id)?.career_id ?? null;
            })
            .filter((id): id is string => Boolean(id)),
        );
        return {
          ...view,
          metrics: [
            {
              label: "Materias registradas",
              icon: FileText,
              tone: "mint" as const,
              value: schedulesError ? "—" : schedulesLoading ? "…" : String(distinctSubjects.size),
              detail: schedulesError ? "Consulta no disponible" : "En tabla subjects",
            },
            {
              label: "Horarios semanales",
              icon: Presentation,
              tone: "lime" as const,
              value: schedulesError ? "—" : schedulesLoading ? "…" : String(schedules.length),
              detail: "En tabla group_schedules",
            },
            {
              label: "Profesores con clase",
              icon: Users,
              tone: "signal" as const,
              value: schedulesError ? "—" : schedulesLoading ? "…" : String(distinctTeachers.size),
              detail: "Impartiendo esta semana",
            },
            {
              label: "Carreras cubiertas",
              icon: GraduationCap,
              tone: "amber" as const,
              value: schedulesError ? "—" : schedulesLoading ? "…" : String(distinctCareers.size),
              detail: "Con materias asignadas",
            },
          ],
          dataConnected: true,
          isLoading: schedulesLoading,
          dataError: schedulesError,
          cards: teacherCards,
          emptyTitle: "No hay materias ni horarios registrados",
          emptyDescription:
            "Crea un grupo con sus materias y horarios con el botón «Crear grupo»; se guardarán en las tablas subjects y group_schedules.",
        };
      }
      return view;
    });
  }, [
    registeredUsers,
    teacherPhotos,
    teacherSearch,
    teachers,
    teachersError,
    teachersLoading,
    userSearch,
    usersError,
    usersLoading,
    studentSearch,
    careers,
    careerGroupCounts,
    careersError,
    careersLoading,
    groups,
    groupStudentMembers,
    groupStudentCounts,
    groupsError,
    groupsLoading,
    studentCredentials,
    studentCredentialsError,
    studentCredentialsLoading,
    studentCredentialImagesError,
    schedules,
    subjects,
    schedulesError,
    schedulesLoading,
    seedStudentConnected,
  ]);

  const selectedTeacherRecord = selectedTeacher
    ? (teachers.find(
        (record) =>
          record.email.trim().toLowerCase() === selectedTeacher.email.trim().toLowerCase(),
      ) ?? null)
    : null;
  const selectedStudentCredential = selectedStudent
    ? (studentCredentials.find((record) => record.profile_id === selectedStudent.id) ?? null)
    : null;
  const selectedStudentGroups: StudentCredentialGroup[] = selectedStudent
    ? groupStudentMembers.flatMap((membership) => {
        if (membership.student_profile_id !== selectedStudent.id) return [];
        const group = groups.find((candidate) => candidate.id === membership.group_id);
        if (!group) return [];
        const career = careers.find((candidate) => candidate.id === group.career_id);
        return [
          {
            id: group.id,
            name: group.name,
            school_year: group.school_year,
            career_name: career?.name ?? "Carrera sin asignar",
          },
        ];
      })
    : [];

  return (
    <>
      <DashboardShell
        profile={profile}
        views={dashboardViews}
        onSignOut={onSignOut}
        renderViewContent={(viewId) =>
          viewId === "mi-credencial" ? (
            <AdminCredentialSection
              profile={profile}
              careers={careers}
              groups={groups}
              academicLoading={careersLoading || groupsLoading}
              academicError={careersError || groupsError}
            />
          ) : viewId === "solicitudes-alumno" ? (
            <SeedStudentReview onConnectionChange={setSeedStudentConnected} />
          ) : undefined
        }
        renderViewAction={(viewId) => {
          if (viewId === "carreras") {
            return (
              <button
                type="button"
                className="dashboard-action-button"
                onClick={() => setCareerFormOpen(true)}
              >
                <Plus aria-hidden="true" />
                <span>Registrar carrera</span>
              </button>
            );
          }
          if (viewId === "grupos" || viewId === "materias") {
            return (
              <button
                type="button"
                className="dashboard-action-button"
                onClick={() => setGroupFormOpen(true)}
              >
                <Plus aria-hidden="true" />
                <span>Crear grupo</span>
              </button>
            );
          }
          if (viewId === "usuarios") {
            return (
              <>
                <label className="teacher-directory-search">
                  <Search aria-hidden="true" />
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(event) => setUserSearch(event.target.value)}
                    placeholder="Buscar usuario"
                    aria-label="Buscar usuario por nombre, correo o rol"
                  />
                </label>
                <button
                  type="button"
                  className="dashboard-action-button"
                  disabled={usersLoading}
                  onClick={() => void loadUsers()}
                >
                  <RotateCw aria-hidden="true" />
                  <span>{usersLoading ? "Consultando..." : "Actualizar"}</span>
                </button>
              </>
            );
          }
          if (viewId === "alumnos") {
            return (
              <>
                <label className="teacher-directory-search">
                  <Search aria-hidden="true" />
                  <input
                    type="search"
                    value={studentSearch}
                    onChange={(event) => setStudentSearch(event.target.value)}
                    placeholder="Buscar alumno"
                    aria-label="Buscar alumno por nombre o correo"
                  />
                </label>
                <button
                  type="button"
                  className="dashboard-action-button"
                  disabled={usersLoading}
                  onClick={() => void loadUsers()}
                >
                  <RotateCw aria-hidden="true" />
                  <span>{usersLoading ? "Consultando..." : "Actualizar"}</span>
                </button>
              </>
            );
          }
          if (viewId === "profesores") {
            return (
              <>
                <label className="teacher-directory-search">
                  <Search aria-hidden="true" />
                  <input
                    type="search"
                    value={teacherSearch}
                    onChange={(event) => setTeacherSearch(event.target.value)}
                    placeholder="Buscar nombre o correo"
                    aria-label="Buscar profesor por nombre o correo"
                  />
                </label>
                <button
                  type="button"
                  className="dashboard-action-button"
                  disabled={usersLoading || teachersLoading}
                  onClick={() => {
                    void loadUsers();
                    void loadTeachers();
                  }}
                >
                  <RotateCw aria-hidden="true" />
                  <span>{usersLoading || teachersLoading ? "Consultando..." : "Actualizar"}</span>
                </button>
              </>
            );
          }
          return null;
        }}
        onCardAction={(viewId, card) => {
          if (viewId === "profesores") {
            const user = registeredUsers.find(
              (registeredUser) =>
                registeredUser.id === card.id && registeredUser.role === "profesor",
            );
            if (user && !teachersLoading) setSelectedTeacher(user);
          } else if (
            viewId === "alumnos" &&
            !studentCredentialsLoading &&
            !groupsLoading &&
            !careersLoading &&
            !studentCredentialsError
          ) {
            const user = registeredUsers.find(
              (registeredUser) => registeredUser.id === card.id && registeredUser.role === "alumno",
            );
            if (user && !studentCredentialsError) setSelectedStudent(user);
          }
        }}
      />
      {careerFormOpen && (
        <CareerRegistrationForm
          onClose={() => setCareerFormOpen(false)}
          onCreated={() => void loadCareers()}
        />
      )}
      {groupFormOpen && (
        <GroupRegistrationForm
          profiles={registeredUsers}
          profilesLoading={usersLoading}
          onClose={() => setGroupFormOpen(false)}
          onCreated={() => void loadGroups()}
        />
      )}
      {selectedTeacher && (
        <TeacherRegistrationForm
          profile={selectedTeacher}
          teacher={selectedTeacherRecord}
          photoUrl={
            selectedTeacherRecord ? (teacherPhotos[selectedTeacherRecord.id] ?? null) : null
          }
          signatureUrl={
            selectedTeacherRecord ? (teacherSignatures[selectedTeacherRecord.id] ?? null) : null
          }
          onClose={() => setSelectedTeacher(null)}
          onCreated={() => void loadTeachers()}
        />
      )}
      {selectedStudent && (
        <StudentCredentialForm
          profile={selectedStudent}
          credential={selectedStudentCredential}
          groups={selectedStudentGroups}
          photoUrl={studentCredentialPhotos[selectedStudent.id] ?? null}
          signatureUrl={studentCredentialSignatures[selectedStudent.id] ?? null}
          onClose={() => setSelectedStudent(null)}
          onCreated={() => void loadStudentCredentials()}
        />
      )}
    </>
  );
}
