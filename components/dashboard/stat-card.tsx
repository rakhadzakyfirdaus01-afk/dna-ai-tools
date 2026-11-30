"use client";

import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
}

export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
}: StatCardProps) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 text-card-foreground transition hover:border-primary lg:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground lg:text-sm">
            {title}
          </p>
          <h2 className="mt-2 text-2xl font-bold text-foreground lg:text-3xl">
            {value}
          </h2>
          <p className="mt-1.5 text-xs text-muted-foreground lg:text-sm">
            {description}
          </p>
        </div>

        <div className="rounded-md border border-border bg-secondary p-2.5 text-primary">
          <Icon size={20} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
