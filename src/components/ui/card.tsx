import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentPropsWithoutRef<"section">) {
  return (
    <section
      className={cn(
        "rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_4px_20px_-14px_rgba(10,51,35,0.16)] transition-[border-color,box-shadow] duration-200 hover:border-[#0F6A4A]/25 hover:shadow-[0_10px_24px_-14px_rgba(10,51,35,0.2)]",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  action,
  hint,
}: {
  title: string;
  action?: ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-sans text-[1rem] leading-snug font-bold tracking-tight text-[#142019]">
          {title}
        </h2>
        {hint ? <p className="mt-0.5 text-xs text-[#66706a]">{hint}</p> : null}
      </div>
      {action}
    </div>
  );
}
