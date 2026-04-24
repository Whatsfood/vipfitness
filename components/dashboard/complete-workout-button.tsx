"use client";

import { CheckCircle2, LoaderCircle, LockKeyhole } from "lucide-react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CompleteWorkoutButtonProps = {
  className?: string;
  disabled?: boolean;
  lockedLabel?: string;
  pendingLabel?: string;
  readyLabel?: string;
};

export function CompleteWorkoutButton({
  className,
  disabled = false,
  lockedLabel = "Marque tudo para concluir",
  pendingLabel = "Concluindo treino...",
  readyLabel = "Concluir treino de hoje",
}: CompleteWorkoutButtonProps) {
  const { pending } = useFormStatus();
  const isDisabled = pending || disabled;

  return (
    <Button
      className={cn(
        "h-14 w-full rounded-[1.5rem] text-base font-semibold transition-all",
        disabled && !pending
          ? "border border-white/10 bg-white/[0.06] text-zinc-500 hover:bg-white/[0.06]"
          : "bg-[linear-gradient(135deg,#6d28d9_0%,#9333ea_52%,#22c55e_100%)] text-white hover:brightness-110",
        className
      )}
      disabled={isDisabled}
      type="submit"
    >
      {pending ? (
        <>
          <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
          {pendingLabel}
        </>
      ) : disabled ? (
        <>
          <LockKeyhole className="mr-2 h-4 w-4" />
          {lockedLabel}
        </>
      ) : (
        <>
          <CheckCircle2 className="mr-2 h-4 w-4" />
          {readyLabel}
        </>
      )}
    </Button>
  );
}
