import { z } from "zod";

import { getLevelOption, getObjectiveOption } from "@/lib/profile";

export const workoutProfileSchema = z.object({
  nome: z.string().trim().min(1),
  idade: z.number().int().min(13).max(120),
  peso: z.number().positive(),
  altura: z.number().int().positive(),
  objetivo: z.enum(["emagrecer", "ganhar massa", "condicionamento"]),
  nivel: z.enum(["iniciante", "intermediario", "avancado"]),
  diasPorSemana: z.number().int().min(2).max(6),
});

export type WorkoutProfile = z.infer<typeof workoutProfileSchema>;

export const workoutExerciseSchema = z.object({
  nome: z.string().trim().min(1),
  series: z.string().trim().min(1),
  repeticoes: z.string().trim().min(1),
  descanso: z.string().trim().min(1),
  dicaExecucao: z.string().trim().min(1),
  aquecimento: z.boolean(),
});

export const workoutDaySchema = z
  .object({
    diaOrdem: z.number().int().min(1).max(7),
    titulo: z.string().trim().min(1),
    foco: z.string().trim().min(1),
    dicaDoDia: z.string().trim().min(1),
    exercicios: z.array(workoutExerciseSchema).min(5).max(7),
  })
  .superRefine((value, ctx) => {
    if (!value.exercicios[0]?.aquecimento) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "O primeiro exercicio precisa ser o aquecimento.",
        path: ["exercicios", 0, "aquecimento"],
      });
    }
  });

export const storedWorkoutDaysSchema = z.array(workoutDaySchema).min(1).max(7);

export const generatedTrainingPlanSchema = z.object({
  titulo: z.string().trim().min(5).max(120),
  descricao: z.string().trim().min(20).max(600),
  duracaoDias: z.literal(30),
  treinos: z.array(workoutDaySchema).min(2).max(6),
});

export type GeneratedTrainingPlan = z.infer<typeof generatedTrainingPlanSchema>;
export type WorkoutExercise = z.infer<typeof workoutExerciseSchema>;
export type WorkoutDay = z.infer<typeof workoutDaySchema>;
export type StoredWorkoutDays = z.infer<typeof storedWorkoutDaysSchema>;

export function validateGeneratedTrainingPlan(
  plan: unknown,
  profile: WorkoutProfile
): GeneratedTrainingPlan {
  const parsedPlan = generatedTrainingPlanSchema.parse(plan);

  if (parsedPlan.treinos.length !== profile.diasPorSemana) {
    throw new Error("A IA retornou uma quantidade de treinos diferente da frequencia do aluno.");
  }

  const uniqueDayOrders = new Set(parsedPlan.treinos.map((workout) => workout.diaOrdem));

  if (uniqueDayOrders.size !== parsedPlan.treinos.length) {
    throw new Error("A IA retornou dias repetidos no plano.");
  }

  return parsedPlan;
}

export function serializeProfileForPrompt(profile: WorkoutProfile) {
  const objective = getObjectiveOption(profile.objetivo);
  const level = getLevelOption(profile.nivel);

  return JSON.stringify(
    {
      nome: profile.nome,
      idade: profile.idade,
      pesoKg: profile.peso,
      alturaCm: profile.altura,
      objetivo: objective?.title ?? profile.objetivo,
      nivel: level?.title ?? profile.nivel,
      diasPorSemana: profile.diasPorSemana,
    },
    null,
    2
  );
}

export function toWorkoutProfile(input: {
  nome: string;
  idade: number;
  peso: number | string;
  altura: number;
  objetivo: "emagrecer" | "ganhar massa" | "condicionamento";
  nivel: "iniciante" | "intermediario" | "avancado";
  dias_por_semana: number;
}): WorkoutProfile {
  return workoutProfileSchema.parse({
    nome: input.nome,
    idade: input.idade,
    peso: typeof input.peso === "number" ? input.peso : Number(input.peso),
    altura: input.altura,
    objetivo: input.objetivo,
    nivel: input.nivel,
    diasPorSemana: input.dias_por_semana,
  });
}

function getLocalDay(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function parsePlanDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);

  return new Date(year, month - 1, day);
}

export function getCurrentPlanDay(dataInicio: string | null, duracaoDias: number, today = new Date()) {
  if (!dataInicio) {
    return 1;
  }

  const startDate = getLocalDay(parsePlanDate(dataInicio));
  const currentDate = getLocalDay(today);
  const diffInMs = currentDate.getTime() - startDate.getTime();
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInDays < 0) {
    return 1;
  }

  return Math.min(duracaoDias, diffInDays + 1);
}

export function getCompletionPercentage(completedDays: number, totalDays: number) {
  if (totalDays <= 0) {
    return 0;
  }

  return Math.round((completedDays / totalDays) * 100);
}

export function getDashboardMotivation(completionPercentage: number) {
  if (completionPercentage > 50) {
    return "Você tá voando!";
  }

  if (completionPercentage < 25) {
    return "Bora manter o ritmo!";
  }

  return "Seu progresso está ganhando força.";
}

export function parseStoredWorkoutDays(value: unknown) {
  return storedWorkoutDaysSchema.parse(value);
}

export function getWorkoutForPlanDay(workouts: StoredWorkoutDays, planDay: number) {
  const sortedWorkouts = [...workouts].sort((firstWorkout, secondWorkout) => firstWorkout.diaOrdem - secondWorkout.diaOrdem);

  return sortedWorkouts[(planDay - 1) % sortedWorkouts.length];
}
