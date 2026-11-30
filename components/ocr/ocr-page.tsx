"use client";

import { useState } from "react";
import {
  ScanText,
  Upload,
  Play,
  Copy,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { addNotification } from "@/components/notifications/notification-store";
import { useLanguage } from "@/components/shared/language-provider";

export default function OcrPage() {
  const { t } = useLanguage();

  const [image, setImage] = useState<File | null>(null);
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  async function analyze() {
    if (!image) {
      toast.error(t.pleaseSelectImage);
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();

      formData.append("image", image);
      formData.append("prompt", prompt);

      const res = await fetch("/api/ocr", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || t.ocrFailed);
      }

      setResult(data.result);

      addNotification({
        feature: t.ocrFeatureName,
        title: t.ocrCompleted,
        message: t.ocrResultReady,
        type: "success",
        result: data.result,
      });

      toast.success(t.ocrCompleted);
    } catch (error) {
      console.error(error);

      toast.error(t.failedToProcessImage);
    } finally {
      setLoading(false);
    }
  }

  function clearAll() {
    setImage(null);
    setPrompt("");
    setResult("");

    toast.success(t.clear);
  }

  async function copyResult() {
    if (!result) return;

    try {
      await navigator.clipboard.writeText(result);

      toast.success(t.copied);
    } catch (error) {
      console.error(error);

      toast.error(t.failedToCopy);
    }
  }

  return (
    <div className="space-y-5 lg:space-y-8">
      <div className="rounded-lg border border-border bg-card p-5 lg:p-8">
        <div className="flex items-start gap-3 lg:items-center lg:gap-4">
          <div className="rounded-md border border-border bg-secondary p-2.5 text-primary lg:p-3">
            <ScanText size={24} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground lg:text-3xl">
              {t.ocrTitle}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground lg:text-base">
              {t.ocrDescription}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:gap-6 xl:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-4 lg:p-6">
          <label className="mb-4 flex h-36 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-border bg-secondary transition hover:border-primary lg:mb-5 lg:h-44">
            <Upload size={30} className="mb-2.5 text-primary" aria-hidden="true" />
            <p className="font-semibold text-foreground">{t.uploadImage}</p>
            <p className="mt-1.5 text-sm text-muted-foreground">{t.imageFormats}</p>
            {image && (
              <p className="mt-3 break-all text-center font-mono text-xs text-primary">
                {image.name}
              </p>
            )}
            <input
              hidden
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp"
              onChange={(e) => setImage(e.target.files?.[0] || null)}
            />
          </label>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={t.askAboutImage}
            aria-label={t.askAboutImage}
            className="h-44 w-full resize-none rounded-md border border-border bg-input p-4 text-foreground outline-none focus:border-primary lg:h-52 lg:p-5"
          />

          <div className="mt-4 flex flex-col gap-3 lg:mt-5 lg:flex-row">
            <button
              type="button"
              onClick={analyze}
              disabled={loading}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 font-semibold text-primary-foreground transition hover:opacity-95 disabled:opacity-50 lg:w-auto lg:px-6"
            >
              <Play size={16} aria-hidden="true" />
              <span>{loading ? t.analyzing : t.analyze}</span>
            </button>

            <button
              type="button"
              onClick={clearAll}
              disabled={!image && !prompt && !result}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-border bg-secondary px-5 py-2.5 font-semibold text-foreground transition hover:bg-accent disabled:opacity-50 lg:w-auto lg:px-6"
            >
              <Trash2 size={16} aria-hidden="true" />
              <span>{t.clear}</span>
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4 lg:p-6">
          <div className="mb-4 flex justify-end lg:mb-5">
            <button
              type="button"
              onClick={copyResult}
              disabled={!result}
              title={t.copyResult}
              aria-label={t.copyResult}
              className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-secondary text-foreground transition hover:bg-accent disabled:opacity-50"
            >
              <Copy size={18} />
            </button>
          </div>

          {result ? (
            <div className="h-[320px] overflow-auto rounded-md border border-border bg-secondary p-4 lg:h-[500px] lg:p-5">
              <pre className="whitespace-pre-wrap break-words text-sm leading-7 text-foreground">
                {result}
              </pre>
            </div>
          ) : (
            <div className="flex h-[320px] items-center justify-center rounded-md border border-dashed border-border bg-secondary lg:h-[500px]">
              <div className="px-4 text-center">
                <ScanText size={42} className="mx-auto mb-4 text-muted-foreground" aria-hidden="true" />
                <h2 className="text-xl font-bold text-foreground lg:text-2xl">
                  {t.ocrAnalyzer}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground lg:text-base">
                  {t.uploadImageToAnalyze}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}