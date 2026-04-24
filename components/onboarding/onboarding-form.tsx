"use client";

import { type ReactNode, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check, LoaderCircle, Sparkles } from "lucide-react";
import { type FieldPath, useForm } from "react-hook-form";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { type ProfileLevel, type ProfileObjective, levelOptions, objectiveOptions } from "@/lib/profile";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type OnboardingFormProps = {
  userEmail: string | null;
  userId: string;
};

type Step = 1 | 2 | 3;

const stepItems = [
  {
    step: 1,
    title: "Sobre voce",
    description: "Dados basicos para personalizar sua jornada",
  },
  {
    step: 2,
    title: "Seu objetivo",
    description: "Escolha o foco principal do seu treino",
  },
  {
    step: 3,
    title: "Nivel e frequencia",
    description: "Defina sua base e disponibilidade semanal",
  },
] as const;

const progressByStep: Record<Step, number> = {
  1: 33,
  2: 67,
  3: 100,
};

function requiredInteger(message: string) {
  return z.string().trim().min(1, message).refine((value) => /^\d+$/.test(value), message);
}

function requiredDecimal(message: string) {
  return z
    .string()
    .trim()
    .min(1, message)
    .refine((value) => /^\d+(?:[.,]\d+)?$/.test(value), message);
}

const onboardingSchema = z
  .object({
    nome: z.string().trim().min(1, "Informe seu nome."),
    idade: requiredInteger("Informe uma idade valida.").refine((value) => {
      const parsed = Number(value);
      return parsed >= 13 && parsed <= 120;
    }, "A idade deve estar entre 13 e 120."),
    peso: requiredDecimal("Informe um peso valido.").refine((value) => {
      return Number(value.replace(",", ".")) > 0;
    }, "Informe um peso valido."),
    altura: requiredInteger("Informe uma altura valida.").refine((value) => {
      const parsed = Number(value);
      return parsed > 0;
    }, "Informe uma altura valida."),
    objetivo: z
      .string()
      .trim()
      .min(1, "Escolha um objetivo.")
      .refine((value): value is ProfileObjective => objectiveOptions.some((option) => option.value === value), {
        message: "Escolha um objetivo.",
      }),
    nivel: z
      .string()
      .trim()
      .min(1, "Escolha um nivel.")
      .refine((value): value is ProfileLevel => levelOptions.some((option) => option.value === value), {
        message: "Escolha um nivel.",
      }),
    diasPorSemana: requiredInteger("Escolha entre 2 e 6 dias por semana.").refine((value) => {
      const parsed = Number(value);
      return parsed >= 2 && parsed <= 6;
    }, "Escolha entre 2 e 6 dias por semana."),
  })
  .transform((values) => ({
    nome: values.nome.trim(),
    idade: Number(values.idade),
    peso: Number(values.peso.replace(",", ".")),
    altura: Number(values.altura),
    objetivo: values.objetivo as ProfileObjective,
    nivel: values.nivel as ProfileLevel,
    diasPorSemana: Number(values.diasPorSemana),
  }));

type OnboardingFormInput = z.input<typeof onboardingSchema>;
type OnboardingFormValues = z.output<typeof onboardingSchema>;

const stepFields: Record<Step, FieldPath<OnboardingFormInput>[]> = {
  1: ["nome", "idade", "peso", "altura"],
  2: ["objetivo"],
  3: ["nivel", "diasPorSemana"],
};

export function OnboardingForm({ userEmail, userId }: OnboardingFormProps) {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [step, setStep] = useState<Step>(1);
  const [direction, setDirection] = useState<"forward" | "backward">("forward");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    watch,
    setValue,
    trigger,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingFormInput, unknown, OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      nome: "",
      idade: "",
      peso: "",
      altura: "",
      objetivo: "",
      nivel: "",
      diasPorSemana: "",
    },
  });

  const selectedObjective = watch("objetivo");
  const selectedLevel = watch("nivel");
  const selectedDays = watch("diasPorSemana");

  async function handleNextStep() {
    setSubmitError(null);

    const isCurrentStepValid = await trigger(stepFields[step]);

    if (!isCurrentStepValid || step === 3) {
      return;
    }

    setDirection("forward");
    setStep((currentStep) => (currentStep + 1) as Step);
  }

  function handlePreviousStep() {
    setSubmitError(null);

    if (step === 1) {
      return;
    }

    setDirection("backward");
    setStep((currentStep) => (currentStep - 1) as Step);
  }

  async function onSubmit(values: OnboardingFormValues) {
    setSubmitError(null);

    const { error } = await supabase.from("profiles").upsert(
      {
        id: userId,
        nome: values.nome,
        idade: values.idade,
        peso: values.peso,
        altura: values.altura,
        objetivo: values.objetivo,
        nivel: values.nivel,
        dias_por_semana: values.diasPorSemana,
      },
      {
        onConflict: "id",
      }
    );

    if (error) {
      setSubmitError("Nao foi possivel salvar seu perfil agora. Tente novamente.");
      return;
    }

    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <Card className="w-full max-w-3xl border-white/10 bg-white/[0.06] py-0 shadow-[0_1px_0_rgba(255,255,255,0.06)_inset,0_30px_120px_rgba(0,0,0,0.5)] backdrop-blur-2xl">
      <CardContent className="space-y-8 px-5 py-6 sm:px-8 sm:py-8">
        <div className="space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-3">
              <Badge className="border border-amber-300/20 bg-amber-400/10 text-amber-200 hover:bg-amber-400/10">
                <Sparkles className="mr-2 h-3.5 w-3.5" />
                Perfil VipFitness
              </Badge>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-400">
                  <span>Etapa {step} de 3</span>
                  {userEmail ? <span className="rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs">{userEmail}</span> : null}
                </div>
                <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  Monte seu perfil em poucos passos
                </h1>
                <p className="max-w-2xl text-sm leading-6 text-zinc-400">
                  Responda o basico para personalizarmos seu objetivo, intensidade e frequencia de treino.
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-black/20 px-4 py-3 text-right shadow-[0_20px_60px_rgba(15,23,42,0.25)]">
              <p className="text-xs uppercase tracking-[0.28em] text-zinc-500">Progresso</p>
              <p className="mt-1 text-2xl font-semibold text-white">{progressByStep[step]}%</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,rgba(250,204,21,0.96),rgba(228,228,231,0.88))] transition-all duration-500 ease-out"
                style={{ width: `${progressByStep[step]}%` }}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {stepItems.map((item) => {
                const isActive = item.step === step;
                const isComplete = item.step < step;

                return (
                  <div
                    key={item.step}
                    className={cn(
                      "rounded-3xl border px-4 py-3 transition-all duration-300",
                      isActive
                        ? "border-amber-300/60 bg-amber-400/10 shadow-[0_0_0_1px_rgba(252,211,77,0.22)]"
                        : "border-white/10 bg-white/[0.03]",
                      isComplete && "border-zinc-300/25 bg-zinc-200/10"
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-white">{item.title}</p>
                        <p className="mt-1 text-xs leading-5 text-zinc-400">{item.description}</p>
                      </div>
                      <div
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold",
                          isComplete
                            ? "border-zinc-300/25 bg-zinc-200/15 text-zinc-100"
                            : isActive
                              ? "border-amber-300/40 bg-amber-300/15 text-amber-100"
                              : "border-white/10 bg-black/20 text-zinc-400"
                        )}
                      >
                        {isComplete ? <Check className="h-4 w-4" /> : item.step}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
          <div
            key={step}
            className={cn(
              "space-y-6 animate-in fade-in-0 duration-300",
              direction === "forward" ? "slide-in-from-right-8" : "slide-in-from-left-8"
            )}
          >
            {step === 1 ? (
              <div className="space-y-6">
                <div className="space-y-2">
                  <h2 className="text-2xl font-semibold text-white">Sobre voce</h2>
                  <p className="text-sm leading-6 text-zinc-400">
                    Vamos comecar pelo essencial para entender seu ponto de partida.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    error={errors.nome?.message}
                    htmlFor="onboarding-nome"
                    label="Nome"
                  >
                    <Input
                      id="onboarding-nome"
                      autoComplete="name"
                      className="border-white/10 bg-black/30 text-white placeholder:text-zinc-500"
                      placeholder="Como voce prefere ser chamado?"
                      {...register("nome")}
                    />
                  </FormField>

                  <FormField
                    error={errors.idade?.message}
                    htmlFor="onboarding-idade"
                    label="Idade"
                  >
                    <Input
                      id="onboarding-idade"
                      inputMode="numeric"
                      type="number"
                      min="13"
                      max="120"
                      className="border-white/10 bg-black/30 text-white placeholder:text-zinc-500"
                      placeholder="Ex.: 29"
                      {...register("idade")}
                    />
                  </FormField>

                  <FormField
                    error={errors.peso?.message}
                    htmlFor="onboarding-peso"
                    label="Peso (kg)"
                  >
                    <Input
                      id="onboarding-peso"
                      inputMode="decimal"
                      type="number"
                      min="0"
                      step="0.1"
                      className="border-white/10 bg-black/30 text-white placeholder:text-zinc-500"
                      placeholder="Ex.: 78.5"
                      {...register("peso")}
                    />
                  </FormField>

                  <FormField
                    error={errors.altura?.message}
                    htmlFor="onboarding-altura"
                    label="Altura (cm)"
                  >
                    <Input
                      id="onboarding-altura"
                      inputMode="numeric"
                      type="number"
                      min="0"
                      className="border-white/10 bg-black/30 text-white placeholder:text-zinc-500"
                      placeholder="Ex.: 176"
                      {...register("altura")}
                    />
                  </FormField>
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-6">
                <input type="hidden" {...register("objetivo")} />

                <div className="space-y-2">
                  <h2 className="text-2xl font-semibold text-white">Seu objetivo</h2>
                  <p className="text-sm leading-6 text-zinc-400">
                    Escolha a direcao principal para ajustarmos o foco do seu plano.
                  </p>
                </div>

                <div className="grid gap-4">
                  {objectiveOptions.map((option) => (
                    <SelectableCard
                      key={option.value}
                      description={option.description}
                      emoji={option.emoji}
                      isSelected={selectedObjective === option.value}
                      onClick={() => {
                        setValue("objetivo", option.value, {
                          shouldDirty: true,
                          shouldTouch: true,
                          shouldValidate: true,
                        });
                      }}
                      title={option.title}
                    />
                  ))}
                </div>

                {errors.objetivo ? <p className="text-sm text-rose-300">{errors.objetivo.message}</p> : null}
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-6">
                <input type="hidden" {...register("nivel")} />
                <input type="hidden" {...register("diasPorSemana")} />

                <div className="space-y-2">
                  <h2 className="text-2xl font-semibold text-white">Nivel e frequencia</h2>
                  <p className="text-sm leading-6 text-zinc-400">
                    Defina sua experiencia atual e quantos dias por semana voce consegue treinar.
                  </p>
                </div>

                <div className="grid gap-4">
                  {levelOptions.map((option) => (
                    <SelectableCard
                      key={option.value}
                      description={option.description}
                      emoji={option.emoji}
                      isSelected={selectedLevel === option.value}
                      onClick={() => {
                        setValue("nivel", option.value, {
                          shouldDirty: true,
                          shouldTouch: true,
                          shouldValidate: true,
                        });
                      }}
                      title={option.title}
                    />
                  ))}
                </div>

                {errors.nivel ? <p className="text-sm text-rose-300">{errors.nivel.message}</p> : null}

                <div className="space-y-3 rounded-3xl border border-white/10 bg-black/20 p-5">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-zinc-200">Quantos dias por semana pode treinar?</p>
                    <p className="text-sm leading-6 text-zinc-400">Escolha uma disponibilidade entre 2 e 6 dias.</p>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {[2, 3, 4, 5, 6].map((days) => {
                      const isSelected = selectedDays === String(days);

                      return (
                        <button
                          key={days}
                          className={cn(
                            "min-w-14 rounded-2xl border px-4 py-3 text-sm font-semibold transition-all duration-300",
                            isSelected
                              ? "border-amber-300/70 bg-amber-400/12 text-amber-50 shadow-[0_0_0_1px_rgba(252,211,77,0.22)]"
                              : "border-white/10 bg-white/[0.03] text-zinc-300 hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.08]"
                          )}
                          onClick={() => {
                            setValue("diasPorSemana", String(days), {
                              shouldDirty: true,
                              shouldTouch: true,
                              shouldValidate: true,
                            });
                          }}
                          type="button"
                        >
                          {days} dias
                        </button>
                      );
                    })}
                  </div>

                  {errors.diasPorSemana ? <p className="text-sm text-rose-300">{errors.diasPorSemana.message}</p> : null}
                </div>

                {submitError ? (
                  <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                    {submitError}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <Button
              className="border-white/10 bg-white/[0.03] text-zinc-100 hover:bg-white/[0.08] hover:text-white"
              disabled={isSubmitting || step === 1}
              onClick={handlePreviousStep}
              type="button"
              variant="outline"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar
            </Button>

            {step < 3 ? (
              <Button
                className="bg-amber-400 text-black hover:bg-amber-300"
                disabled={isSubmitting}
                onClick={handleNextStep}
                type="button"
              >
                Proximo
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button className="bg-amber-400 text-black hover:bg-amber-300" disabled={isSubmitting} type="submit">
                {isSubmitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : "Comecar"}
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

type FormFieldProps = {
  children: ReactNode;
  error?: string;
  htmlFor: string;
  label: string;
};

function FormField({ children, error, htmlFor, label }: FormFieldProps) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-zinc-200" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
    </div>
  );
}

type SelectableCardProps = {
  description: string;
  emoji: string;
  isSelected: boolean;
  onClick: () => void;
  title: string;
};

function SelectableCard({ description, emoji, isSelected, onClick, title }: SelectableCardProps) {
  return (
    <button
      aria-pressed={isSelected}
      className={cn(
        "group w-full rounded-3xl border px-5 py-5 text-left transition-all duration-300",
        isSelected
          ? "border-amber-300/70 bg-amber-400/10 shadow-[0_0_0_1px_rgba(252,211,77,0.22),0_30px_90px_rgba(0,0,0,0.28)]"
          : "border-white/10 bg-white/[0.03] hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.08] hover:shadow-[0_25px_80px_rgba(15,23,42,0.32)]"
      )}
      onClick={onClick}
      type="button"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-black/25 text-2xl shadow-[0_18px_40px_rgba(15,23,42,0.24)]">
            <span aria-hidden="true">{emoji}</span>
          </div>

          <div className="space-y-1">
            <p className="text-lg font-semibold text-white">{title}</p>
            <p className="max-w-xl text-sm leading-6 text-zinc-400">{description}</p>
          </div>
        </div>

        <div
          className={cn(
            "mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all duration-300",
            isSelected
              ? "border-amber-300/50 bg-amber-300/15 text-amber-100"
              : "border-white/10 bg-black/25 text-transparent group-hover:border-white/20"
          )}
        >
          <Check className="h-4 w-4" />
        </div>
      </div>
    </button>
  );
}
