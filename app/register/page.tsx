import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";

export default function RegisterPage() {
  return (
    <AuthShell
      title="Crie sua conta"
      description="Crie sua conta na VipFitness para liberar onboarding, plano ativo e acompanhamento dos treinos."
    >
      <RegisterForm />
    </AuthShell>
  );
}
