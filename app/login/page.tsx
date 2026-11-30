"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import { AlertCircle, Download, Loader2, Moon, Sun } from "lucide-react";
import GoogleIcon from "@/components/shared/google-icon";

function mapAuthError(code: string | null): string | null {
  if (!code) return null;
  switch (code) {
    case "AccessDenied":
      return "Masuk ditolak. Pastikan akun Gmail kamu terverifikasi lalu coba pilih kembali.";
    case "OAuthSignin":
    case "OAuthCallback":
    case "OAuthCreateAccount":
    case "Callback":
      return "Gagal menghubungkan ke layanan Google OAuth. Silakan coba masuk lagi dengan Gmail.";
    case "Configuration":
      return "Konfigurasi Google OAuth belum lengkap di server.";
    default:
      return "Autentikasi belum berhasil. Pilih kembali akun Gmail kamu untuk melanjutkan.";
  }
}

export default function LoginPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (status === "authenticated" && session) {
      router.replace("/ai-assistant");
    }
  }, [status, session, router]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const err = sp.get("error");
      const msg = mapAuthError(err);
      if (msg) {
        setErrorMsg(msg);
      }
    }
  }, []);

  async function handleGoogleLogin() {
    setErrorMsg(null);
    setLoading(true);
    try {
      await signIn("google", { callbackUrl: "/ai-assistant" });
    } catch {
      setLoading(false);
      setErrorMsg("Tidak dapat membuka halaman masuk Google. Silakan coba lagi.");
    }
  }

  const isDark = !mounted || resolvedTheme !== "light";

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <a
        href="#login-card"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Langsung ke kartu masuk
      </a>

      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Image
              src="/logo-dna.png"
              alt="Logo DNA AI"
              width={28}
              height={28}
              priority
              className="object-contain"
            />
            <span className="text-base font-bold tracking-tight text-foreground">
              DNA AI Platform
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/download"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2 text-sm font-medium text-foreground hover:bg-accent"
            >
              <Download size={16} aria-hidden="true" />
              <span>Unduh Aplikasi</span>
            </Link>

            <button
              type="button"
              onClick={() => setTheme(isDark ? "light" : "dark")}
              aria-label={isDark ? "Ubah ke tema terang" : "Ubah ke tema gelap"}
              title={isDark ? "Tema Terang" : "Tema Gelap"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-accent"
            >
              {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-10 sm:px-6 lg:py-16">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <section className="space-y-6">
            <h1
              className="font-extrabold tracking-tight text-foreground"
              style={{ fontSize: "clamp(1.85rem, 3.6vw, 2.75rem)", lineHeight: 1.12 }}
            >
              Masuk ke DNA AI hanya dengan akun Gmail
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
              Autentikasi memakai Google Sign-In tanpa kata sandi atau PIN lokal. Di HP teman maupun perangkatmu sendiri, cukup pilih alamat Gmail yang aktif di perangkat tersebut.
            </p>

            <div className="border-t border-border pt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <h2 className="text-sm font-bold text-foreground">
                  Riwayat terpisah per Gmail
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Setiap alamat Gmail menyimpan riwayat chat, file unggahan, dan pengaturan tampilan di ruang akunnya sendiri.
                </p>
              </div>

              <div className="space-y-1.5">
                <h2 className="text-sm font-bold text-foreground">
                  Pilih akun sebelum masuk
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Google selalu menampilkan daftar akun di perangkat agar kamu atau temanmu masuk memakai Gmail masing-masing.
                </p>
              </div>
            </div>
          </section>

          <section
            id="login-card"
            aria-labelledby="login-heading"
            className="w-full rounded-lg border border-border bg-card p-6 sm:p-8"
          >
            <div className="border-l-2 border-primary pl-3.5">
              <h2
                id="login-heading"
                className="text-xl font-bold tracking-tight text-card-foreground"
              >
                Lanjutkan dengan Gmail
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Akun terdaftar otomatis saat kamu memilih Gmail di layar berikutnya.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-6 flex items-start gap-2.5 rounded-md border border-red-500 bg-secondary p-3.5 text-sm text-foreground"
              >
                <AlertCircle
                  size={18}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-primary"
                />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="mt-7 space-y-4">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-md border border-border bg-primary px-5 py-3 text-base font-bold text-primary-foreground transition hover:opacity-95 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} aria-hidden="true" className="animate-spin" />
                    <span>Membuka halaman Google...</span>
                  </>
                ) : (
                  <>
                    <span className="flex h-7 w-7 items-center justify-center rounded-sm bg-white">
                      <GoogleIcon className="h-4 w-4" />
                    </span>
                    <span>Masuk dengan Gmail</span>
                  </>
                )}
              </button>

              <p className="text-xs leading-relaxed text-muted-foreground">
                Halaman resmi Google akan meminta izin membaca nama dan alamat Gmail milikmu. DNA AI tidak menerima atau menyimpan kata sandi Google.
              </p>
            </div>

            <div className="mt-7 border-t border-border pt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="text-muted-foreground">
                Ingin pasang sebagai aplikasi?
              </span>
              <Link
                href="/download"
                className="font-semibold text-primary underline underline-offset-4 hover:opacity-85"
              >
                Unduh Android / Windows
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
