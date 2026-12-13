import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const TONES = {
  lime: "tone-lime",
  mint: "tone-mint",
  amber: "tone-amber",
  signal: "tone-signal",
  neutral: "tone-neutral",
} as const;

export type Tone = keyof typeof TONES;

const SIZES = {
  sm: "size-10 rounded-[13px] [&_svg]:size-5",
  md: "size-12 rounded-[15px] [&_svg]:size-6",
  lg: "size-14 rounded-2xl [&_svg]:size-7",
} as const;

export function IconBadge({
  tone,
  size = "md",
  children,
  className,
}: {
  tone: Tone;
  size?: keyof typeof SIZES;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn("icon-3d [&_svg]:stroke-[2.1]", TONES[tone], SIZES[size], className)}
      aria-hidden
    >
      {children}
    </span>
  );
}
