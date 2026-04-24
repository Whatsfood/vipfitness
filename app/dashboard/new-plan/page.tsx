import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, Dumbbell, Sparkles, Target } from "lucide-react";

import { GeneratePlanCta } from "@/components/dashboard/generate-plan-cta";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getLevelOption, getObjectiveOption } from "@/lib/profile";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { toWorkoutProfile } from "@/lib/training-plan";

function formatWeight(value: number | string) {
  const parsed = typeof value === "number" ? value : Number(value);

  return `${new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 1,
    minimumFractionDigits: Number.isInteger(parsed) ? 0 : 1,
  }).format(parsed)} kg`;
}

export default async function NewPlanPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profileRow } = await supabase
    .from("profiles")
    .select("nome, idade, peso, altura, objetivo, nivel, dias_por_semana")
    .eq("id", user.id)
    .maybeSingle();

  if (!profileRow) {
    redirect("/onboarding");
  }

  const profile = toWorkoutProfile(profileRow);
  const objective = getObjectiveOption(profile.objetivo);
  const level = getLevelOption(profile.nivel);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(139,92,246,0.22),_transparent_26%),radial-gradient(circle_at_bottom_right,_rgba(79,70,229,0.16),_transparent_22%),linear-gradient(180deg,_#050505_0%,_#090909_100%)] px-4 py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/[0.05] p-6 shadow-[0_1px_0_rgba(255,255,255,0.05)_inset] backdrop-blur md:flex-row md:items-start md:justify-between">
          <div className="space-y-3">
            <Badge className="border border-violet-400/20 bg-violet-500/10 text-violet-200 hover:bg-violet-500/10">
              <Sparkles className="mr-2 h-3.5 w-3.5" />
              Plano com IA
            </Badge>
            <div className="space-y-2">
              <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Gere seu plano de treinos em 30 dias
              </h1>
              <p className="max-w-2xl text-sm leading-6 text-zinc-400">
                A IA vai usar seu perfil atual para montar uma rotina profissional, com foco no seu objetivo e na sua frequencia semanal.
              </p>
            </div>
          </div>

          <Link
            className={cn(
              buttonVariants({ variant: "outline" }),
              "border-white/10 bg-white/[0.05] text-zinc-100 hover:bg-white/[0.1] hover:text-white"
            )}
            href="/dashboard"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar ao dashboard
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Card className="border-white/10 bg-white/[0.05] shadow-[0_1px_0_rgba(255,255,255,0.05)_inset]">
            <CardHeader className="space-y-3">
              <Badge className="w-fit border border-amber-300/20 bg-amber-400/10 text-amber-200 hover:bg-amber-400/10">
                Perfil do aluno
              </Badge>
              <div>
                <CardTitle className="text-white">Resumo do seu perfil</CardTitle>
                <CardDescription className="mt-2 text-zinc-400">
                  Este e o contexto que sera enviado para a OpenAI agir como personal trainer profissional.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <ProfileInfoCard
                icon={<Target className="h-4 w-4 text-amber-200" />}
                label="Objetivo"
                value={objective ? `${objective.emoji} ${objective.title}` : profile.objetivo}
              />
              <ProfileInfoCard
                icon={<Dumbbell className="h-4 w-4 text-zinc-100" />}
                label="Nivel"
                value={level ? `${level.emoji} ${level.title}` : profile.nivel}
              />
              <ProfileInfoCard
                icon={<CalendarDays className="h-4 w-4 text-violet-200" />}
                label="Frequencia"
                value={`${profile.diasPorSemana} dias por semana`}
              />
              <ProfileInfoCard
                icon={<Sparkles className="h-4 w-4 text-zinc-100" />}
                label="Base fisica"
                value={`${profile.altura} cm • ${formatWeight(profile.peso)}`}
                description={`${profile.idade} anos • ${profile.nome}`}
              />
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card className="border-white/10 bg-white/[0.05] shadow-[0_1px_0_rgba(255,255,255,0.05)_inset]">
              <CardHeader>
                <CardTitle className="text-white">O que sera gerado</CardTitle>
                <CardDescription className="text-zinc-400">
                  Um plano completo, com uma semana de treinos diferentes para repetir e evoluir ao longo de 30 dias.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm leading-6 text-zinc-300">
                <p>Treinos adaptados ao seu objetivo e ao seu nivel.</p>
                <p>5 a 7 exercicios por treino, com aquecimento em primeiro lugar.</p>
                <p>Dica do dia, series, repeticoes, descanso e dica de execucao em cada exercicio.</p>
              </CardContent>
            </Card>

            <GeneratePlanCta profile={profile} />
          </div>
        </div>
      </div>
    </main>
  );
}

type ProfileInfoCardProps = {
  description?: string;
  icon: ReactNode;
  label: string;
  value: string;
};

function ProfileInfoCard({ description, icon, label, value }: ProfileInfoCardProps) {
  return (
    <div className="rounded-3xl border border-white/10 bg-black/20 p-4">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05]">
        {icon}
      </div>
      <p className="text-xs uppercase tracking-[0.24em] text-zinc-500">{label}</p>
      <p className="mt-2 text-base font-medium text-white">{value}</p>
      {description ? <p className="mt-1 text-sm text-zinc-400">{description}</p> : null}
    </div>
  );
}
