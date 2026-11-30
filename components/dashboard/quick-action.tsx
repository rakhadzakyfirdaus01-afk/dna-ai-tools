"use client";

import Link from "next/link";
import {
  Bug,
  ImageIcon,
  Palette,
  Clapperboard,
  FileText,
  ScanText,
  Languages,
  ArrowRight,
  Gamepad2,
  FolderOpen,
} from "lucide-react";

import { useLanguage } from "@/components/shared/language-provider";

const actions = [
  {
    titleId: "Asisten AI",
    titleEn: "AI Debugger",
    descriptionId: "Analisis dan perbaiki kode secara instan.",
    descriptionEn: "Analyze and fix your code instantly.",
    href: "/ai-debugger",
    icon: Bug,
  },
  {
    titleId: "Prompt Gambar",
    titleEn: "Image Prompt",
    descriptionId: "Buat prompt untuk model gambar AI.",
    descriptionEn: "Generate prompts for AI image models.",
    href: "/image-prompt",
    icon: ImageIcon,
  },
  {
    titleId: "Desain AI",
    titleEn: "AI Design",
    descriptionId: "Desain grafis & hapus background foto produk.",
    descriptionEn: "Graphic design & background remover.",
    href: "/ai-design",
    icon: Palette,
  },
  {
    titleId: "Animasi AI",
    titleEn: "AI Animation",
    descriptionId: "Buat konsep animasi dan prompt video.",
    descriptionEn: "Generate animation ideas with AI.",
    href: "/ai-animation",
    icon: Clapperboard,
  },
  {
    titleId: "Arcade Game",
    titleEn: "AI Arcade",
    descriptionId: "Mainkan game mini langsung di browser.",
    descriptionEn: "Play browser games directly.",
    href: "/ai-arcade",
    icon: Gamepad2,
  },
  {
    titleId: "Galeri Prompt",
    titleEn: "Prompt Gallery",
    descriptionId: "Kumpulan template prompt desain dan kode.",
    descriptionEn: "Curated templates for design and code.",
    href: "/showcase",
    icon: FolderOpen,
  },
  {
    titleId: "Dokumen AI",
    titleEn: "AI Document",
    descriptionId: "Analisis dokumen PDF, DOCX, dan TXT.",
    descriptionEn: "Analyze PDF, DOCX, and TXT documents.",
    href: "/ai-document",
    icon: FileText,
  },
  {
    titleId: "Pengenal Teks",
    titleEn: "AI OCR",
    descriptionId: "Ekstrak teks dari gambar.",
    descriptionEn: "Extract text from images.",
    href: "/ai-ocr",
    icon: ScanText,
  },
  {
    titleId: "Penerjemah",
    titleEn: "AI Translator",
    descriptionId: "Terjemahkan teks ke berbagai bahasa.",
    descriptionEn: "Translate text into multiple languages.",
    href: "/ai-translator",
    icon: Languages,
  },
];

export default function QuickAction() {
  const { locale } = useLanguage();

  return (
    <div className="rounded-lg border border-border bg-card p-4 lg:p-6">
      <h2 className="mb-4 text-lg font-semibold text-foreground lg:mb-5 lg:text-xl">
        {locale === "id" ? "Aksi Cepat" : "Quick Actions"}
      </h2>

      <div className="space-y-2.5">
        {actions.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex min-h-[56px] items-center justify-between rounded-md border border-border bg-secondary p-3 transition hover:border-primary lg:p-3.5"
            >
              <div className="flex items-center gap-3 lg:gap-4">
                <div className="rounded-sm border border-border bg-card p-2 text-primary">
                  <Icon size={18} aria-hidden="true" />
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-foreground lg:text-base">
                    {locale === "id" ? item.titleId : item.titleEn}
                  </h3>
                  <p className="text-xs text-muted-foreground lg:text-sm">
                    {locale === "id" ? item.descriptionId : item.descriptionEn}
                  </p>
                </div>
              </div>

              <ArrowRight
                size={18}
                aria-hidden="true"
                className="text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary"
              />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
