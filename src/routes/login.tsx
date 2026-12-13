import { createFileRoute } from "@tanstack/react-router";
import { Login } from "@/auth/Login";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Iniciar sesión | CBT Graef Docs" },
      { name: "description", content: "Acceso al sistema documental CBT Graef Docs." },
    ],
  }),
  component: Login,
});
