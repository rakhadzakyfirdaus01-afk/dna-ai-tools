"use client";

import { useEffect, useState } from "react";
import { Bug, ImageIcon, Palette, CheckCircle2 } from "lucide-react";
import { useLanguage } from "@/components/shared/language-provider";

type Activity = {
  title: string;
  feature: string;
  createdAt: string;
};

export default function ActivityCard() {
  const { locale } = useLanguage();
  const [activities, setActivities] = useState<
    {
      title: string;
      time: string;
      icon: typeof Bug;
    }[]
  >([]);

  useEffect(() => {
    async function getActivities() {
      try {
        const response = await fetch("/api/dashboard/activity");
        if (!response.ok) return;
        const data: Activity[] = await response.json();
        if (!Array.isArray(data)) return;

        setActivities(
          data.map((item) => ({
            title: item.title,
            time: new Date(item.createdAt).toLocaleString(
              locale === "id" ? "id-ID" : "en-US"
            ),
            icon:
              item.feature === "AI Debugger"
                ? Bug
                : item.feature === "Image Prompt"
                ? ImageIcon
                : item.feature === "AI Design"
                ? Palette
                : CheckCircle2,
          }))
        );
      } catch (error) {
        console.log("Failed loading activity:", error);
      }
    }

    getActivities();
  }, [locale]);

  return (
    <div className="rounded-lg border border-border bg-card p-4 lg:p-6">
      <h2 className="mb-4 text-lg font-semibold text-foreground lg:mb-5 lg:text-xl">
        {locale === "id" ? "Aktivitas Terbaru" : "Recent Activity"}
      </h2>

      {activities.length === 0 ? (
        <p className="py-6 text-sm text-muted-foreground">
          {locale === "id"
            ? "Belum ada aktivitas tercatat untuk akun Gmail ini."
            : "No recorded activity for this Gmail account yet."}
        </p>
      ) : (
        <div className="space-y-2.5">
          {activities.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={index}
                className="flex items-start gap-3 rounded-md border border-border bg-secondary p-3 lg:gap-4"
              >
                <div className="rounded-sm border border-border bg-card p-2 text-primary">
                  <Icon size={17} aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-medium text-foreground lg:text-base">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.time}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
