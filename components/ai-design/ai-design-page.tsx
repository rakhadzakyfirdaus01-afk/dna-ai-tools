"use client";

import { useState } from "react";
import {
  Download,
  Loader2,
  Palette,
} from "lucide-react";

type DesignResult = {
  success: boolean;
  result?: string;
  imageUrl?: string;
  error?: string;
  message?: string;
  aspectRatio?: string;
};

export default function AIDesignPage() {
  const [prompt, setPrompt] = useState("");
  const [designType, setDesignType] = useState("Auto");
  const [style, setStyle] = useState("Auto");
  const [template, setTemplate] = useState("Auto");
  const [size, setSize] = useState("Auto");
  const [color, setColor] = useState("Auto");

  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generateDesign() {
    if (!prompt.trim()) {
      setError("Silakan masukkan prompt desain terlebih dahulu.");
      return;
    }

    setLoading(true);
    setError("");
    setImageUrl("");

    try {
      const response = await fetch("/api/ai-design", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: prompt.trim(),
          designType,
          style,
          template,
          size,
          color,
          outputFormat: "PNG",
        }),
      });

      const data: DesignResult = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error ||
            data.message ||
            "Gagal membuat desain."
        );
      }

      const generatedImage =
        data.imageUrl || data.result;

      if (!generatedImage) {
        throw new Error(
          "Desain berhasil dibuat, tetapi gambar tidak ditemukan."
        );
      }

      setImageUrl(generatedImage);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat membuat desain."
      );
    } finally {
      setLoading(false);
    }
  }

  function downloadDesign() {
    if (!imageUrl) return;

    const link = document.createElement("a");
    link.href = imageUrl;
    link.download = "dna-ai-design.png";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.click();
  }

  return (
    <div className="min-h-[calc(100vh-120px)] px-4 py-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <div className="rounded-lg border border-border bg-card p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-md border border-border bg-secondary text-primary">
              <Palette size={24} aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground lg:text-3xl">
                AI Design
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Buat desain visual dari deskripsi teks.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-6">
          <h2 className="mb-1 text-xl font-bold text-foreground">Buat Desain</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Jelaskan secara detail desain yang ingin dibuat.
          </p>

          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            aria-label="Prompt desain"
            placeholder="Contoh: Poster lowongan kerja modern untuk posisi Frontend Developer"
            className="min-h-[180px] w-full resize-y rounded-md border border-border bg-input p-4 text-sm leading-6 text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary"
          />

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
            <SelectField
              label="Jenis Desain"
              value={designType}
              onChange={setDesignType}
              options={["Auto", "Poster", "Flyer", "Banner", "Brosur", "Logo", "Thumbnail", "Undangan", "Sosial Media"]}
            />
            <SelectField
              label="Gaya"
              value={style}
              onChange={setStyle}
              options={["Auto", "Modern", "Minimalis", "Profesional", "Luxury", "Cinematic", "Playful", "Photorealistic", "Illustration"]}
            />
            <SelectField
              label="Template"
              value={template}
              onChange={setTemplate}
              options={["Auto", "Clean", "Modern", "Elegant", "Bold", "Creative"]}
            />
            <SelectField
              label="Ukuran"
              value={size}
              onChange={setSize}
              options={["Auto", "Square", "Portrait", "Landscape", "Instagram Post", "Instagram Story", "YouTube Thumbnail"]}
            />
            <SelectField
              label="Warna"
              value={color}
              onChange={setColor}
              options={["Auto", "Merah", "Hijau", "Hitam", "Putih", "Emas", "Netral"]}
            />
          </div>

          {error && (
            <div className="mt-5 rounded-md border border-red-500 bg-secondary p-4 text-sm text-foreground">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={generateDesign}
            disabled={loading}
            className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground transition hover:opacity-95 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Sedang membuat desain...</span>
              </>
            ) : (
              <>
                <Palette size={18} />
                <span>Generate Desain</span>
              </>
            )}
          </button>
        </div>

        <div className="rounded-lg border border-border bg-card p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-foreground">Hasil Desain</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Hasil visual akan tampil di bawah.
              </p>
            </div>

            {imageUrl && (
              <button
                type="button"
                onClick={downloadDesign}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-border bg-secondary px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-accent"
              >
                <Download size={17} />
                <span>Unduh</span>
              </button>
            )}
          </div>

          <div className="flex min-h-[400px] items-center justify-center overflow-hidden rounded-md border border-border bg-secondary">
            {loading ? (
              <div className="flex flex-col items-center justify-center gap-4 text-center">
                <Loader2 size={36} className="animate-spin text-primary" />
                <div>
                  <p className="font-semibold text-foreground">Memproses desain</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Tunggu beberapa saat.
                  </p>
                </div>
              </div>
            ) : imageUrl ? (
              <img
                src={imageUrl}
                alt="Hasil desain AI"
                className="max-h-[900px] w-full object-contain"
              />
            ) : (
              <div className="px-6 text-center">
                <Palette size={44} className="mx-auto text-muted-foreground" aria-hidden="true" />
                <p className="mt-4 font-semibold text-foreground">Belum ada desain</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Masukkan prompt lalu tekan Generate Desain.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-foreground">
        {label}
      </label>

      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-[44px] w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}