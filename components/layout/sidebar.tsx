"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useLanguage } from "@/components/shared/language-provider";
import { useIsAppInstalled } from "@/components/shared/use-app-installed";

import {
  History,
  Settings,
  Smartphone,
  Code2,
  Terminal,
  LogOut,
  LayoutDashboard,
} from "lucide-react";

interface SidebarProps {
  onNavigate?: () => void;
}

export default function Sidebar({ onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { t, locale } = useLanguage();
  const isAppInstalled = useIsAppInstalled();

  const menus = [
    {
      title: locale === "id" ? "AI Assistant" : "AI Assistant",
      href: "/ai-assistant",
      icon: Terminal,
    },
    {
      title: "AI Code Studio",
      href: "/ai-code",
      icon: Code2,
    },
    {
      title: locale === "id" ? "Ringkasan" : "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      title: t.history,
      href: "/history",
      icon: History,
    },
    {
      title: t.settings,
      href: "/settings",
      icon: Settings,
    },
  ];

  return (
    <aside className="flex h-full w-[280px] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:h-screen lg:w-72">
      <div className="border-b border-sidebar-border px-4 py-4 lg:px-5 lg:py-5">
        <Link
          href="/ai-assistant"
          onClick={onNavigate}
          className="flex items-center gap-3 min-h-[44px]"
        >
          <Image
            src="/logo-dna.png"
            alt="Logo DNA AI"
            width={36}
            height={36}
            className="h-9 w-9 rounded-md object-contain"
          />
          <div className="min-w-0">
            <span className="block truncate text-base font-bold text-sidebar-foreground">
              DNA AI
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {t.advertisingPlatform}
            </span>
          </div>
        </Link>
      </div>

      <nav
        aria-label="Navigasi utama"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        {menus.map((menu) => {
          const Icon = menu.icon;
          const active =
            pathname === menu.href || pathname.startsWith(`${menu.href}/`);

          return (
            <Link
              key={menu.href}
              href={menu.href}
              onClick={onNavigate}
              className={`flex min-h-[44px] items-center gap-3 rounded-md px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
              }`}
            >
              <Icon size={18} aria-hidden="true" className="shrink-0" />
              <span className="truncate">{menu.title}</span>
            </Link>
          );
        })}

        {!isAppInstalled && (
          <Link
            href="/download"
            onClick={onNavigate}
            className="mt-2 flex min-h-[44px] items-center gap-3 rounded-md border border-border bg-card px-3.5 py-2.5 text-sm font-medium text-foreground transition hover:bg-accent"
          >
            <Smartphone size={18} aria-hidden="true" className="shrink-0 text-primary" />
            <span className="truncate">
              {locale === "id" ? "Unduh Aplikasi" : "Download App"}
            </span>
          </Link>
        )}
      </nav>

      <div className="border-t border-sidebar-border p-3.5 space-y-2.5">
        {session?.user?.email && (
          <div className="rounded-md border border-border bg-card px-3 py-2.5">
            <p className="truncate text-xs font-semibold text-card-foreground">
              {session.user.name || "Pengguna Gmail"}
            </p>
            <p className="truncate font-mono text-[11px] text-muted-foreground">
              {session.user.email}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground transition hover:bg-accent"
        >
          <LogOut size={15} aria-hidden="true" />
          <span>{locale === "id" ? "Ganti Akun Gmail" : "Switch Gmail Account"}</span>
        </button>
      </div>
    </aside>
  );
}
