import Image from "next/image";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-8 border-t border-border bg-background px-4 py-8 text-foreground sm:px-6 md:px-10">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-3">
            <Image
              src="/logo-dna.png"
              alt="Logo DNA AI"
              width={36}
              height={36}
              className="rounded-md object-contain"
            />
            <span className="text-base font-bold text-foreground">
              DNA AI Platform
            </span>
          </div>
          <p className="mt-2.5 max-w-xs text-sm text-muted-foreground">
            Asisten AI, riset web, generator dokumen, desain visual, dan studio kode dalam satu ruang kerja.
          </p>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Menu Utama
          </h4>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/ai-assistant" className="text-foreground hover:text-primary hover:underline">
                AI Assistant
              </Link>
            </li>
            <li>
              <Link href="/ai-code" className="text-foreground hover:text-primary hover:underline">
                AI Code Studio
              </Link>
            </li>
            <li>
              <Link href="/history" className="text-foreground hover:text-primary hover:underline">
                Riwayat
              </Link>
            </li>
            <li>
              <Link href="/settings" className="text-foreground hover:text-primary hover:underline">
                Pengaturan Akun
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Perangkat & Akun
          </h4>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/download" className="text-foreground hover:text-primary hover:underline">
                Unduh Android APK & Windows EXE
              </Link>
            </li>
            <li>
              <Link href="/profile" className="text-foreground hover:text-primary hover:underline">
                Profil Gmail
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
