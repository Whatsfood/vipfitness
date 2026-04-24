import Link from "next/link";
import { redirect } from "next/navigation";
import { Check, LogOut, MessageCircleMore, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { getCompletionPercentage, getCurrentPlanDay, getDashboardMotivation } from "@/lib/training-plan";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("nome")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    redirect("/onboarding");
  }

  const { data: activePlan } = await supabase
    .from("plans")
    .select("id, titulo, descricao, duracao_dias, data_inicio")
    .eq("user_id", user.id)
    .eq("ativo", true)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: checkins } = activePlan
    ? await supabase
        .from("checkins")
        .select("id, numero_dia, checkin_day")
        .eq("user_id", user.id)
        .eq("plan_id", activePlan.id)
        .order("numero_dia", { ascending: true })
    : { data: [] as { id: string; numero_dia: number; checkin_day: string }[] };

  const completedDays = new Set((checkins ?? []).map((checkin) => checkin.numero_dia));
  const totalDays = activePlan?.duracao_dias ?? 0;
  const currentDay = activePlan ? getCurrentPlanDay(activePlan.data_inicio, activePlan.duracao_dias) : 1;
  const completionPercentage = activePlan ? getCompletionPercentage(completedDays.size, activePlan.duracao_dias) : 0;
  const motivationMessage = getDashboardMotivation(completionPercentage);
  const completedToday = activePlan ? completedDays.has(currentDay) : false;

  async function signOut() {
    "use server";

    const serverSupabase = await createSupabaseServerClient();
    await serverSupabase.auth.signOut();
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(139,92,246,0.18),_transparent_24%),radial-gradient(circle_at_bottom_right,_rgba(250,204,21,0.08),_transparent_22%),linear-gradient(180deg,_#050505_0%,_#0a0a0a_100%)] px-4 py-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-6 shadow-[0_1px_0_rgba(255,255,255,0.05)_inset] backdrop-blur-xl">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-3">
              <Badge className="border border-violet-400/20 bg-violet-500/10 text-violet-200 hover:bg-violet-500/10">
                <Sparkles className="mr-2 h-3.5 w-3.5" />
                Dashboard VipFitness
              </Badge>
              <div className="space-y-2">
                <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  Olá, {profile.nome}! 💪
                </h1>
                <p className="text-base text-zinc-300">{motivationMessage}</p>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "border-violet-400/20 bg-violet-500/10 text-violet-100 hover:bg-violet-500/20 hover:text-white"
                )}
                href="/dashboard/chat"
              >
                <MessageCircleMore className="mr-2 h-4 w-4" />
                Abrir chat FitAI
              </Link>

              <form action={signOut}>
                <Button
                  type="submit"
                  variant="outline"
                  className="w-full border-white/10 bg-white/5 text-zinc-100 hover:bg-white/10 hover:text-white sm:w-auto"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sair
                </Button>
              </form>
            </div>
          </div>
        </section>

        {activePlan ? (
          <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="space-y-4">
              <Card className="border-white/10 bg-white/[0.05] shadow-[0_1px_0_rgba(255,255,255,0.05)_inset]">
                <CardHeader className="space-y-3">
                  <Badge className="w-fit border border-violet-400/20 bg-violet-500/10 text-violet-200 hover:bg-violet-500/10">
                    Plano ativo
                  </Badge>
                  <div>
                    <CardTitle className="text-white">{activePlan.titulo}</CardTitle>
                    <CardDescription className="mt-2 text-zinc-400">
                      {activePlan.descricao ?? "Plano de treino ativo em andamento."}
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="text-sm uppercase tracking-[0.24em] text-zinc-500">Andamento</p>
                      <p className="mt-2 text-2xl font-semibold text-white">
                        Dia {currentDay} de {totalDays}
                      </p>
                    </div>
                    <p className="text-3xl font-semibold text-violet-200">{completionPercentage}%</p>
                  </div>

                  <div className="space-y-2">
                    <div className="h-3 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[linear-gradient(90deg,rgba(109,40,217,0.92),rgba(168,85,247,0.96),rgba(79,70,229,0.92))] transition-all duration-500"
                        style={{ width: `${completionPercentage}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-sm text-zinc-400">
                      <span>{completedDays.size} dias concluídos</span>
                      <span>{Math.max(totalDays - completedDays.size, 0)} restantes</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-white/10 bg-white/[0.05] shadow-[0_1px_0_rgba(255,255,255,0.05)_inset]">
                <CardHeader>
                  <CardTitle className="text-white">Ação de hoje</CardTitle>
                  <CardDescription className="text-zinc-400">
                    {completedToday
                      ? "Seu treino de hoje já foi registrado. Agora é recuperar e manter a consistência."
                      : "Seu treino de hoje está liberado. Vamos continuar o plano."}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {completedToday ? (
                    <Button
                      className="h-14 w-full rounded-[1.5rem] border border-emerald-400/20 bg-emerald-500/10 text-emerald-100 hover:bg-emerald-500/10"
                      disabled
                      type="button"
                    >
                      Treino concluído ✓
                    </Button>
                  ) : (
                    <Link
                      className={cn(
                        buttonVariants({ variant: "default" }),
                        "h-14 w-full rounded-[1.5rem] bg-[linear-gradient(135deg,#6d28d9_0%,#9333ea_52%,#4f46e5_100%)] text-base font-semibold text-white hover:brightness-110"
                      )}
                      href="/dashboard/workout"
                    >
                      Treinar agora
                    </Link>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card className="border-white/10 bg-white/[0.05] shadow-[0_1px_0_rgba(255,255,255,0.05)_inset]">
              <CardHeader className="space-y-3">
                <Badge className="w-fit border border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/[0.05]">
                  Calendário do plano
                </Badge>
                <div>
                  <CardTitle className="text-white">Seu ritmo nos próximos {totalDays} dias</CardTitle>
                  <CardDescription className="mt-2 text-zinc-400">
                    Acompanhe o que já foi feito, o dia atual do plano e o que ainda vem pela frente.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-7 gap-2">
                  {Array.from({ length: totalDays }, (_, index) => {
                    const planDay = index + 1;
                    const isCompleted = completedDays.has(planDay);
                    const isToday = planDay === currentDay;
                    const isPast = planDay < currentDay;
                    const isFuture = planDay > currentDay;

                    return (
                      <div
                        key={planDay}
                        aria-label={`Dia ${planDay}`}
                        className={cn(
                          "flex aspect-square min-h-11 items-center justify-center rounded-2xl border text-sm font-semibold transition-all",
                          isCompleted && !isToday && "border-emerald-400/20 bg-emerald-500/15 text-emerald-100",
                          isToday && !isCompleted && "animate-pulse border-violet-400/40 bg-violet-500/15 text-violet-100 shadow-[0_0_0_1px_rgba(167,139,250,0.18)]",
                          isToday && isCompleted && "animate-pulse border-violet-400/30 bg-emerald-500/20 text-emerald-50 shadow-[0_0_0_1px_rgba(167,139,250,0.18)]",
                          isPast && !isCompleted && "border-rose-400/15 bg-rose-500/10 text-rose-200",
                          isFuture && "border-white/10 bg-white/[0.03] text-zinc-500"
                        )}
                        title={`Dia ${planDay}`}
                      >
                        {isCompleted ? <Check className="h-4 w-4" /> : planDay}
                      </div>
                    );
                  })}
                </div>

                <div className="grid gap-2 text-sm text-zinc-400 sm:grid-cols-2">
                  <LegendItem className="bg-emerald-500/15" label="Treino feito" />
                  <LegendItem animate className="bg-violet-500/15" label="Hoje" />
                  <LegendItem className="bg-rose-500/10" label="Dia passado sem treino" />
                  <LegendItem className="bg-white/[0.03]" label="Dia futuro" />
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <Card className="border-white/10 bg-white/[0.05] shadow-[0_1px_0_rgba(255,255,255,0.05)_inset]">
            <CardHeader className="space-y-3">
              <Badge className="w-fit border border-violet-400/20 bg-violet-500/10 text-violet-200 hover:bg-violet-500/10">
                <Sparkles className="mr-2 h-3.5 w-3.5" />
                Seu plano começa aqui
              </Badge>
              <div>
                <CardTitle className="text-white">Você ainda não tem um plano de treino</CardTitle>
                <CardDescription className="mt-2 text-zinc-400">
                  Gere seu primeiro plano para liberar o calendário, acompanhar seus check-ins e começar sua evolução.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <Link
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "w-full rounded-[1.5rem] bg-[linear-gradient(135deg,#6d28d9_0%,#9333ea_52%,#4f46e5_100%)] text-base font-semibold text-white hover:brightness-110 sm:w-auto"
                )}
                href="/dashboard/new-plan"
              >
                Gerar meu primeiro plano
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}

type LegendItemProps = {
  animate?: boolean;
  className: string;
  label: string;
};

function LegendItem({ animate = false, className, label }: LegendItemProps) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={cn(
          "h-3 w-3 rounded-full border border-white/10",
          className,
          animate && "animate-pulse"
        )}
      />
      <span>{label}</span>
    </div>
  );
}
