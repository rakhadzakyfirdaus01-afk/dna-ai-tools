import { ArrowRight } from "lucide-react";
import Link from "next/link";

export default function HeroBanner() {
  return (
    <div className="rounded-lg border border-border bg-card p-6 lg:p-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold leading-tight text-foreground lg:text-4xl">
          Ruang Kerja DNA AI
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Kelola percakapan asisten AI, pembuat kode, desain visual, analisis dokumen, dan riwayat akun Gmail dalam satu tempat.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/ai-assistant"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-95"
          >
            <span>Buka AI Assistant</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>

          <Link
            href="/history"
            className="inline-flex min-h-[44px] items-center rounded-md border border-border bg-secondary px-5 py-2.5 text-sm font-semibold text-foreground transition hover:bg-accent"
          >
            Riwayat Akun
          </Link>
        </div>
      </div>
    </div>
  );
}
