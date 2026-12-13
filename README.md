# CBT Graef Docs

<p align="center">
  <img src="https://img.shields.io/badge/Estado-En%20desarrollo-F97316?style=for-the-badge" alt="Estado: en desarrollo">
</p>

<p align="center">
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=1D4ED8" alt="React 19"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"></a>
  <a href="https://tanstack.com/start/latest"><img src="https://img.shields.io/badge/TanStack-Start-FF4154?style=for-the-badge&logo=react&logoColor=white" alt="TanStack Start"></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"></a>
  <a href="https://supabase.com"><img src="https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase"></a>
  <a href="https://vite.dev"><img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite"></a>
</p>

<p align="center">
  <img src="src/assets/image.png" width="220" alt="CBT Graef, Dr. Carlos Graef Fernández, Jaltenco">
</p>

<p align="center">
  <strong>Plataforma web académica y documental para el CBT Graef de Jaltenco.</strong>
</p>

**CBT Graef Docs** centraliza perfiles, expedientes, credenciales, carreras, grupos, horarios y herramientas administrativas en una experiencia adaptable para administración, profesores y alumnos.

---

## ¿Qué ofrece?

| Para               | Experiencia                                                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| **Administración** | Gestiona usuarios, perfiles, carreras, grupos, materias, horarios y solicitudes académicas desde una interfaz centralizada. |
| **Profesores**     | Consulta sus grupos, organiza información docente y administra recursos relacionados con sus asignaturas.                   |
| **Alumnos**        | Accede a su perfil académico, solicita credenciales y administra los documentos requeridos por su expediente.               |

## Acceso basado en roles

La autorización se valida contra el perfil del usuario almacenado en Supabase.

| Rol        | Acceso principal                                               |
| ---------- | -------------------------------------------------------------- |
| `admin`    | Administración integral del sistema y revisión de solicitudes. |
| `profesor` | Panel docente, grupos, alumnos y recursos académicos.          |
| `alumno`   | Perfil, expediente, documentos y solicitud de credencial.      |

---

## Tecnología

<p>
  <img src="https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/TanStack_Router-FF4154?logo=reactrouter&logoColor=white" alt="TanStack Router">
  <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/Radix_UI-161618?logo=radixui&logoColor=white" alt="Radix UI">
  <img src="https://img.shields.io/badge/Supabase-3ECF8E?logo=supabase&logoColor=white" alt="Supabase">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white" alt="Vitest">
</p>

### Interfaz y experiencia

- Componentes accesibles con **Radix UI**.
- Diseño responsivo con **Tailwind CSS 4** y estilos modulares.
- Navegación optimizada mediante **TanStack Router**.
- Formularios tipados con **React Hook Form** y **Zod**.
- Gráficas interactivas con **Recharts**: pastel, dona y barras.
- Iconografía consistente con **Lucide React**.
- Estados de carga, vacío y error diseñados para paneles administrativos.

### Dashboard y visualización de datos

El panel administrativo presenta indicadores y gráficas construidas con datos consultados desde Supabase:

| Visualización      | Información mostrada                                                    |
| ------------------ | ----------------------------------------------------------------------- |
| Gráfica de pastel  | Distribución de cuentas por rol: alumnos, profesores y administradores. |
| Gráfica de dona    | Avance de expedientes docentes completos, en progreso o pendientes.     |
| Barras             | Totales de usuarios, carreras, grupos, materias y horarios.             |
| Barras por carrera | Distribución de grupos registrados en las carreras.                     |

Las tarjetas contemplan estados de carga, error y datos vacíos; la interfaz se adapta a pantallas móviles y de escritorio.

### Capturas de la aplicación

Vistas reales del portal. Los nombres, correos e identificadores de perfil visibles en las capturas se ocultaron antes de agregarlas al repositorio.

| Inicio de sesión                                              | Inicio y estadísticas                                                           |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| ![Pantalla de inicio de sesión](./docs/screenshots/login.jpg) | ![Dashboard administrativo con gráficas](./docs/screenshots/admin-overview.jpg) |

| Usuarios                                                      | Profesores                                                         |
| ------------------------------------------------------------- | ------------------------------------------------------------------ |
| ![Panel de gestión de usuarios](./docs/screenshots/users.jpg) | ![Panel de gestión de profesores](./docs/screenshots/teachers.jpg) |

| Grupos                                                       | Carreras                                                        |
| ------------------------------------------------------------ | --------------------------------------------------------------- |
| ![Panel de gestión de grupos](./docs/screenshots/groups.jpg) | ![Panel de gestión de carreras](./docs/screenshots/careers.jpg) |

**Materias y horarios**

![Panel de materias y horarios](./docs/screenshots/subjects-schedules.jpg)

### Aplicación y servidor

- **TanStack Start** para estructura de rutas y ejecución de la aplicación.
- **React 19 + TypeScript** para una interfaz segura y mantenible.
- **Supabase Auth** para registro, sesión y autenticación.
- **PostgreSQL** para perfiles, carreras, grupos, materias y expedientes.
- **Supabase Storage** para fotografías y documentos relacionados con credenciales.
- **Row Level Security (RLS)** como control de acceso a nivel de datos.

---

## Arquitectura

```mermaid
flowchart LR
    U[Usuarios] --> UI[Interfaz React]
    UI --> R[TanStack Router]
    R --> V[Vistas por rol]
    V --> AUTH[Supabase Auth]
    V --> API[Cliente Supabase]
    API --> DB[(PostgreSQL)]
    API --> STORAGE[Supabase Storage]
    DB --> RLS[RLS y políticas]
```

### Flujo de autenticación y acceso

```mermaid
sequenceDiagram
    participant Usuario
    participant App
    participant Supabase
    participant PostgreSQL

    Usuario->>App: Inicia sesión
    App->>Supabase: Auth.signInWithPassword()
    Supabase-->>App: Sesión activa
    App->>PostgreSQL: Consulta el perfil
    PostgreSQL-->>App: Rol y datos del usuario
    App->>App: Renderiza el panel correspondiente
```

### Modelo de datos académico

Relaciones principales utilizadas por los flujos actuales de la aplicación:

```mermaid
erDiagram
    PROFILES ||--o{ SCHOOL_GROUPS : "teacher_profile_id"
    CAREERS ||--o{ SCHOOL_GROUPS : "career_id"
    SCHOOL_GROUPS ||--o{ GROUP_STUDENTS : "group_id"
    PROFILES ||--o{ GROUP_STUDENTS : "student_profile_id"
    CAREERS ||--o{ SUBJECTS : "career_id"
    SCHOOL_GROUPS ||--o{ GROUP_SCHEDULES : "group_id"
    SUBJECTS ||--o{ GROUP_SCHEDULES : "subject_id"
    PROFILES ||--o| SEED_STUDENT : "profile_id"
    CAREERS ||--o{ SEED_STUDENT : "career_id"
    SCHOOL_GROUPS ||--o{ SEED_STUDENT : "group_id"
    PROFILES ||--o{ SEED_STUDENT : "reviewed_by"
```

`SEED_STUDENT` almacena solicitudes de credencial escolar; sus fotografías y firmas se guardan en un bucket privado de Supabase Storage. El script [seed_student.sql](./supabase/seed_student.sql) define esta tabla, sus restricciones, funciones, trigger y políticas RLS.

---

## Organización del proyecto

```text
src/
├── auth/                    Sesión, autenticación y perfiles
├── components/
│   ├── dashboard/           Navegación y componentes compartidos
│   ├── site/                Secciones visuales
│   └── ui/                  Biblioteca base de componentes
├── features/
│   ├── admin/               Administración y gestión
│   ├── student/             Funcionalidad del alumno
│   └── teacher/             Funcionalidad del profesor
├── lib/                     Utilidades compartidas
├── routes/                  Rutas de TanStack
├── styles/                  Estilos organizados por área
└── test/                    Pruebas unitarias e integración
```

---

## Configuración de Supabase

La aplicación utiliza las tablas `profiles`, `careers`, `teachers`, `school_groups`, `group_students`, `subjects` y `group_schedules`. El módulo de credenciales también utiliza `seed_student`.

La tabla `profiles` contiene, como mínimo:

| Campo       | Uso                                                |
| ----------- | -------------------------------------------------- |
| `id`        | Vincula el perfil con el usuario autenticado.      |
| `email`     | Identificación y comunicación.                     |
| `full_name` | Nombre visible en la interfaz.                     |
| `role`      | Controla el panel: `admin`, `profesor` o `alumno`. |

Los recursos académicos pueden incluir carreras, materias, grupos, horarios, documentos de credencial y expedientes. Las políticas RLS deben restringir cada operación según la identidad y el rol autenticado.

---

## Inicio rápido

### Requisitos

- Node.js 20 o superior.
- npm.
- Un proyecto de Supabase.

### Instalación

```bash
git clone <URL-DEL-REPOSITORIO>
cd "CBT Docs Jaltenco"
npm install
```

Crea `.env.local` en la raíz del proyecto:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=tu-clave-publica
```

Inicia el entorno local:

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:5173` cuando Vite confirme el puerto activo.

---

## Comandos

| Comando           | Acción                              |
| ----------------- | ----------------------------------- |
| `npm run dev`     | Inicia el servidor de desarrollo.   |
| `npm run build`   | Genera la aplicación de producción. |
| `npm run preview` | Previsualiza la build compilada.    |
| `npm test`        | Ejecuta las pruebas con Vitest.     |
| `npm run lint`    | Ejecuta las reglas de ESLint.       |
| `npm run format`  | Formatea los archivos con Prettier. |

---

## Seguridad

- Mantener fuera del repositorio las credenciales privadas y los secretos de servidor.
- Usar únicamente claves públicas en el código ejecutado por el navegador.
- Activar y verificar políticas RLS en todas las tablas sensibles.
- Validar formularios en la interfaz y restricciones de acceso en Supabase.
- Restringir operaciones de administración a usuarios autenticados con rol `admin`.
- Limpieza y control de archivos almacenados en Supabase Storage.

## Estado del proyecto

La autenticación por roles y los paneles principales están implementados. El sistema ya contiene módulos reales conectados a Supabase y algunas áreas permanecen preparadas para integrar flujos académicos adicionales según las necesidades de la institución.
