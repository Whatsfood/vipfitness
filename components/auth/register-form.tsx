"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const registerSchema = z
  .object({
    email: z.email("Informe um e-mail valido."),
    password: z.string().min(6, "A senha precisa ter ao menos 6 caracteres."),
    confirmPassword: z.string().min(6, "Confirme a senha com ao menos 6 caracteres."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "As senhas precisam ser iguais.",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const router = useRouter();
  const [authError, setAuthError] = useState<string | null>(null);
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    setAuthError(null);

    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
    });

    if (error) {
      setAuthError(error.message);
      return;
    }

    if (!data.session) {
      const signInResult = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (signInResult.error) {
        setAuthError(
          "Conta criada, mas o login automatico nao foi liberado. Desative a confirmacao de e-mail no Supabase ou confirme o e-mail antes de entrar."
        );
        return;
      }
    }

    router.replace("/onboarding");
    router.refresh();
  }

  return (
    <Card className="border-white/10 bg-white/5 shadow-[0_1px_0_rgba(255,255,255,0.06)_inset,0_30px_120px_rgba(15,23,42,0.4)] backdrop-blur-xl">
      <CardHeader className="space-y-1 pb-4" />
      <CardContent>
        <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-200" htmlFor="register-email">
              E-mail
            </label>
            <Input
              id="register-email"
              type="email"
              autoComplete="email"
              placeholder="voce@vipfitness.com"
              className="border-white/10 bg-black/30 text-white placeholder:text-zinc-500"
              {...register("email")}
            />
            {errors.email ? <p className="text-sm text-rose-300">{errors.email.message}</p> : null}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-200" htmlFor="register-password">
              Senha
            </label>
            <Input
              id="register-password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimo de 6 caracteres"
              className="border-white/10 bg-black/30 text-white placeholder:text-zinc-500"
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-sm text-rose-300">{errors.password.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-200" htmlFor="register-confirm-password">
              Confirmar senha
            </label>
            <Input
              id="register-confirm-password"
              type="password"
              autoComplete="new-password"
              placeholder="Repita sua senha"
              className="border-white/10 bg-black/30 text-white placeholder:text-zinc-500"
              {...register("confirmPassword")}
            />
            {errors.confirmPassword ? (
              <p className="text-sm text-rose-300">{errors.confirmPassword.message}</p>
            ) : null}
          </div>

          {authError ? (
            <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {authError}
            </div>
          ) : null}

          <Button className="w-full bg-amber-400 text-black hover:bg-amber-300" disabled={isSubmitting} type="submit">
            {isSubmitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : "Criar conta"}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center border-t border-white/10 pt-5 text-sm text-zinc-400">
        Ja tem conta?{" "}
        <Link className="ml-1 text-amber-300 hover:text-amber-200" href="/login">
          Fazer login
        </Link>
      </CardFooter>
    </Card>
  );
}
