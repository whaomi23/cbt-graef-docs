import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import loaderLogo from "@/assets/loader-logo.jpg";
import { AdminDashboard } from "@/features/admin/AdminDashboard";
import { TeacherDashboard } from "@/features/teacher/TeacherDashboard";
import { StudentDashboard } from "@/features/student/StudentDashboard";
import { getCurrentProfile, signOut, type AuthProfile } from "@/auth/auth";

const TITLE = "CBT Graef Docs";
const DESCRIPTION = "Sistema de gestión documental y académica para CBT Graef.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      try {
        const currentProfile = await getCurrentProfile();
        if (!currentProfile) {
          void navigate({ to: "/login", replace: true });
          return;
        }
        if (active) setProfile(currentProfile);
      } catch (error) {
        console.error("No se pudo verificar la sesión de Supabase.", error);
        if (active) void navigate({ to: "/login", replace: true });
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    void verifySession();
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleSignOut = async () => {
    try {
      await signOut();
      void navigate({ to: "/login", replace: true });
    } catch (error) {
      console.error("No se pudo cerrar la sesión de Supabase.", error);
      window.alert("No se pudo cerrar la sesión. Inténtalo de nuevo.");
    }
  };

  if (authLoading) {
    return (
      <div className="auth-loader-screen" role="status" aria-label="Cargando">
        <div className="auth-loader-card">
          <div className="auth-loader-emblem">
            <span className="auth-loader-ring" aria-hidden="true" />
            <img src={loaderLogo} alt="" className="auth-loader-image" />
          </div>
          <span className="auth-loader-bars" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </div>
      </div>
    );
  }
  if (!profile) return null;

  if (profile.role === "admin") {
    return <AdminDashboard profile={profile} onSignOut={() => void handleSignOut()} />;
  }
  if (profile.role === "profesor") {
    return <TeacherDashboard profile={profile} onSignOut={() => void handleSignOut()} />;
  }
  return <StudentDashboard profile={profile} onSignOut={() => void handleSignOut()} />;
}
