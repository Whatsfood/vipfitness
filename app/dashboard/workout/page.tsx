import type { ReactNode } from "react";

import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, MoonStar, Repeat2 } from "lucide-react";

import { WorkoutSession } from "@/components/dashboard/workout-session";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { type WorkoutDay, getCurrentPlanDay, getWorkoutForPlanDay, parseStoredWorkoutDays } from "@/lib/training-plan";
import { cn } from "@/lib/utils";

export default async function WorkoutPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase.from("profiles").select("nome").eq("id", user.id).maybeSingle();

  if (!profile) {
    redirect("/onboarding");
  }

  const { data: activePlan } = await supabase
    .from("plans")
    .select("id, titulo, descricao, duracao_dias, data_inicio, treinos")
    .eq("user_id", user.id)
    .eq("ativo", true)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!activePlan) {
    redirect("/dashboard/new-plan");
  }

  const workouts = parseStoredWorkoutDays(activePlan.treinos);
  const currentDay = getCurrentPlanDay(activePlan.data_inicio, activePlan.duracao_dias);
  const todayWorkout = getWorkoutForPlanDay(workouts, currentDay);
  const workoutCycleDay = ((currentDay - 1) % workouts.length) + 1;

  const { data: todayCheckins } = await supabase
    .from("checkins")
    .select("id")
    .eq("user_id", user.id)
    .eq("plan_id", activePlan.id)
    .eq("numero_dia", currentDay)
    .limit(1);

  const completedToday = (todayCheckins?.length ?? 0) > 0;

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(139,92,246,0.2),_transparent_25%),linear-gradient(180deg,_#050505_0%,_#0a0a0a_100%)] px-4 py-6 sm:py-8">
      <div className="mx-auto max-w-3xl space-y-4">
        <section className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-6 shadow-[0_1px_0_rgba(255,255,255,0.05)_inset] backdrop-blur-xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-3">
              <Badge className="border border-violet-400/20 bg-violet-500/10 text-violet-200 hover:bg-violet-500/10">
                Treino de hoje
              </Badge>
              <div className="space-y-2">
                <h1 className="text-3xl font-semibold tracking-tight text-white">
                  {completedToday
                    ? "Você já treinou hoje! Descanse e volte amanhã 🧘‍♀️"
                    : `${profile.nome}, hoje e dia de ${todayWorkout.titulo.toLowerCase()}`}
                </h1>
                <p className="max-w-2xl text-sm leading-6 text-zinc-400">
                  {completedToday
                    ? "Seu check-in ja foi registrado. Agora o foco e recuperar bem, hidratar e voltar com energia no proximo treino."
                    : "Seu treino foi montado em ciclo automatico com base no plano atual. Marque os exercicios conforme executa para liberar a conclusao."}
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
        </section>

        {completedToday ? (
          <CompletedTodayCard
            currentDay={currentDay}
            planTitle={activePlan.titulo}
            totalCycleWorkouts={workouts.length}
            totalDays={activePlan.duracao_dias}
            workout={todayWorkout}
            workoutCycleDay={workoutCycleDay}
          />
        ) : (
          <WorkoutSession
            currentDay={currentDay}
            planTitle={activePlan.titulo}
            totalCycleWorkouts={workouts.length}
            totalDays={activePlan.duracao_dias}
            workout={todayWorkout}
            workoutCycleDay={workoutCycleDay}
          />
        )}
      </div>
    </main>
  );
}

function CompletedTodayCard({
  currentDay,
  planTitle,
  totalCycleWorkouts,
  totalDays,
  workout,
  workoutCycleDay,
}: {
  currentDay: number;
  planTitle: string;
  totalCycleWorkouts: number;
  totalDays: number;
  workout: WorkoutDay;
  workoutCycleDay: number;
}) {
  return (
    <Card className="border-white/10 bg-white/[0.05] shadow-[0_1px_0_rgba(255,255,255,0.05)_inset]">
      <CardHeader className="space-y-3">
        <Badge className="w-fit border border-emerald-400/20 bg-emerald-500/10 text-emerald-100 hover:bg-emerald-500/10">
          Treino concluido
        </Badge>
        <div>
          <CardTitle className="text-white">{workout.titulo}</CardTitle>
          <CardDescription className="mt-2 text-zinc-400">
            {workout.foco} • Dia {currentDay} de {totalDays}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-[1.75rem] border border-emerald-400/20 bg-emerald-500/10 p-4 text-sm leading-6 text-emerald-100">
          Seu treino de hoje ja foi registrado com sucesso. Agora e recuperar bem e seguir firme no plano.
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <SummaryCard
            icon={<CalendarDays className="h-4 w-4 text-violet-200" />}
            label="Plano"
            value={planTitle}
          />
          <SummaryCard
            icon={<Repeat2 className="h-4 w-4 text-amber-200" />}
            label="Ciclo"
            value={`Treino ${workoutCycleDay} de ${totalCycleWorkouts}`}
          />
          <SummaryCard
            icon={<MoonStar className="h-4 w-4 text-emerald-200" />}
            label="Status"
            value="Hora de descansar"
          />
        </div>

        <div className="rounded-[1.75rem] border border-violet-400/20 bg-violet-500/10 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-violet-200/80">Dica do dia</p>
          <p className="mt-2 text-sm leading-6 text-violet-50">{workout.dicaDoDia}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function SummaryCard({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[1.5rem] border border-white/10 bg-black/20 p-4">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05]">
        {icon}
      </div>
      <p className="text-xs uppercase tracking-[0.24em] text-zinc-500">{label}</p>
      <p className="mt-2 text-base font-medium leading-6 text-white">{value}</p>
    </div>
  );
}
