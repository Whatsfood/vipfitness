import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  return (
    <AuthShell
      title="Entre na sua conta"
      description="Acesse a VipFitness, acompanhe sua evolucao e volte para o treino com identidade premium."
    >
      <LoginForm />
    </AuthShell>
  );
}
