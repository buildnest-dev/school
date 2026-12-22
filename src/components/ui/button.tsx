import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "group inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-full border border-transparent font-semibold transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-accent text-white shadow-sm hover:bg-accent-ink hover:shadow-[0_10px_22px_-10px_rgba(36,74,48,0.65)]",
        ghost:
          "border-ink bg-transparent text-ink hover:bg-ink hover:text-white hover:shadow-[0_10px_20px_-10px_rgba(27,29,24,0.45)]",
        light:
          "bg-paper text-ink hover:bg-accent-light hover:shadow-[0_10px_20px_-10px_rgba(27,29,24,0.22)]",
        "outline-light":
          "border-on-dark text-white hover:border-white hover:bg-white/15 hover:shadow-[0_10px_20px_-10px_rgba(0,0,0,0.35)]",
      },
      size: {
        md: "min-h-12 px-6 text-[0.95rem]",
        sm: "min-h-10 px-[18px] text-[0.9rem]",
      },
      block: { true: "w-full", false: "" },
    },
    defaultVariants: { variant: "primary", size: "md", block: false },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  /** Render the child element (e.g. a Next.js Link) with button styling. */
  asChild?: boolean;
}

export function Button({ className, variant, size, block, asChild, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, block }), className)} {...props} />;
}
