"use client";

import { startTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { type WorkoutProfile } from "@/lib/training-plan";

type GeneratePlanCtaProps = {
  profile: WorkoutProfile;
};

export function GeneratePlanCta({ profile }: GeneratePlanCtaProps) {
  const router = useRouter();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGeneratePlan() {
    setError(null);
    setIsGenerating(true);

    try {
      const response = await fetch("/api/plans/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          profile,
        }),
      });

      const data = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        setError(data?.error ?? "Nao foi possivel gerar seu plano agora.");
        setIsGenerating(false);
        return;
      }

      startTransition(() => {
        router.replace("/dashboard");
        router.refresh();
      });
    } catch {
      setError("Nao foi possivel gerar seu plano agora.");
      setIsGenerating(false);
    }
  }

  return (
    <div className="space-y-4 rounded-[2rem] border border-white/10 bg-white/[0.05] p-5 shadow-[0_1px_0_rgba(255,255,255,0.05)_inset] backdrop-blur">
      <Button
        className="h-auto w-full rounded-[1.75rem] bg-[linear-gradient(135deg,#6d28d9_0%,#9333ea_52%,#4f46e5_100%)] px-6 py-5 text-base font-semibold text-white shadow-[0_25px_80px_rgba(109,40,217,0.35)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-110"
        disabled={isGenerating}
        onClick={handleGeneratePlan}
        type="button"
      >
        {isGenerating ? (
          <span className="flex items-center gap-3">
            <LoaderCircle className="h-5 w-5 animate-spin" />
            A IA está montando seu treino...
          </span>
        ) : (
          <span className="flex items-center gap-3">
            <Sparkles className="h-5 w-5" />
            Gerar meu plano com IA
          </span>
        )}
      </Button>

      {isGenerating ? (
        <div className="rounded-3xl border border-violet-400/20 bg-violet-500/10 px-4 py-4 text-sm text-violet-100 animate-in fade-in-0 duration-300">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-300 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-violet-200" />
            </span>
            <span>A IA está analisando seu perfil, distribuindo os treinos da semana e salvando o novo plano.</span>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      ) : null}
    </div>
  );
}
