# CBT Graef Docs

![Estado](https://img.shields.io/badge/estado-en%20desarrollo-F97316)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=1D4ED8)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)

**CBT Graef Docs** es una plataforma web para centralizar la informacion academica y documental del CBT Graef. Permite que administradores, profesores y alumnos accedan a herramientas adaptadas a su rol desde una interfaz moderna y responsiva.

Aplicacion publicada: [CBT Graef Docs en Lovable](https://cns-expo-ruta-de-carga.lovable.app)

## Que hace

- Administra cuentas y perfiles con roles.
- Diferencia la experiencia de administradores, profesores y alumnos.
- Permite registrar carreras, grupos y datos docentes.
- Gestiona solicitudes de credenciales escolares.
- Organiza expedientes, usuarios y recursos academicos.
- Consulta indicadores institucionales desde paneles visuales.

## Roles y acceso

| Rol | Funciones principales |
| --- | --- |
| Administrador | Usuarios, profesores, alumnos, solicitudes de credencial, grupos, carreras, materias, reportes y configuracion |
| Profesor | Grupos asignados, alumnos, materiales, calificaciones y documentos del expediente |
| Alumno | Materias, calificaciones, documentos, perfil y solicitud de credencial |

El inicio de sesion verifica el usuario y su perfil en Supabase. Las cuentas publicas pueden ser de profesor o alumno; el rol administrador requiere una cuenta creada o invitada por el sistema.

## Tecnologias

### Frontend

- **React 19** para la interfaz basada en componentes.
- **TypeScript** para tipado seguro y mantenibilidad.
- **TanStack Start y TanStack Router** para rutas y renderizado de la aplicacion.
- **Tailwind CSS 4** y estilos CSS personalizados para el diseno responsivo.
- **Radix UI** para componentes accesibles.
- **Lucide React** para iconografia.
- **React Hook Form** y **Zod** para formularios y validacion.
- **Recharts** para visualizacion de datos.

### Backend y servicios

- **Supabase** para autenticacion, perfiles, base de datos y almacenamiento.
- Tablas y consultas del proyecto para usuarios, roles, carreras, grupos y credenciales.
- Variables de entorno publicas de Supabase para conectar el frontend.

### Herramientas de desarrollo

- **Vite** para el servidor de desarrollo y el empaquetado.
- **Vitest** y **Testing Library** para pruebas.
- **ESLint** y **Prettier** para calidad y formato del codigo.

## Como funciona

1. El usuario inicia sesion o crea una cuenta de profesor/alumno.
2. La aplicacion obtiene la sesion activa desde Supabase Auth.
3. El perfil se consulta en la tabla `profiles` para determinar el rol.
4. Segun el rol, se carga el panel correspondiente.
5. Cada panel presenta navegacion lateral, resumenes, tablas, tarjetas y vistas de gestion.
6. Los datos documentales y academicos se consultan o guardan en los recursos configurados de Supabase.

La aplicacion no debe incluir llaves privadas de Supabase en el repositorio. Solo se usan las variables publicas necesarias por el cliente web.

## Requisitos

- Node.js 20 o superior.
- npm.
- Una cuenta y proyecto de Supabase.

## Instalacion local

```bash
git clone <URL-DEL-REPOSITORIO>
cd "CBT Docs Jaltenco"
npm install
```

Crea un archivo `.env.local` en la raiz:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=tu-clave-publica
```

Ejecuta la aplicacion:

```bash
npm run dev
```

Abre la URL que muestra Vite, normalmente `http://localhost:5173`.

## Comandos disponibles

| Comando | Accion |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm run build` | Genera la build de produccion |
| `npm run preview` | Previsualiza la build compilada |
| `npm test` | Ejecuta las pruebas con Vitest |
| `npm run lint` | Ejecuta ESLint |
| `npm run format` | Formatea el proyecto con Prettier |

## Configuracion de Supabase

El proyecto espera una tabla `profiles` con al menos:

- `id`
- `email`
- `full_name`
- `role`

Los valores admitidos para `role` son:

- `admin`
- `profesor`
- `alumno`

La estructura adicional puede incluir tablas y almacenamiento para carreras, grupos, usuarios, expedientes y credenciales. Para cambios de esquema, revisa con cuidado las politicas RLS y las restricciones de acceso antes de desplegar.

## Arquitectura del proyecto

```text
src/
├── auth/                    Inicio de sesion y perfiles
├── components/dashboard/    Componentes compartidos del panel
├── components/site/         Secciones visuales compartidas
├── features/
│   ├── admin/               Vista y operaciones administrativas
│   ├── student/             Vista del alumno
│   └── teacher/             Vista del profesor
├── lib/                     Utilidades generales
├── routes/                  Rutas de TanStack Router
├── styles/                  Estilos organizados por area
└── test/                    Pruebas de componentes y rutas
```

## Seguridad

- No subir archivos `.env`, `.env.local` ni credenciales privadas.
- Mantener activas las politicas RLS de Supabase.
- Restringir operaciones segun el rol autenticado.
- Validar tanto en la interfaz como en el backend las solicitudes sensibles.

## Estado actual

La autenticacion por roles y los diferentes paneles estan implementados. Algunas vistas muestran datos reales conectados a Supabase y otras vistas sirven como modulos preparados para integrar el expediente, materiales, calificaciones o horarios completos.
