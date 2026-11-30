"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { useLanguage } from "@/components/shared/language-provider";

export default function AIAnimationPage() {
  const { locale } = useLanguage();
  const router = useRouter();

  function openVeo() {
    window.open("https://deepmind.google/models/veo/", "_blank", "noopener,noreferrer");
  }

  return (
    <div className="min-h-screen bg-background p-4 text-foreground lg:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold lg:text-3xl">
              {locale === "id" ? "Animasi AI" : "AI Animation"}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground lg:text-base">
              {locale === "id"
                ? "Buat konsep animasi dan video AI menggunakan Google Veo."
                : "Create AI videos using Google Veo."}
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push("/ai-assistant")}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-accent"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>
              {locale === "id" ? "Kembali ke AI Asisten" : "Back to AI Assistant"}
            </span>
          </button>
        </div>

        <div className="rounded-lg border border-border bg-card p-6 lg:p-8">
          <h2 className="text-lg font-semibold text-foreground lg:text-xl">
            {locale === "id" ? "Google Veo Video AI" : "Google Veo Video AI"}
          </h2>

          <p className="mt-2.5 max-w-2xl text-sm text-muted-foreground lg:text-base">
            {locale === "id"
              ? "Akses halaman resmi model video generatif Google Veo di tab baru."
              : "Open the official Google Veo generative video portal in a new tab."}
          </p>

          <button
            type="button"
            onClick={openVeo}
            className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-95"
          >
            <span>{locale === "id" ? "Buka Google Veo" : "Open Google Veo"}</span>
            <ExternalLink size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
