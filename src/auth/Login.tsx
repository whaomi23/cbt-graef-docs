import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Backpack,
  BarChart3,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  LogIn,
  Mail,
  PencilLine,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import logo from "@/assets/image.png";
import { IconBadge } from "@/components/site/Section";
import { signIn, signOut, signUp, type AuthRole } from "./auth";

const ADMIN_EMAIL = "mixtal0landa8@gmail.com";

const ROLE_OPTIONS = [
  { label: "Administrador", value: "admin", className: "admin", icon: ShieldCheck },
  { label: "Profesor", value: "profesor", className: "teacher", icon: UserRound },
  { label: "Alumno", value: "alumno", className: "student", icon: GraduationCap },
] as const;

const ROLE_LABELS: Record<AuthRole, string> = {
  admin: "Administrador",
  profesor: "Profesor",
  alumno: "Alumno",
};

const VISUAL_SLIDES = [
  {
    title: "Recursos para aprender",
    text: "Libros y documentos académicos siempre a tu alcance.",
    icon: BookOpen,
    tone: "mint",
  },
  {
    title: "Organización escolar",
    text: "Mantén tus grupos, actividades y materiales en orden.",
    icon: Backpack,
    tone: "amber",
  },
  {
    title: "Ideas que dejan huella",
    text: "Planea, escribe y acompaña cada aprendizaje.",
    icon: PencilLine,
    tone: "signal",
  },
] as const;

const ORBIT_ICONS = [
  { icon: BookOpen, color: "red" },
  { icon: Backpack, color: "blue" },
  { icon: PencilLine, color: "green" },
] as const;

function getAuthErrorMessage(error: unknown) {
  if (!(error instanceof Error)) {
    return "No se pudo completar la solicitud. Inténtalo de nuevo.";
  }

  const message = error.message.toLowerCase();
  if (message.includes("invalid login credentials")) {
    return "Correo o contraseña incorrectos. Si aún no tienes cuenta, regístrate primero.";
  }
  if (message.includes("email not confirmed")) {
    return "Confirma tu correo electrónico antes de iniciar sesión.";
  }

  return error.message;
}

export function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [role, setRole] = useState<AuthRole>("admin");
  const [visualIndex, setVisualIndex] = useState(0);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setVisualIndex((current) => (current + 1) % VISUAL_SLIDES.length);
    }, 4200);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    const roleIndex = role === "admin" ? 0 : role === "profesor" ? 1 : 2;
    setVisualIndex(roleIndex);
  }, [role]);

  const switchLink =
    mode === "login" ? "¿No tienes cuenta? Regístrate" : "¿Ya tienes una cuenta? Inicia sesión";

  const handleSwitchLink = () => {
    setError("");
    setNotice("");
    if (mode === "login") {
      setRole((current) => (current === "admin" ? "alumno" : current));
      setMode("register");
    } else {
      setMode("login");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");

    if (mode === "register" && !name.trim()) {
      setError("Ingresa tu nombre completo.");
      return;
    }
    if (!email.trim() || !password) {
      setError("Ingresa tu correo y contraseña.");
      return;
    }
    if (mode === "register" && password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    try {
      if (mode === "login") {
        const profile = await signIn(normalizedEmail, password);
        if (profile.role !== role) {
          await signOut();
          throw new Error(`Esta cuenta tiene el rol ${ROLE_LABELS[profile.role]}.`);
        }
        void navigate({ to: "/" });
        return;
      }

      if (normalizedEmail === ADMIN_EMAIL) {
        throw new Error("La cuenta administradora se crea desde una invitación de Supabase.");
      }
      if (role === "admin") {
        throw new Error("El registro público solo permite cuentas de profesor o alumno.");
      }

      const result = await signUp(normalizedEmail, password, name.trim(), role);
      if (result.confirmationRequired) {
        setNotice("Cuenta creada. Revisa tu correo para confirmar el registro.");
        return;
      }
      if (result.profile.role !== role) {
        await signOut();
        throw new Error("El rol de la cuenta no coincide con el seleccionado.");
      }

      void navigate({ to: "/" });
    } catch (submitError) {
      setError(getAuthErrorMessage(submitError));
    }
  };

  return (
    <main className="login-page single-login">
      <div className="login-bg-grid" aria-hidden="true" />
      <section className="auth-visual" aria-label="Presentación dinámica CBT Graef Docs">
        {VISUAL_SLIDES.map((slide, index) => {
          const VisualIcon = slide.icon;
          return (
            <article
              className={`auth-visual-slide ${visualIndex === index ? "active" : ""}`}
              key={slide.title}
              aria-hidden={visualIndex !== index}
            >
              <div className="auth-visual-orbit" aria-hidden="true">
                {ORBIT_ICONS.map(({ icon: OrbitIcon, color }) => (
                  <IconBadge
                    key={color}
                    tone="neutral"
                    size="sm"
                    className={`auth-orbit-icon auth-orbit-icon--${color}`}
                  >
                    <OrbitIcon aria-hidden="true" />
                  </IconBadge>
                ))}
              </div>
              <div className="auth-visual-logo">
                <img src={logo} alt="" />
              </div>
              <IconBadge tone={slide.tone} size="lg" className="auth-visual-icon">
                <VisualIcon aria-hidden="true" />
              </IconBadge>
              <h2>{slide.title}</h2>
              <p>{slide.text}</p>
              <div
                className="auth-visual-metrics"
                role="group"
                aria-label="Beneficios de la plataforma"
              >
                <div className="auth-visual-metric--security">
                  <ShieldCheck aria-hidden="true" />
                  <span>Seguro</span>
                  <small>Acceso protegido</small>
                </div>
                <div className="auth-visual-metric--reports">
                  <BarChart3 aria-hidden="true" />
                  <span>Reportes</span>
                  <small>Información clara</small>
                </div>
                <div className="auth-visual-metric--academic">
                  <GraduationCap aria-hidden="true" />
                  <span>Académico</span>
                  <small>Recursos escolares</small>
                </div>
              </div>
            </article>
          );
        })}
        <div className="auth-visual-dots" aria-label="Elegir imagen">
          {VISUAL_SLIDES.map((slide, index) => (
            <button
              type="button"
              key={slide.title}
              className={visualIndex === index ? "active" : ""}
              aria-label={`Mostrar ${slide.title}`}
              onClick={() => setVisualIndex(index)}
            />
          ))}
        </div>
      </section>
      <section className="login-form-section">
        <div className={`auth-card ${mode === "register" ? "register-mode" : ""}`}>
          <div className="login-card-logo">
            <img src={logo} alt="" />
            <div>
              <strong>CBT</strong>
              <span>Graef Docs</span>
            </div>
          </div>

          <div className="login-security-note">
            <ShieldCheck aria-hidden="true" />
            <span>Portal académico seguro</span>
          </div>

          <div className="login-heading">
            <h1>{mode === "login" ? "Iniciar sesión" : "Crear cuenta"}</h1>
            <p>
              {mode === "login"
                ? "Accede al sistema académico"
                : "Registra tus datos para comenzar"}
            </p>
          </div>

          <div className="role-selector" role="radiogroup" aria-label="Tipo de usuario">
            {ROLE_OPTIONS.filter((item) => mode === "login" || item.value !== "admin").map(
              (item) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={role === item.value}
                  className={`role-${item.className} ${role === item.value ? "active" : ""}`}
                  key={item.value}
                  onClick={() => setRole(item.value)}
                >
                  <item.icon aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              ),
            )}
          </div>

          <form onSubmit={handleSubmit}>
            {mode === "register" && (
              <label>
                <span>Nombre completo</span>
                <div className="login-input">
                  <UserRound aria-hidden="true" />
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    type="text"
                    placeholder="Nombre completo"
                    autoComplete="name"
                    required
                  />
                </div>
              </label>
            )}

            <label>
              <span>Correo electrónico</span>
              <div className="login-input">
                <Mail aria-hidden="true" />
                <input
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  type="email"
                  placeholder="correo@ejemplo.com"
                  autoComplete="email"
                  required
                />
              </div>
            </label>

            <label>
              <span>Contraseña</span>
              <div className="login-input">
                <LockKeyhole aria-hidden="true" />
                <input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  type={showPassword ? "text" : "password"}
                  placeholder="Contraseña"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  minLength={mode === "register" ? 8 : undefined}
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>

            {mode === "register" && (
              <label>
                <span>Confirmar contraseña</span>
                <div className="login-input">
                  <LockKeyhole aria-hidden="true" />
                  <input
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    type={showPassword ? "text" : "password"}
                    placeholder="Repite la contraseña"
                    autoComplete="new-password"
                    required
                  />
                </div>
              </label>
            )}

            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className="login-success" role="status">
                {notice}
              </p>
            )}

            <button type="submit" className="login-submit">
              <LogIn aria-hidden="true" />
              <span>{mode === "login" ? "Entrar" : "Crear cuenta"}</span>
            </button>
          </form>

          <button type="button" className="auth-switch-link" onClick={handleSwitchLink}>
            {switchLink}
          </button>

          <div className="auth-footer">CBT Graef - Jaltenco</div>
        </div>
      </section>
    </main>
  );
}
