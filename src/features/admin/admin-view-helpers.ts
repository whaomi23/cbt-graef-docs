import type { DashboardCard, DashboardChart, DashboardScheduleGroup } from "@/components/dashboard/types";
import { countTeacherDocuments, createTeacherDirectoryEntries, type TeacherRecord } from "./teacher-directory";
import { countRegisteredUsers, type RegisteredUser } from "./user-directory";

export type CareerRecord = {
  id: string;
  name: string;
  code: string;
  is_active: boolean;
};

export type GroupRecord = {
  id: string;
  name: string;
  school_year: string;
  career_id: string | null;
  teacher_profile_id: string | null;
};

export type SubjectRecord = {
  id: string;
  name: string;
  career_id: string | null;
};

export type ScheduleRecord = {
  id: string;
  group_id: string;
  subject_id: string;
  weekday: number;
  starts_at: string;
  ends_at: string;
};

const CAREER_DURATIONS: Record<string, string> = {
  "tecnico en informatica": "6 semestres",
  contabilidad: "6 semestres",
  mecatronica: "6 semestres",
  "laboratorio quimico": "6 semestres",
};

const WEEKDAY_LABELS: Record<number, string> = {
  1: "Lunes",
  2: "Martes",
  3: "Miércoles",
  4: "Jueves",
  5: "Viernes",
};

export function isCareerRecord(value: unknown): value is CareerRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record["id"] === "string" &&
    typeof record["name"] === "string" &&
    typeof record["code"] === "string" &&
    typeof record["is_active"] === "boolean"
  );
}

export function isGroupRecord(value: unknown): value is GroupRecord {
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

export function isSubjectRecord(value: unknown): value is SubjectRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record["id"] === "string" &&
    typeof record["name"] === "string" &&
    (record["career_id"] === null || typeof record["career_id"] === "string")
  );
}

export function isScheduleRecord(value: unknown): value is ScheduleRecord {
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

export function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toLocaleUpperCase())
    .join("");
}

function normalizeCareerKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase();
}

function formatTime(value: string) {
  return value.slice(0, 5);
}

const USER_ROLE_LABELS = {
  admin: { label: "Administrador", tone: "amber" as const },
  profesor: { label: "Profesor", tone: "signal" as const },
  alumno: { label: "Alumno", tone: "lime" as const },
};

export function buildUserCards(registeredUsers: RegisteredUser[], search: string): DashboardCard[] {
  const normalized = search.trim().toLocaleLowerCase();
  return registeredUsers
    .filter((user) =>
      `${user.full_name ?? ""} ${user.email} ${USER_ROLE_LABELS[user.role].label} ${user.id}`
        .toLocaleLowerCase()
        .includes(normalized),
    )
    .map((user) => {
      const displayName = user.full_name || user.email.split("@")[0] || "Usuario";
      return {
        id: user.id,
        title: displayName,
        subtitle: user.email,
        status: USER_ROLE_LABELS[user.role],
        avatar: { url: null, initials: getInitials(displayName) },
        details: [
          { label: "Correo", value: user.email },
          { label: "ID de perfil", value: user.id },
        ],
      };
    });
}

export function buildStudentCards(studentProfiles: RegisteredUser[], search: string): DashboardCard[] {
  const normalized = search.trim().toLocaleLowerCase();
  return studentProfiles
    .map((user) => {
      const displayName = user.full_name || user.email.split("@")[0] || "Usuario";
      return {
        id: user.id,
        title: displayName,
        subtitle: user.email,
        status: { label: "Cuenta registrada", tone: "mint" as const },
        avatar: { url: null, initials: getInitials(displayName) },
        details: [
          { label: "Rol", value: "Alumno" },
          { label: "ID de perfil", value: user.id },
        ],
      };
    })
    .filter((card) => `${card.title} ${card.subtitle}`.toLocaleLowerCase().includes(normalized));
}

export function buildTeacherCards({
  teachers,
  teacherProfiles,
  teacherPhotos,
  teachersLoading,
  teachersError,
  search,
}: {
  teachers: TeacherRecord[];
  teacherProfiles: RegisteredUser[];
  teacherPhotos: Record<string, string>;
  teachersLoading: boolean;
  teachersError: string;
  search: string;
}): DashboardCard[] {
  const entries = createTeacherDirectoryEntries(teachers, teacherProfiles);
  const normalized = search.trim().toLocaleLowerCase();

  return entries
    .map(({ profile: user, record }) => {
      const documentCount = countTeacherDocuments(record);
      const displayName = user.full_name || user.email.split("@")[0] || "Usuario";
      const fields = [
        { label: "Edad", value: record ? `${record.age} años` : "Pendiente", pending: !record },
        { label: "Especialidad", value: record?.specialty ?? "Pendiente", pending: !record },
        { label: "NSS", value: record?.nss ?? "Pendiente", pending: !record },
        { label: "Número", value: record?.phone ?? "Pendiente", pending: !record },
        { label: "Domicilio", value: record?.address ?? "Pendiente", pending: !record },
        { label: "CURP", value: record?.curp ?? "Pendiente", pending: !record },
        {
          label: "Expediente digital",
          value: record ? `${documentCount} de 6 documentos` : "Pendiente",
          pending: !record || documentCount < 6,
        },
      ];
      const pendingCount = fields.filter((field) => field.pending).length;
      const status = teachersLoading
        ? { label: "Consultando expediente", tone: "amber" as const }
        : teachersError
          ? { label: "No se pudo verificar", tone: "signal" as const }
          : pendingCount === 0
            ? { label: "Expediente completo", tone: "mint" as const }
            : pendingCount === fields.length
              ? { label: "Faltan todos los datos", tone: "signal" as const }
              : { label: "Datos pendientes", tone: "amber" as const };

      return {
        id: user.id,
        title: displayName,
        subtitle: user.email,
        status,
        avatar: { url: record ? (teacherPhotos[record.id] ?? null) : null, initials: getInitials(displayName) },
        details: fields.map(({ label, value }) => ({ label, value })),
        collapsible: true,
        actionLabel: record ? "Editar expediente" : "Completar expediente",
        actionDisabled: teachersLoading,
        ...(teachersLoading || teachersError ? {} : { pendingCount }),
      };
    })
    .filter((card) => `${card.title} ${card.subtitle}`.toLocaleLowerCase().includes(normalized));
}

export function buildCareerCards(
  careers: CareerRecord[],
  careerGroupCounts: Record<string, number>,
  search: string,
): DashboardCard[] {
  const normalized = search.trim().toLocaleLowerCase();
  return careers
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .filter((career) =>
      `${career.name} ${career.code}`.toLocaleLowerCase().includes(normalized),
    )
    .map((career) => {
      const duration = CAREER_DURATIONS[normalizeCareerKey(career.name)] ?? "6 semestres";
      const groupCount = careerGroupCounts[career.id] ?? 0;
      return {
        id: career.id,
        title: career.name,
        subtitle: `Clave ${career.code}`,
        status: {
          label: career.is_active ? "Activa" : "Inactiva",
          tone: career.is_active ? ("mint" as const) : ("amber" as const),
        },
        avatar: { url: null, initials: getInitials(career.name) },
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
}

export function buildGroupCards({
  groups,
  careers,
  registeredUsers,
  teachers,
  teacherPhotos,
  groupStudentCounts,
  search,
}: {
  groups: GroupRecord[];
  careers: CareerRecord[];
  registeredUsers: RegisteredUser[];
  teachers: TeacherRecord[];
  teacherPhotos: Record<string, string>;
  groupStudentCounts: Record<string, number>;
  search: string;
}): DashboardCard[] {
  const careerNames = new Map(
    careers.map((career) => [career.id, `${career.name} (${career.code})`]),
  );
  const profileById = new Map(registeredUsers.map((user) => [user.id, user]));
  const normalized = search.trim().toLocaleLowerCase();

  return groups
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((group) => {
      const careerLabel = group.career_id
        ? (careerNames.get(group.career_id) ?? "—")
        : "Sin carrera asignada";
      const teacherProfile = group.teacher_profile_id
        ? profileById.get(group.teacher_profile_id)
        : undefined;
      const teacherName = teacherProfile
        ? teacherProfile.full_name || teacherProfile.email
        : group.teacher_profile_id
          ? "Profesor sin asignar"
          : "Sin profesor asignado";
      const teacherEmail = teacherProfile?.email.toLocaleLowerCase();
      const teacherRecord = teachers.find(
        (teacher) =>
          teacher.id === group.teacher_profile_id ||
          (teacherEmail ? teacher.email.toLocaleLowerCase() === teacherEmail : false),
      );
      const studentCount = groupStudentCounts[group.id] ?? 0;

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
          initials: getInitials(teacherName),
        },
        details: [
          { label: "Carrera", value: careerLabel, fullSpan: true, icon: "book" as const },
          { label: "Profesor", value: teacherName, icon: "users" as const },
          {
            label: "Alumnos",
            value: `${studentCount} asignado${studentCount === 1 ? "" : "s"}`,
            icon: "users" as const,
          },
        ],
        collapsible: true,
      };
    })
    .filter((card) =>
      `${card.title} ${card.subtitle} ${card.details.map((d) => d.value).join(" ")}`
        .toLocaleLowerCase()
        .includes(normalized),
    );
}

export function buildScheduleCards({
  groups,
  subjects,
  schedules,
  careers,
  registeredUsers,
  teachers,
  teacherPhotos,
  groupStudentCounts,
  search,
}: {
  groups: GroupRecord[];
  subjects: SubjectRecord[];
  schedules: ScheduleRecord[];
  careers: CareerRecord[];
  registeredUsers: RegisteredUser[];
  teachers: TeacherRecord[];
  teacherPhotos: Record<string, string>;
  groupStudentCounts: Record<string, number>;
  search: string;
}) {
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

  const normalized = search.trim().toLocaleLowerCase();

  const cards = [...groupsByTeacher.entries()]
    .map(([teacherId, teacherGroups]) => {
      const careerIds = new Set<string>();
      const subjectIds = new Set<string>();
      const scheduleGroups: DashboardScheduleGroup[] = teacherGroups
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((group) => {
          if (group.career_id) careerIds.add(group.career_id);
          const groupSchedules = (schedulesByGroup.get(group.id) ?? [])
            .slice()
            .sort((a, b) => a.weekday - b.weekday || a.starts_at.localeCompare(b.starts_at));
          const careerLabel = group.career_id ? (careerNames.get(group.career_id) ?? "—") : "—";
          const slots = groupSchedules.map((schedule) => {
            subjectIds.add(schedule.subject_id);
            const subject = subjectById.get(schedule.subject_id);
            if (subject?.career_id) careerIds.add(subject.career_id);
            return {
              id: schedule.id,
              weekday: WEEKDAY_LABELS[schedule.weekday] ?? "Día",
              subject: subject?.name ?? "Materia",
              timeRange: `${formatTime(schedule.starts_at)}–${formatTime(schedule.ends_at)}`,
            };
          });
          return {
            id: group.id,
            groupName: `Grupo ${group.name}`,
            careerLabel,
            studentCount: groupStudentCounts[group.id] ?? 0,
            slots,
          };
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
      const totalClasses = scheduleGroups.reduce((sum, group) => sum + group.slots.length, 0);

      return {
        sortKey: teacherName,
        searchableText: [
          teacherName,
          teacherRecord?.specialty ?? "",
          ...scheduleGroups.flatMap((group) => [
            group.groupName,
            group.careerLabel,
            ...group.slots.flatMap((slot) => [slot.weekday, slot.subject, slot.timeRange]),
          ]),
        ]
          .join(" ")
          .toLocaleLowerCase(),
        card: {
          id: teacherId || "sin-profesor",
          title: teacherName,
          subtitle: [
            `${teacherGroups.length} grupo${teacherGroups.length === 1 ? "" : "s"}`,
            `${careerIds.size} carrera${careerIds.size === 1 ? "" : "s"}`,
            `${totalClasses} clase${totalClasses === 1 ? "" : "s"}`,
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
            initials: getInitials(teacherName),
          },
          details: [],
          scheduleGroups,
          collapsible: true,
        } satisfies DashboardCard,
      };
    })
    .filter((entry) => !normalized || entry.searchableText.includes(normalized))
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
    cards: cards,
    distinctSubjectsCount: distinctSubjects.size,
    distinctTeachersCount: distinctTeachers.size,
    distinctCareersCount: distinctCareers.size,
  };
}

export function buildOverviewCharts({
  registeredUsers,
  teachers,
  careers,
  careerGroupCounts,
  groups,
  subjects,
  schedules,
  usersLoading,
  usersError,
  teachersLoading,
  careersLoading,
  careersError,
  groupsLoading,
  groupsError,
  schedulesLoading,
}: {
  registeredUsers: RegisteredUser[];
  teachers: TeacherRecord[];
  careers: CareerRecord[];
  careerGroupCounts: Record<string, number>;
  groups: GroupRecord[];
  subjects: SubjectRecord[];
  schedules: ScheduleRecord[];
  usersLoading: boolean;
  usersError: string;
  teachersLoading: boolean;
  careersLoading: boolean;
  careersError: string;
  groupsLoading: boolean;
  groupsError: string;
  schedulesLoading: boolean;
}): DashboardChart[] {
  const userCounts = countRegisteredUsers(registeredUsers);
  const teacherProfiles = registeredUsers.filter((user) => user.role === "profesor");
  const teacherEntries = createTeacherDirectoryEntries(teachers, teacherProfiles);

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

  const tones = ["lime", "signal", "mint", "amber"] as const;
  const careerBarSegments = careers
    .slice()
    .sort((a, b) => (careerGroupCounts[b.id] ?? 0) - (careerGroupCounts[a.id] ?? 0))
    .slice(0, 6)
    .map((career, index) => ({
      id: career.id,
      label: career.code || career.name,
      value: careerGroupCounts[career.id] ?? 0,
      tone: tones[index % tones.length]!,
    }));

  return [
    {
      id: "usuarios-pastel",
      title: "Usuarios registrados",
      subtitle: "Distribución por rol en Supabase",
      type: "pie",
      totalLabel: "Usuarios",
      isLoading: usersLoading,
      error: usersError,
      emptyText: "Aún no hay usuarios registrados.",
      segments: [
        { id: "alumnos", label: "Alumnos", value: userCounts.alumno, tone: "lime" },
        { id: "profesores", label: "Profesores", value: userCounts.profesor, tone: "signal" },
        { id: "admins", label: "Administradores", value: userCounts.admin, tone: "amber" },
      ],
    },
    {
      id: "expedientes-docentes",
      title: "Expedientes docentes",
      subtitle: "Avance de documentación en teachers",
      type: "donut",
      totalLabel: "Profesores",
      isLoading: usersLoading || teachersLoading,
      error: usersError,
      emptyText: "No hay profesores registrados.",
      segments: [
        { id: "completos", label: "Completos", value: completeTeachers, tone: "mint" },
        { id: "pendientes", label: "En progreso", value: pendingTeachers, tone: "amber" },
        { id: "sin-expediente", label: "Sin expediente", value: missingTeachers, tone: "signal" },
      ],
    },
    {
      id: "estructura-academica",
      title: "Resumen institucional",
      subtitle: "Registros activos por módulo",
      type: "bar",
      totalLabel: "Registros",
      isLoading: usersLoading || careersLoading || groupsLoading || schedulesLoading,
      segments: [
        { id: "usuarios", label: "Usuarios", value: userCounts.total, tone: "lime" },
        { id: "carreras", label: "Carreras", value: careers.length, tone: "mint" },
        { id: "grupos", label: "Grupos", value: groups.length, tone: "signal" },
        { id: "materias", label: "Materias", value: subjects.length, tone: "amber" },
        { id: "horarios", label: "Horarios", value: schedules.length, tone: "mint" },
      ],
    },
    {
      id: "grupos-por-carrera",
      title: "Grupos por carrera",
      subtitle: "Distribución de grupos registrados",
      type: "bar",
      totalLabel: "Grupos",
      isLoading: careersLoading || groupsLoading,
      error: careersError || groupsError,
      emptyText: "Registra carreras y grupos para ver esta gráfica.",
      segments: careerBarSegments,
    },
  ];
}
