import { BrandMark } from "@/components/brand/brand-mark";

export function AuthLogo() {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <BrandMark className="h-16 w-16" priority sizes="64px" />
      <div className="space-y-1">
        <p className="text-2xl font-semibold tracking-tight text-white">VipFitness</p>
        <p className="text-sm text-zinc-400">Seu treino com foco, performance e consistencia.</p>
      </div>
    </div>
  );
}
