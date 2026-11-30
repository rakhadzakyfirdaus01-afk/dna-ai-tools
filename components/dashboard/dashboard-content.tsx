"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useLanguage } from "@/components/shared/language-provider";

import {
  Bug,
  Image,
  Palette,
  Activity,
  Clapperboard,
  FileText,
  ScanText,
  Languages,
} from "lucide-react";

import StatCard from "./stat-card";
import UsageChart from "./usage-chart";
import ActivityCard from "./activity-card";
import QuickAction from "./quick-action";

interface Stats {
  totalRequests: number;
  debugSessions: number;
  generatedImages: number;
  aiDesigns: number;
  aiAnimations: number;
  aiDocuments: number;
  aiOCR: number;
  aiTranslator: number;
}

const initialStats: Stats = {
  totalRequests: 0,
  debugSessions: 0,
  generatedImages: 0,
  aiDesigns: 0,
  aiAnimations: 0,
  aiDocuments: 0,
  aiOCR: 0,
  aiTranslator: 0,
};

export default function DashboardContent() {
  const { data: session } = useSession();
  const { t } = useLanguage();

  const [stats, setStats] = useState<Stats>(initialStats);

  useEffect(() => {
    const controller = new AbortController();

    async function getStats() {
      try {
        const response = await fetch("/api/dashboard/stats", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Failed to load stats: ${response.status}`);
        }

        const data = await response.json();

        setStats({
          totalRequests: data.totalRequests ?? 0,
          debugSessions: data.debugSessions ?? 0,
          generatedImages: data.generatedImages ?? 0,
          aiDesigns: data.aiDesigns ?? 0,
          aiAnimations: data.aiAnimations ?? 0,
          aiDocuments: data.aiDocuments ?? 0,
          aiOCR: data.aiOCR ?? 0,
          aiTranslator: data.aiTranslator ?? 0,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        console.error("Failed loading dashboard stats:", error);
      }
    }

    getStats();

    return () => {
      controller.abort();
    };
  }, []);

  return (
    <div className="space-y-5 lg:space-y-8">
      {/* Welcome */}

      <div className="rounded-lg border border-border bg-card p-5 lg:p-8">
        <p className="text-sm text-muted-foreground lg:text-base">
          {t.welcomeBack}
        </p>

        <h1 className="mt-1.5 break-words text-2xl font-bold text-foreground lg:text-3xl">
          {session?.user?.name ?? "Pengguna"}
        </h1>

        <p className="mt-2 text-sm text-muted-foreground lg:text-base">
          {t.welcomeDescription}
        </p>

        {session?.user?.email && (
          <p className="mt-2 break-all font-mono text-xs text-primary lg:text-sm">
            {session.user.email}
          </p>
        )}
      </div>

      {/* Stats */}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5 xl:grid-cols-4">
        <StatCard
          title={t.aiRequests}
          value={stats.totalRequests.toString()}
          description={t.totalAiRequests}
          icon={Activity}
        />

        <StatCard
          title={t.techAssistant}
          value={stats.debugSessions.toString()}
          description={t.techAssistantUsage}
          icon={Bug}
        />

        <StatCard
          title={t.generatedImages}
          value={stats.generatedImages.toString()}
          description={t.imagePromptUsage}
          icon={Image}
        />

        <StatCard
          title={t.aiDesigns}
          value={stats.aiDesigns.toString()}
          description={t.aiDesignUsage}
          icon={Palette}
        />

        <StatCard
          title={t.aiAnimation}
          value={stats.aiAnimations.toString()}
          description={t.animationGenerations}
          icon={Clapperboard}
        />

        <StatCard
          title={t.aiDocument}
          value={stats.aiDocuments.toString()}
          description={t.documentAnalysis}
          icon={FileText}
        />

        <StatCard
          title={t.aiOcr}
          value={stats.aiOCR.toString()}
          description={t.ocrAnalysis}
          icon={ScanText}
        />

        <StatCard
          title={t.aiTranslator}
          value={stats.aiTranslator.toString()}
          description={t.translationRequests}
          icon={Languages}
        />
      </div>

      {/* Chart */}

      <UsageChart />

      {/* Bottom Section */}

      <div className="grid gap-4 lg:gap-6 xl:grid-cols-2">
        <ActivityCard />
        <QuickAction />
      </div>
    </div>
  );
}