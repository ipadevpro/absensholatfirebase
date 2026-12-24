import { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONES = {
  neutral: "border-border bg-card text-foreground",
  success: "border-emerald-300 bg-emerald-50 text-emerald-950",
  warning: "border-amber-300 bg-amber-50 text-amber-950",
  danger: "border-red-300 bg-red-50 text-red-950",
};

interface NoticeProps {
  tone?: keyof typeof TONES;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  id?: string;
}

export function Notice({ tone = "neutral", title, children, action, id }: NoticeProps) {
  return (
    <div
      id={id}
      role={tone === "danger" ? "alert" : undefined}
      className={cn("flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between", TONES[tone])}
    >
      <div className="min-w-0">
        <p className="text-base font-semibold md:text-sm">{title}</p>
        {children && <div className="mt-0.5 text-pretty text-sm">{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
