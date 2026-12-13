import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type AuthRole = "admin" | "profesor" | "alumno";
export type SelfSignupRole = Exclude<AuthRole, "admin">;

export type AuthProfile = {
  email: string;
  fullName: string;
  role: AuthRole;
};

type SignUpResult =
  | { confirmationRequired: true }
  | { confirmationRequired: false; profile: AuthProfile };

let client: SupabaseClient | null = null;

export function getSupabaseClient() {
  const url = import.meta.env["VITE_SUPABASE_URL"];
  const publishableKey = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];

  if (!url || !publishableKey) {
    throw new Error("Falta configurar la URL y la clave pública de Supabase.");
  }

  if (!client) {
    client = createClient(url, publishableKey);
  }

  return client;
}

export function isAuthRole(value: unknown): value is AuthRole {
  return value === "admin" || value === "profesor" || value === "alumno";
}

export async function getCurrentProfile(): Promise<AuthProfile | null> {
  const supabase = getSupabaseClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError?.name === "AuthSessionMissingError") return null;
  if (userError) throw userError;
  if (!user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("email, full_name, role")
    .eq("id", user.id)
    .single();

  if (profileError) throw profileError;
  if (!isAuthRole(profile.role)) {
    throw new Error("El perfil de Supabase tiene un rol no válido.");
  }

  return {
    email: profile.email,
    fullName: profile.full_name,
    role: profile.role,
  };
}

export async function signIn(email: string, password: string) {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) throw error;

  try {
    const profile = await getCurrentProfile();
    if (!profile) throw new Error("No se encontró el perfil de esta cuenta.");
    return profile;
  } catch (error) {
    await supabase.auth.signOut();
    throw error;
  }
}

export async function signUp(
  email: string,
  password: string,
  fullName: string,
  role: SelfSignupRole,
): Promise<SignUpResult> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, role } },
  });

  if (error) throw error;
  if (!data.session) return { confirmationRequired: true };

  try {
    const profile = await getCurrentProfile();
    if (!profile) throw new Error("No se encontró el perfil de esta cuenta.");
    return { confirmationRequired: false, profile };
  } catch (error) {
    await supabase.auth.signOut();
    throw error;
  }
}

export async function signOut() {
  const { error } = await getSupabaseClient().auth.signOut();
  if (error) throw error;
}
