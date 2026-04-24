import { NextResponse } from "next/server";
import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";

import { defaultModel, getOpenAIClient } from "@/lib/openai/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  generatedTrainingPlanSchema,
  serializeProfileForPrompt,
  validateGeneratedTrainingPlan,
  workoutProfileSchema,
} from "@/lib/training-plan";

const requestSchema = z.object({
  profile: workoutProfileSchema,
});

function buildSystemPrompt() {
  return [
    "Voce e um personal trainer profissional, experiente em hipertrofia, emagrecimento, condicionamento e progressao segura.",
    "Monte um plano semanal premium, claro e objetivo, pensado para durar 30 dias.",
    "Considere nivel, objetivo e frequencia semanal do aluno.",
    "Cada treino precisa ser diferente dentro da semana.",
    "Cada treino precisa ter entre 5 e 7 exercicios, incluindo o aquecimento como primeiro exercicio.",
    "Nao inclua texto fora do JSON.",
  ].join(" ");
}

function buildUserPrompt(profile: z.infer<typeof workoutProfileSchema>) {
  return [
    "Crie um plano de treino estruturado em JSON para o perfil abaixo.",
    "A resposta precisa seguir exatamente o schema pedido.",
    "Regras obrigatorias:",
    "- duracaoDias deve ser 30.",
    `- gere exatamente ${profile.diasPorSemana} treinos diferentes, um para cada dia da semana em que o aluno treina.`,
    "- cada treino precisa ter titulo, foco, dicaDoDia e lista de exercicios.",
    "- cada treino precisa ter de 5 a 7 exercicios.",
    "- o primeiro exercicio de cada treino deve ser o aquecimento e vir com aquecimento=true.",
    "- cada exercicio deve informar nome, series, repeticoes, descanso e dicaExecucao.",
    "- adapte a intensidade, o volume e a linguagem ao nivel e objetivo do aluno.",
    "- nao use markdown, comentarios ou texto extra.",
    "",
    "Perfil do aluno:",
    serializeProfileForPrompt(profile),
  ].join("\n");
}

async function generateTrainingPlan(profile: z.infer<typeof workoutProfileSchema>, attempt = 1) {
  try {
    const openai = getOpenAIClient();
    const completion = await openai.chat.completions.parse({
      model: defaultModel,
      messages: [
        {
          role: "system",
          content: buildSystemPrompt(),
        },
        {
          role: "user",
          content: buildUserPrompt(profile),
        },
      ],
      response_format: zodResponseFormat(generatedTrainingPlanSchema, "vipfitness_training_plan"),
    });

    const parsedPlan = completion.choices[0]?.message.parsed;

    if (!parsedPlan) {
      throw new Error("A OpenAI nao retornou um JSON valido para o plano.");
    }

    return validateGeneratedTrainingPlan(parsedPlan, profile);
  } catch (error) {
    if (attempt < 2) {
      return generateTrainingPlan(profile, attempt + 1);
    }

    throw error;
  }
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
      return NextResponse.json({ error: "Perfil invalido para gerar o plano." }, { status: 400 });
    }

    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (!existingProfile) {
      return NextResponse.json({ error: "Perfil nao encontrado. Conclua o onboarding primeiro." }, { status: 400 });
    }

    const generatedPlan = await generateTrainingPlan(parsedRequest.data.profile);
    const today = new Date().toISOString().slice(0, 10);

    const { error: disablePlansError } = await supabase
      .from("plans")
      .update({ ativo: false })
      .eq("user_id", user.id)
      .eq("ativo", true);

    if (disablePlansError) {
      return NextResponse.json({ error: "Nao foi possivel desativar os planos anteriores." }, { status: 500 });
    }

    const { data: newPlan, error: insertPlanError } = await supabase
      .from("plans")
      .insert({
        user_id: user.id,
        titulo: generatedPlan.titulo,
        descricao: generatedPlan.descricao,
        duracao_dias: generatedPlan.duracaoDias,
        treinos: generatedPlan.treinos,
        ativo: true,
        data_inicio: today,
      })
      .select("id, titulo")
      .single();

    if (insertPlanError || !newPlan) {
      return NextResponse.json({ error: "Nao foi possivel salvar o novo plano." }, { status: 500 });
    }

    return NextResponse.json(
      {
        planId: newPlan.id,
        titulo: newPlan.titulo,
        duracaoDias: generatedPlan.duracaoDias,
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `Falha ao gerar o plano com IA: ${error.message}`
            : "Falha inesperada ao gerar o plano com IA.",
      },
      { status: 500 }
    );
  }
}
