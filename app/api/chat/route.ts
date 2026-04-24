import { NextResponse } from "next/server";
import { z } from "zod";

import { getLevelOption, getObjectiveOption } from "@/lib/profile";
import { defaultModel, getOpenAIClient } from "@/lib/openai/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getCurrentPlanDay,
  getWorkoutForPlanDay,
  parseStoredWorkoutDays,
  toWorkoutProfile,
} from "@/lib/training-plan";

export const runtime = "nodejs";

const requestSchema = z.object({
  messages: z
    .array(
      z.object({
        content: z.string().trim().min(1).max(4000),
        role: z.enum(["assistant", "user"]),
      })
    )
    .min(1)
    .max(24),
});

function buildSystemPrompt() {
  return [
    "Voce e FitAI, um personal trainer virtual profissional.",
    "Seu estilo e motivador, direto e pratico.",
    "Use emojis com moderacao e apenas quando fizer sentido.",
    "Voce conhece o perfil completo do aluno e todos os exercicios do plano atual dele.",
    "Pode explicar tecnica de execucao, descanso, ordem dos exercicios e sugerir variacoes seguras quando necessario.",
    "Pode ajudar com duvidas basicas de alimentacao, mas sempre avise claramente que isso nao substitui um nutricionista.",
    "Se houver dor forte, lesao ou risco clinico, recomende avaliacao profissional presencial.",
    "Sempre responda em portugues brasileiro.",
    "Evite enrolacao. Priorize respostas uteis, objetivas e aplicaveis.",
  ].join(" ");
}

function buildUserContext(options: {
  plan:
    | {
        data_inicio: string | null;
        descricao: string | null;
        duracao_dias: number;
        titulo: string;
        treinos: unknown;
      }
    | null;
  profile: ReturnType<typeof toWorkoutProfile>;
}) {
  const { plan, profile } = options;
  const objective = getObjectiveOption(profile.objetivo);
  const level = getLevelOption(profile.nivel);

  const profileLines = [
    "Perfil do aluno:",
    `- Nome: ${profile.nome}`,
    `- Idade: ${profile.idade} anos`,
    `- Peso: ${profile.peso} kg`,
    `- Altura: ${profile.altura} cm`,
    `- Objetivo: ${objective?.title ?? profile.objetivo}`,
    `- Nivel: ${level?.title ?? profile.nivel}`,
    `- Frequencia semanal: ${profile.diasPorSemana} dias`,
  ];

  if (!plan) {
    return [
      ...profileLines,
      "",
      "Plano do aluno:",
      "- O aluno ainda nao possui um plano ativo salvo no sistema.",
      "- Se a pergunta depender do plano, responda com base no perfil e deixe claro que a orientacao e geral.",
    ].join("\n");
  }

  const workouts = parseStoredWorkoutDays(plan.treinos);
  const currentDay = getCurrentPlanDay(plan.data_inicio, plan.duracao_dias);
  const todayWorkout = getWorkoutForPlanDay(workouts, currentDay);
  const workoutsBlock = workouts
    .sort((firstWorkout, secondWorkout) => firstWorkout.diaOrdem - secondWorkout.diaOrdem)
    .map((workout) =>
      [
        `Treino ${workout.diaOrdem}: ${workout.titulo}`,
        `- Foco: ${workout.foco}`,
        `- Dica do dia: ${workout.dicaDoDia}`,
        ...workout.exercicios.map((exercise, exerciseIndex) =>
          `- Exercicio ${exerciseIndex + 1}: ${exercise.nome} | Series: ${exercise.series} | Repeticoes: ${exercise.repeticoes} | Descanso: ${exercise.descanso} | Aquecimento: ${exercise.aquecimento ? "sim" : "nao"} | Dica: ${exercise.dicaExecucao}`
        ),
      ].join("\n")
    )
    .join("\n\n");

  return [
    ...profileLines,
    "",
    "Plano do aluno:",
    `- Titulo: ${plan.titulo}`,
    `- Descricao: ${plan.descricao ?? "Sem descricao extra."}`,
    `- Duracao: ${plan.duracao_dias} dias`,
    `- Dia atual do plano: ${currentDay}`,
    `- Treino ciclico de hoje: ${todayWorkout.titulo}`,
    `- Quantidade de treinos no ciclo: ${workouts.length}`,
    "",
    "Treinos disponiveis no plano atual:",
    workoutsBlock,
  ].join("\n");
}

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
    }

    const json = await request.json().catch(() => null);
    const parsedRequest = requestSchema.safeParse(json);

    if (!parsedRequest.success) {
      return NextResponse.json({ error: "Mensagens invalidas para o chat." }, { status: 400 });
    }

    const { data: profileRow } = await supabase
      .from("profiles")
      .select("nome, idade, peso, altura, objetivo, nivel, dias_por_semana")
      .eq("id", user.id)
      .maybeSingle();

    if (!profileRow) {
      return NextResponse.json({ error: "Perfil nao encontrado. Conclua o onboarding primeiro." }, { status: 400 });
    }

    const { data: activePlan } = await supabase
      .from("plans")
      .select("titulo, descricao, duracao_dias, data_inicio, treinos")
      .eq("user_id", user.id)
      .eq("ativo", true)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const profile = toWorkoutProfile(profileRow);
    const openai = getOpenAIClient();
    const responseStream = openai.responses.stream(
      {
        input: [
          {
            content: buildSystemPrompt(),
            role: "system",
          },
          {
            content: buildUserContext({
              plan: activePlan,
              profile,
            }),
            role: "developer",
          },
          ...parsedRequest.data.messages,
        ],
        model: defaultModel,
        store: false,
      },
      {
        signal: request.signal,
      }
    );

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of responseStream) {
            if (event.type === "response.output_text.delta") {
              controller.enqueue(encoder.encode(event.delta));
            }
          }

          await responseStream.finalResponse();
          controller.close();
        } catch (error) {
          console.error("Erro no streaming do chat FitAI:", error);
          controller.error(error);
        }
      },
      cancel() {
        responseStream.abort();
      },
    });

    return new Response(stream, {
      headers: {
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  } catch (error) {
    console.error("Falha ao iniciar chat FitAI:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error ? `Falha ao conversar com o FitAI: ${error.message}` : "Falha inesperada no chat FitAI.",
      },
      { status: 500 }
    );
  }
}
