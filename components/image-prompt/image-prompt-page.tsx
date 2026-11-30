"use client";

import { useEffect, useState } from "react";
import {
  Copy,
  Trash2,
  ImagePlus,
} from "lucide-react";
import { toast } from "sonner";
import { addNotification } from "@/components/notifications/notification-store";
import { useLanguage } from "@/components/shared/language-provider";

export default function ImagePromptPage() {
  const { locale } = useLanguage();

  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (!image) {
      setPreviewUrl("");
      return;
    }

    const objectUrl = URL.createObjectURL(image);

    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [image]);

  function handleFileChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    if (!file) return;

    setImage(file);

    toast.success(
      locale === "id"
        ? `Dipilih: ${file.name}`
        : `Selected: ${file.name}`
    );
  }

  async function generate() {
    if (!image) {
      toast.error(
        locale === "id"
          ? "Silakan pilih gambar terlebih dahulu!"
          : "Please choose an image first!"
      );

      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();

      formData.append("image", image);
      formData.append("prompt", prompt);

      const res = await fetch("/api/image-prompt", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error ||
            (locale === "id"
              ? "Gagal membuat prompt"
              : "Failed to generate prompt")
        );
      }

      setResult(data.result);

      addNotification({
        feature: "Image Prompt Generator",
        title:
          locale === "id"
            ? "Generator Prompt Gambar selesai"
            : "Image Prompt Generator selesai",
        message:
          locale === "id"
            ? "Prompt gambar berhasil dibuat dan siap dilihat."
            : "Image prompt has been generated and is ready to view.",
        type: "success",
        result: data.result,
      });

      toast.success(
        locale === "id"
          ? "Prompt berhasil dibuat!"
          : "Prompt generated!"
      );
    } catch (error) {
      console.error(error);

      toast.error(
        locale === "id"
          ? "Gagal membuat prompt!"
          : "Failed to generate prompt!"
      );
    } finally {
      setLoading(false);
    }
  }

  function clearAll() {
    setPrompt("");
    setResult("");
    setImage(null);
    setPreviewUrl("");

    toast.success(
      locale === "id"
        ? "Berhasil dibersihkan!"
        : "Cleared!"
    );
  }

  async function copyResult() {
    if (!result) return;

    try {
      await navigator.clipboard.writeText(result);

      toast.success(
        locale === "id"
          ? "Berhasil disalin!"
          : "Copied!"
      );
    } catch (error) {
      console.error(error);

      toast.error(
        locale === "id"
          ? "Gagal menyalin!"
          : "Failed to copy!"
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 lg:items-center">
        <ImagePlus className="mt-1 text-primary lg:mt-0" size={24} aria-hidden="true" />
        <div>
          <h1 className="text-2xl font-bold text-foreground lg:text-3xl">
            {locale === "id"
              ? "Generator Prompt Gambar"
              : "Image Prompt Generator"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground lg:text-base">
            {locale === "id"
              ? "Buat prompt gambar dari referensi foto atau instruksi."
              : "Generate prompts for image models."}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-lg border border-dashed border-border bg-card p-4 lg:p-6">
          <label
            htmlFor="image-upload"
            className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-95 lg:w-auto"
          >
            <ImagePlus size={18} aria-hidden="true" />
            <span>{locale === "id" ? "Pilih Gambar" : "Choose Image"}</span>
          </label>

          <input
            id="image-upload"
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            className="hidden"
            onChange={handleFileChange}
          />

          {previewUrl && (
            <>
              <div className="mt-5 overflow-hidden rounded-md border border-border">
                <img
                  src={previewUrl}
                  alt={locale === "id" ? "Pratinjau" : "Preview"}
                  className="h-56 w-full object-cover"
                />
              </div>
              <p className="mt-3 break-all font-mono text-xs text-primary">
                {locale === "id" ? "File Dipilih:" : "Selected File:"} {image?.name}
              </p>
            </>
          )}
        </div>

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          aria-label="Instruksi tambahan"
          placeholder={
            locale === "id"
              ? "Instruksi tambahan (opsional)..."
              : "Additional instructions (optional)..."
          }
          className="h-32 w-full rounded-md border border-border bg-input p-4 text-sm text-foreground outline-none transition focus:border-primary lg:h-40 lg:text-base"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:flex lg:flex-wrap">
        <button
          type="button"
          onClick={generate}
          disabled={loading}
          className="min-h-[44px] w-full rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-95 disabled:opacity-50 lg:w-auto"
        >
          {loading
            ? locale === "id"
              ? "Membuat..."
              : "Generating..."
            : locale === "id"
            ? "Buat Prompt"
            : "Generate"}
        </button>

        <button
          type="button"
          onClick={clearAll}
          disabled={!prompt && !result && !image}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-border bg-secondary px-5 py-2.5 text-sm font-semibold text-foreground transition hover:bg-accent disabled:opacity-50 lg:w-auto"
        >
          <Trash2 size={16} aria-hidden="true" />
          <span>{locale === "id" ? "Bersihkan" : "Clear"}</span>
        </button>

        <button
          type="button"
          onClick={copyResult}
          disabled={!result}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-border bg-secondary px-5 py-2.5 text-sm font-semibold text-foreground transition hover:bg-accent disabled:opacity-50 lg:w-auto"
        >
          <Copy size={16} aria-hidden="true" />
          <span>{locale === "id" ? "Salin" : "Copy"}</span>
        </button>
      </div>

      <div className="rounded-lg border border-border bg-card p-5">
        <h2 className="mb-4 text-lg font-semibold text-foreground">
          {locale === "id" ? "Prompt yang Dihasilkan" : "Generated Prompt"}
        </h2>

        <div className="min-h-[220px] whitespace-pre-wrap rounded-md border border-border bg-secondary p-4 text-sm leading-7 text-foreground lg:min-h-[300px] lg:text-base">
          {loading ? (
            <p className="text-muted-foreground">
              {locale === "id"
                ? "Sedang membuat prompt..."
                : "Generating your prompt..."}
            </p>
          ) : result ? (
            result
          ) : (
            <p className="text-muted-foreground">
              {locale === "id"
                ? "Prompt yang dihasilkan akan muncul di sini."
                : "Your generated prompt will appear here."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}