"use client";

import type { ReactNode } from "react";
import { useActionState, useEffect, useState } from "react";
import { Check, Clock3, Flame, Repeat2, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  completeWorkoutAction,
  type CompleteWorkoutState,
} from "@/app/dashboard/workout/actions";
import { CompleteWorkoutButton } from "@/components/dashboard/complete-workout-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { WorkoutDay } from "@/lib/training-plan";
import { cn } from "@/lib/utils";

type WorkoutSessionProps = {
  currentDay: number;
  planTitle: string;
  totalCycleWorkouts: number;
  totalDays: number;
  workout: WorkoutDay;
  workoutCycleDay: number;
};

export function WorkoutSession({
  currentDay,
  planTitle,
  totalCycleWorkouts,
  totalDays,
  workout,
  workoutCycleDay,
}: WorkoutSessionProps) {
  const router = useRouter();
  const [checkedExercises, setCheckedExercises] = useState<Set<number>>(new Set());
  const [submitState, submitAction] = useActionState(completeWorkoutAction, initialCompleteWorkoutState);
  const totalExercises = workout.exercicios.length;
  const completedExercises = checkedExercises.size;
  const allExercisesChecked = completedExercises === totalExercises;
  const progressPercentage = Math.round((completedExercises / totalExercises) * 100);
  const celebrating = submitState.status === "success";

  useEffect(() => {
    if (!celebrating) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      router.replace("/dashboard");
    }, 2000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [celebrating, router]);

  function toggleExercise(index: number) {
    if (celebrating) {
      return;
    }

    setCheckedExercises((currentExercises) => {
      const nextExercises = new Set(currentExercises);

      if (nextExercises.has(index)) {
        nextExercises.delete(index);
      } else {
        nextExercises.add(index);
      }

      return nextExercises;
    });
  }

  return (
    <div className="space-y-4 pb-36">
      <section className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-5 shadow-[0_1px_0_rgba(255,255,255,0.05)_inset] backdrop-blur-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <Badge className="border border-violet-400/20 bg-violet-500/10 text-violet-200 hover:bg-violet-500/10">
              Sessao de hoje
            </Badge>
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              {completedExercises} de {totalExercises} exercicios
            </h2>
            <p className="text-sm leading-6 text-zinc-400">
              Marque cada exercicio conforme avanca. O check-in so libera quando tudo estiver concluido.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-black/30 px-4 py-3 text-right">
            <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">Ciclo</p>
            <p className="mt-1 text-sm font-semibold text-white">
              Treino {workoutCycleDay} de {totalCycleWorkouts}
            </p>
          </div>
        </div>

        <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[linear-gradient(90deg,rgba(109,40,217,0.95),rgba(168,85,247,0.98),rgba(79,70,229,0.92))] transition-all duration-300"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <SessionInfo label="Plano" value={planTitle} />
          <SessionInfo label="Hoje" value={`Dia ${currentDay} de ${totalDays}`} />
        </div>

        <div className="mt-4 rounded-[1.75rem] border border-violet-400/20 bg-violet-500/10 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-violet-200/80">Dica do dia</p>
          <p className="mt-2 text-sm leading-6 text-violet-50">{workout.dicaDoDia}</p>
        </div>
      </section>

      <section className="space-y-3">
        {workout.exercicios.map((exercise, index) => {
          const checked = checkedExercises.has(index);

          return (
            <label
              key={`${exercise.nome}-${index}`}
              className={cn(
                "block cursor-pointer rounded-[1.75rem] border p-4 transition-all duration-300 active:scale-[0.99]",
                checked
                  ? "border-emerald-400/20 bg-emerald-500/10 shadow-[0_0_0_1px_rgba(74,222,128,0.08)]"
                  : "border-white/10 bg-white/[0.05]"
              )}
            >
              <input
                checked={checked}
                className="sr-only"
                onChange={() => toggleExercise(index)}
                type="checkbox"
              />

              <div className="flex items-start gap-4">
                <span
                  className={cn(
                    "mt-1 flex size-10 shrink-0 items-center justify-center rounded-2xl border transition-all",
                    checked
                      ? "border-emerald-400/30 bg-emerald-500 text-white"
                      : "border-white/10 bg-white/[0.04] text-transparent"
                  )}
                >
                  <Check className="h-5 w-5" />
                </span>

                <div className="min-w-0 flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {exercise.aquecimento ? (
                      <Badge className="border border-amber-300/20 bg-amber-400/10 text-amber-200 hover:bg-amber-400/10">
                        Aquecimento
                      </Badge>
                    ) : (
                      <Badge className="border border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/[0.05]">
                        Exercicio {index + 1}
                      </Badge>
                    )}

                    <h3
                      className={cn(
                        "text-lg font-semibold text-white transition-all",
                        checked && "line-through opacity-55"
                      )}
                    >
                      {exercise.nome}
                    </h3>
                  </div>

                  <div className={cn("grid gap-2 sm:grid-cols-3", checked && "opacity-55")}>
                    <ExerciseMeta
                      icon={<Repeat2 className="h-4 w-4 text-violet-200" />}
                      label="Series"
                      value={exercise.series}
                    />
                    <ExerciseMeta
                      icon={<Flame className="h-4 w-4 text-amber-200" />}
                      label="Repeticoes"
                      value={exercise.repeticoes}
                    />
                    <ExerciseMeta
                      icon={<Clock3 className="h-4 w-4 text-zinc-200" />}
                      label="Descanso"
                      value={exercise.descanso}
                    />
                  </div>

                  <div
                    className={cn(
                      "rounded-3xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-zinc-300 transition-all",
                      checked && "opacity-45"
                    )}
                  >
                    <p className="mb-1 flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-zinc-500">
                      <Sparkles className="h-3.5 w-3.5 text-violet-200" />
                      Dica de execucao
                    </p>
                    <p className={cn(checked && "line-through")}>{exercise.dicaExecucao}</p>
                  </div>
                </div>
              </div>
            </label>
          );
        })}
      </section>

      <form
        action={submitAction}
        className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]"
      >
        <div className="mx-auto max-w-3xl rounded-[1.75rem] border border-white/10 bg-black/80 p-4 shadow-[0_-10px_40px_rgba(0,0,0,0.28)] backdrop-blur-xl">
          {submitState.status === "error" ? (
            <p className="mb-3 rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
              {submitState.message}
            </p>
          ) : null}

          <div className="mb-3 flex items-center justify-between gap-3 text-sm">
            <span className="text-zinc-300">
              {completedExercises} de {totalExercises} exercicios
            </span>
            <span className={cn("font-medium", allExercisesChecked ? "text-emerald-200" : "text-zinc-500")}>
              {allExercisesChecked ? "Tudo pronto para concluir" : "Marque tudo para liberar o check-in"}
            </span>
          </div>

          <CompleteWorkoutButton
            disabled={!allExercisesChecked || celebrating}
            lockedLabel="Marque todos os exercicios"
            pendingLabel="Salvando seu check-in..."
            readyLabel="Concluir treino"
          />
        </div>
      </form>

      {celebrating ? <CelebrationOverlay /> : null}
    </div>
  );
}

const initialCompleteWorkoutState: CompleteWorkoutState = {
  status: "idle",
};

function SessionInfo({ label, value }: { label: string; value: string }) {
  return (
    <Card className="border-white/10 bg-black/25 shadow-none">
      <CardContent className="p-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-500">{label}</p>
        <p className="mt-2 text-sm font-medium leading-6 text-white">{value}</p>
      </CardContent>
    </Card>
  );
}

function ExerciseMeta({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2">
      {icon}
      <div>
        <p className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">{label}</p>
        <p className="text-sm text-white">{value}</p>
      </div>
    </div>
  );
}

function CelebrationOverlay() {
  const confettiColors = [
    "bg-amber-300",
    "bg-violet-300",
    "bg-emerald-300",
    "bg-white",
    "bg-fuchsia-300",
    "bg-sky-300",
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 px-6 backdrop-blur-md">
      <div className="relative w-full max-w-sm overflow-hidden rounded-[2rem] border border-white/10 bg-[#121212] p-8 text-center shadow-[0_20px_80px_rgba(0,0,0,0.45)]">
        <div className="pointer-events-none absolute inset-x-0 top-5 flex justify-center gap-2">
          {Array.from({ length: 10 }, (_, index) => (
            <span
              key={index}
              className={cn(
                "block h-3 w-3 rounded-full animate-bounce",
                confettiColors[index % confettiColors.length]
              )}
              style={{ animationDelay: `${index * 80}ms` }}
            />
          ))}
        </div>

        <div className="relative z-10">
          <div className="mx-auto flex size-20 items-center justify-center rounded-full border border-amber-300/20 bg-amber-400/10 text-5xl shadow-[0_0_40px_rgba(250,204,21,0.16)]">
            🏆
          </div>
          <h3 className="mt-5 text-2xl font-semibold text-white">Treino concluido!</h3>
          <p className="mt-2 text-sm leading-6 text-zinc-300">
            Parabens. Seu check-in foi salvo e voce vai voltar ao dashboard em instantes.
          </p>
        </div>
      </div>
    </div>
  );
}
