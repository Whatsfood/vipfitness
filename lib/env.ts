function getRequiredServerEnv(name: "SUPABASE_SERVICE_ROLE_KEY" | "OPENAI_API_KEY"): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
}

export function getSupabaseUrl(): string {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!value) {
    throw new Error("Missing environment variable: NEXT_PUBLIC_SUPABASE_URL");
  }

  return value;
}

export function getSupabasePublishableKey(): string {
  const value =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!value) {
    throw new Error(
      "Missing environment variable: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY or NEXT_PUBLIC_SUPABASE_ANON_KEY"
    );
  }

  return value;
}

export function getSupabaseServiceRoleKey(): string {
  return getRequiredServerEnv("SUPABASE_SERVICE_ROLE_KEY");
}

export function getOpenAIApiKey(): string {
  return getRequiredServerEnv("OPENAI_API_KEY");
}
