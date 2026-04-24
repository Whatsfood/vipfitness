"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentPlanDay, getWorkoutForPlanDay, parseStoredWorkoutDays } from "@/lib/training-plan";

export type CompleteWorkoutState = {
  message?: string;
  status: "error" | "idle" | "success";
};

export async function completeWorkoutAction(
  previousState: CompleteWorkoutState
): Promise<CompleteWorkoutState> {
  void previousState;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: plan, error: planError } = await supabase
    .from("plans")
    .select("id, duracao_dias, data_inicio, treinos")
    .eq("user_id", user.id)
    .eq("ativo", true)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (planError) {
    console.error("Erro ao buscar plano ativo para concluir treino:", planError);

    return {
      message: "Nao foi possivel localizar seu plano atual.",
      status: "error",
    };
  }

  if (!plan) {
    redirect("/dashboard/new-plan");
  }

  const planDay = getCurrentPlanDay(plan.data_inicio, plan.duracao_dias);
  const workouts = parseStoredWorkoutDays(plan.treinos);
  const workoutForToday = getWorkoutForPlanDay(workouts, planDay);

  const { data: existingCheckin, error: existingCheckinError } = await supabase
    .from("checkins")
    .select("id")
    .eq("user_id", user.id)
    .eq("plan_id", plan.id)
    .eq("numero_dia", planDay)
    .maybeSingle();

  if (existingCheckinError) {
    console.error("Erro ao verificar check-in existente:", existingCheckinError);

    return {
      message: "Nao foi possivel validar o treino de hoje.",
      status: "error",
    };
  }

  if (!existingCheckin) {
    const { error } = await supabase.from("checkins").insert({
      checkin_day: getTodayDateValue(),
      numero_dia: planDay,
      plan_id: plan.id,
      treino_realizado: workoutForToday.titulo,
      user_id: user.id,
    });

    if (error) {
      console.error("Erro ao concluir treino:", error);

      return {
        message: "Nao foi possivel concluir o treino de hoje.",
        status: "error",
      };
    }
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/workout");

  return {
    message: "Treino concluido com sucesso.",
    status: "success",
  };
}

function getTodayDateValue(today = new Date()) {
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}
