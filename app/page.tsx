import Link from "next/link";
import { ArrowUpRight, Bot, DatabaseZap, Dumbbell, MoonStar, ShieldCheck } from "lucide-react";

import { BrandMark } from "@/components/brand/brand-mark";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const pillars = [
  {
    title: "Server-first architecture",
    description: "App Router com Server Components por padrao para reduzir JS no client e manter a base escalavel.",
    icon: Bot,
  },
  {
    title: "Supabase ready",
    description: "Helpers preparados para auth, banco e consultas server-side com seguranca desde o inicio.",
    icon: DatabaseZap,
  },
  {
    title: "OpenAI wired for production",
    description: "Estrutura pronta para integrar GPT-5.4-mini no server, com custo baixo e boa qualidade.",
    icon: ShieldCheck,
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(250,204,21,0.16),_transparent_30%),radial-gradient(circle_at_80%_20%,_rgba(212,212,216,0.14),_transparent_24%),linear-gradient(180deg,_#030303_0%,_#0b0b0b_45%,_#141414_100%)]">
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 py-8 sm:px-8 lg:px-10">
        <div className="mb-12 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandMark className="h-11 w-11" priority sizes="44px" />
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.28em] text-zinc-200">VipFitness</p>
              <p className="text-sm text-zinc-500">Performance, treino e experiencia premium</p>
            </div>
          </div>

          <Badge className="border border-amber-300/20 bg-amber-400/10 px-3 py-1 text-amber-200 hover:bg-amber-400/10">
            <MoonStar className="mr-2 h-3.5 w-3.5" />
            Dark mode por padrao
          </Badge>
        </div>

        <div className="grid flex-1 items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-8">
            <div className="space-y-5">
              <Badge className="border border-white/10 bg-white/5 px-3 py-1 text-zinc-200 hover:bg-white/5">
                Next.js 15 App Router
              </Badge>

              <div className="space-y-4">
                <h1 className="max-w-4xl text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
                  Base moderna para produtos fitness com IA, backend seguro e UI pronta para evoluir.
                </h1>
                <p className="max-w-2xl text-base leading-7 text-zinc-300 sm:text-lg">
                  Projeto inicial criado com TypeScript, Tailwind CSS v4, Shadcn/ui, Supabase e OpenAI.
                  Tudo preparado para desenvolvimento mobile-first, dark mode e componentes reaproveitaveis.
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {pillars.map(({ title, description, icon: Icon }) => (
                <Card
                  key={title}
                  className="border-white/10 bg-white/5 shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset] backdrop-blur"
                >
                  <CardHeader className="space-y-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-200/10 text-amber-200">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <CardTitle className="text-base text-white">{title}</CardTitle>
                      <CardDescription className="text-sm leading-6 text-zinc-400">
                        {description}
                      </CardDescription>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>

          <Card className="border-white/10 bg-white/[0.06] shadow-[0_1px_0_0_rgba(255,255,255,0.05)_inset,0_30px_120px_rgba(0,0,0,0.55)] backdrop-blur-xl">
            <CardHeader className="space-y-4">
              <div className="flex items-center justify-between">
                <Badge className="border border-zinc-300/20 bg-zinc-200/10 text-zinc-100 hover:bg-zinc-200/10">
                  Workspace pronto
                </Badge>
                <ArrowUpRight className="h-4 w-4 text-zinc-500" />
              </div>
              <div className="space-y-2">
                <CardTitle className="text-2xl text-white">Comece pelo server</CardTitle>
                <CardDescription className="text-sm leading-6 text-zinc-400">
                  O projeto ja nasce com direcao clara: componentes server-first, tipagem forte e
                  integrações sensiveis sempre no backend.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <label className="text-sm font-medium text-zinc-300" htmlFor="project-goal">
                  Primeira feature
                </label>
                <Input
                  id="project-goal"
                  defaultValue="Criar onboarding de alunos com recomendacoes via IA"
                  className="border-white/10 bg-black/30 text-zinc-100 placeholder:text-zinc-500"
                  readOnly
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Link
                  className={cn(
                    buttonVariants({ variant: "default" }),
                    "bg-amber-400 text-black hover:bg-amber-300"
                  )}
                  href="/login"
                >
                  Entrar na VipFitness
                  <ArrowUpRight className="ml-2 h-4 w-4" />
                </Link>
                <Link
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "border-white/10 bg-white/5 text-zinc-100 hover:bg-white/10 hover:text-white"
                  )}
                  href="/register"
                >
                  Criar conta
                  <Dumbbell className="ml-2 h-4 w-4" />
                </Link>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-zinc-400">
                <p className="font-medium text-zinc-200">Pontos principais do starter</p>
                <p>
                  Next.js 15, Tailwind v4, Shadcn/ui, helpers para Supabase/OpenAI e convencoes
                  documentadas para o agente no arquivo <code className="rounded bg-white/5 px-1.5 py-0.5 text-zinc-200">AGENTS.md</code>.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  );
}
