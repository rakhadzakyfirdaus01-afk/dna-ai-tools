"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import Image from "next/image";
import { ProfileAvatar } from "@/components/profile/profile-media";

import LanguageSwitcher from "@/components/shared/language-switcher";
import { useLanguage } from "@/components/shared/language-provider";

import {
  Search,
  Bell,
  Menu,
} from "lucide-react";

interface HeaderProps {
  mobileMenu: boolean;
  setMobileMenu: React.Dispatch<
    React.SetStateAction<boolean>
  >;
}

export default function Header({
  mobileMenu,
  setMobileMenu,
}: HeaderProps) {
  const router = useRouter();

  const { t } = useLanguage();

  const { data: session } = useSession();

  const [profileImage, setProfileImage] = useState<string | null>(
    session?.user?.image ?? null
  );

  useEffect(() => {
    async function loadProfileImage() {
      const response = await fetch("/api/profile");

      if (!response.ok) return;

      const data = await response.json();

      if (data.image) {
        setProfileImage(data.image);
      }
    }

    loadProfileImage();
  }, []);

  const today = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const [search, setSearch] = useState("");

  const [open, setOpen] = useState(false);

  const menus = [
    {
      name: "Dashboard",
      path: "/dashboard",
    },
    {
      name: "AI Debugger",
      path: "/ai-debugger",
    },
    {
      name: "Image Prompt",
      path: "/image-prompt",
    },
    {
      name: "AI Design",
      path: "/ai-design",
    },
    {
      name: "AI Animation",
      path: "/ai-animation",
    },
    {
      name: "AI Arcade",
      path: "/ai-arcade",
    },
    {
      name: "Showcase",
      path: "/showcase",
    },
    {
      name: "History",
      path: "/history",
    },
    {
      name: "Settings",
      path: "/settings",
    },
  ];

  const result = menus.filter((item) =>
    item.name
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-[var(--navbar-bg)] text-foreground backdrop-blur">
      <div className="flex h-16 items-center justify-between px-3 lg:h-20 lg:px-8">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenu(!mobileMenu)}
            className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-secondary text-foreground transition hover:bg-accent lg:hidden"
            aria-label="Toggle Menu"
          >
            <Menu size={20} />
          </button>

          <div>
            <p className="hidden text-xs text-muted-foreground lg:block lg:text-sm">
              {today}
            </p>
            <h1 className="mt-0.5 text-lg font-bold text-foreground lg:text-2xl">
              DNA AI Platform
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5 lg:gap-4">
          <div className="scale-95 lg:scale-100">
            <LanguageSwitcher />
          </div>

          <div className="relative hidden lg:block">
            <div className="flex h-11 w-80 items-center gap-3 rounded-md border border-border bg-secondary px-4">
              <Search size={18} className="text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                placeholder={t.search}
                className="w-full bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
              />
            </div>

            {open && search && (
              <div className="absolute left-0 top-14 w-80 rounded-md border border-border bg-card p-2 shadow-lg">
                {result.length > 0 ? (
                  result.map((item) => (
                    <button
                      type="button"
                      key={item.path}
                      onClick={() => {
                        router.push(item.path);
                        setSearch("");
                        setOpen(false);
                      }}
                      className="min-h-[44px] w-full rounded-md px-4 py-2 text-left text-foreground hover:bg-accent"
                    >
                      {item.name}
                    </button>
                  ))
                ) : (
                  <p className="px-4 py-3 text-sm text-muted-foreground">
                    Tidak ditemukan.
                  </p>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(new CustomEvent("open-notifications"));
            }}
            title="Notifikasi"
            aria-label="Notifikasi"
            className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-secondary text-foreground transition hover:bg-accent"
          >
            <Bell size={18} />
          </button>

          <div className="flex items-center gap-3">
            <div className="hidden text-right lg:block">
              <p className="text-sm font-semibold text-foreground">
                {session?.user?.name ?? "Pengguna"}
              </p>
              {session?.user?.email && (
                <p className="text-xs font-mono text-muted-foreground">
                  {session.user.email}
                </p>
              )}
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="text-xs font-semibold text-primary hover:underline"
              >
                {t.logout}
              </button>
            </div>

            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary text-base font-bold text-foreground lg:h-11 lg:w-11">
              {profileImage ? (
                <ProfileAvatar
                  src={profileImage}
                  alt="Profile"
                  size={44}
                  className="h-full w-full"
                  showLiveBadge={false}
                />
              ) : (
                session?.user?.name?.charAt(0) ?? "U"
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}