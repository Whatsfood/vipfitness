import Image from "next/image";

import { cn } from "@/lib/utils";

type BrandMarkProps = {
  className?: string;
  imageClassName?: string;
  priority?: boolean;
  sizes?: string;
};

export function BrandMark({
  className,
  imageClassName,
  priority = false,
  sizes = "64px",
}: BrandMarkProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-amber-300/25 bg-black/70 shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_20px_60px_rgba(250,204,21,0.16)]",
        className
      )}
    >
      <Image
        alt="VipFitness"
        className={cn("object-cover", imageClassName)}
        fill
        priority={priority}
        sizes={sizes}
        src="/vipfitness-icon.png"
      />
    </div>
  );
}
