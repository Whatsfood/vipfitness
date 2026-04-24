import type { ReactNode } from "react";

import { AuthLogo } from "@/components/auth/auth-logo";

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export function AuthShell({ title, description, children }: AuthShellProps) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050505] px-4 py-10">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(250,204,21,0.18),_transparent_28%),radial-gradient(circle_at_top,_rgba(212,212,216,0.14),_transparent_24%),linear-gradient(180deg,_#050505_0%,_#0b0b0b_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:36px_36px] opacity-20" />

      <section className="relative z-10 w-full max-w-md space-y-8">
        <AuthLogo />
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-white">{title}</h1>
          <p className="text-sm leading-6 text-zinc-400">{description}</p>
        </div>
        {children}
      </section>
    </main>
  );
}
