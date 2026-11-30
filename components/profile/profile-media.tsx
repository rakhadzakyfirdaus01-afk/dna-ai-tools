"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Video, Image as ImageIcon } from "lucide-react";

/**
 * Deteksi apakah URL merupakan format video atau media live
 */
export function isVideoMediaUrl(url?: string | null): boolean {
  if (!url) return false;
  const cleanUrl = url.split("?")[0].toLowerCase();
  return (
    cleanUrl.endsWith(".mp4") ||
    cleanUrl.endsWith(".webm") ||
    cleanUrl.endsWith(".mov") ||
    cleanUrl.endsWith(".ogg") ||
    cleanUrl.endsWith(".m4v") ||
    url.includes("/video/upload/") ||
    url.includes("resource_type=video")
  );
}

/**
 * Deteksi apakah URL merupakan file GIF animasi
 */
export function isGifMediaUrl(url?: string | null): boolean {
  if (!url) return false;
  const cleanUrl = url.split("?")[0].toLowerCase();
  return cleanUrl.endsWith(".gif");
}

export interface ProfileAvatarProps {
  src?: string | null;
  alt?: string;
  size?: number; // width & height in px
  className?: string;
  showLiveBadge?: boolean;
  priority?: boolean;
}

/**
 * Komponen Avatar Cerdas:
 * Mendukung foto biasa (JPG, PNG, WebP) maupun Foto/Video Profil LIVE (MP4, WebM, GIF)
 * seperti fitur Video Profil di TikTok.
 */
export function ProfileAvatar({
  src,
  alt = "Profile Avatar",
  size = 96,
  className = "",
  showLiveBadge = true,
}: ProfileAvatarProps) {
  const isVideo = isVideoMediaUrl(src);
  const isGif = isGifMediaUrl(src);
  const isLive = isVideo || isGif;
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (isVideo && videoRef.current) {
      videoRef.current.play().catch(() => {
        // Autoplay may need muted
      });
    }
  }, [isVideo, src]);

  const displaySrc = src || "/logo-dna.png";

  return (
    <div
      className={`relative inline-block overflow-hidden rounded-full shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {isVideo ? (
        <video
          ref={videoRef}
          src={displaySrc}
          autoPlay
          loop
          muted
          playsInline
          className="h-full w-full object-cover"
        />
      ) : (
        <img
          src={displaySrc}
          alt={alt}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      )}

      {/* Badge "LIVE" jika foto profil berupa video/GIF */}
      {isLive && showLiveBadge && (
        <div className="absolute bottom-0 inset-x-0 flex items-center justify-center pointer-events-none pb-0.5">
          <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-red-600 text-[9px] font-black tracking-wider text-white uppercase shadow border border-white/20">
            <span className="h-1.5 w-1.5 rounded-full bg-white inline-block" />
            LIVE
          </span>
        </div>
      )}
    </div>
  );
}

export type ProfileBannerMode = "image" | "live";

export interface ProfileBannerConfig {
  enabled: boolean;
  mode: ProfileBannerMode;
  presetId: string;
  customUrl: string | null;
  customType?: "image" | "video";
  opacity: number;
}

export const DEFAULT_BANNER_CONFIG: ProfileBannerConfig = {
  enabled: true,
  mode: "live",
  presetId: "dna-matrix",
  customUrl: null,
  opacity: 0.9,
};

export const BANNER_STORAGE_KEY = "dna_profile_banner_config_v1";

/**
 * Daftar Preset Background Profil:
 * Termasuk preset Live Video/Animasi TikTok Style & Foto Biasa Estetik
 */
export const BANNER_PRESETS = [
  // --- PRESET LIVE (Animated Canvas Style) ---
  {
    id: "dna-matrix",
    name: "Carbon DNA Helix",
    mode: "live" as const,
    description: "Partikel DNA geometris hangat di atas latar matte carbon.",
    gradient: "from-stone-900 via-neutral-900 to-zinc-950",
    accentColor: "#FF734F",
    animationType: "dna-canvas",
  },
  {
    id: "neon-galaxy",
    name: "Amber Ember Flow",
    mode: "live" as const,
    description: "Partikel hangat mengalir halus di atas latar charcoal gelap.",
    gradient: "from-neutral-900 via-stone-900 to-zinc-950",
    accentColor: "#F59E0B",
    animationType: "galaxy-canvas",
  },
  {
    id: "aurora-wave",
    name: "Emerald Horizon Wave",
    mode: "live" as const,
    description: "Gelombang garis zamrud lembut di atas permukaan obsidian.",
    gradient: "from-emerald-950 via-neutral-950 to-zinc-950",
    accentColor: "#10B981",
    animationType: "aurora-canvas",
  },
  {
    id: "synthwave-sunset",
    name: "Terracotta Horizon Grid",
    mode: "live" as const,
    description: "Grid perspektif bernuansa vermilion dan batu hangat.",
    gradient: "from-orange-950 via-stone-950 to-neutral-950",
    accentColor: "#FF734F",
    animationType: "synthwave-canvas",
  },
  {
    id: "electric-cyber",
    name: "Gold Signal Pulse",
    mode: "live" as const,
    description: "Garis sinyal ritmis beraksen emas lembut tanpa warna biru.",
    gradient: "from-amber-950 via-neutral-950 to-stone-950",
    accentColor: "#D97706",
    animationType: "electric-canvas",
  },

  // --- PRESET FOTO BIASA (Static Matte Style) ---
  {
    id: "static-obsidian",
    name: "Deep Matte Carbon",
    mode: "image" as const,
    description: "Permukaan matte charcoal minimalis dengan garis heksagonal.",
    gradient: "from-neutral-900 via-zinc-950 to-black",
    accentColor: "#767268",
    pattern: "grid",
  },
  {
    id: "static-cyberpunk",
    name: "Warm Stone Minimal",
    mode: "image" as const,
    description: "Tekstur titik geometris bernuansa abu hangat dan vermilion.",
    gradient: "from-stone-900 via-neutral-900 to-zinc-950",
    accentColor: "#FF734F",
    pattern: "dots",
  },
  {
    id: "static-crimson",
    name: "Vermilion Matte",
    mode: "image" as const,
    description: "Aksen merah bata pekat dan arang gelap yang tegas.",
    gradient: "from-red-950 via-stone-950 to-neutral-950",
    accentColor: "#AD2E0F",
    pattern: "mesh",
  },
  {
    id: "static-emerald",
    name: "Emerald Forest Dark",
    mode: "image" as const,
    description: "Nuansa hijau hutan gelap dengan garis tipis presisi.",
    gradient: "from-emerald-950 via-neutral-950 to-stone-950",
    accentColor: "#10B981",
    pattern: "grid",
  },
];

/**
 * Komponen Banner Background Profil TikTok Style:
 * Ditampilkan di atas kartu Profil Pengguna.
 */
export function ProfileBannerView({
  config,
  height,
  className = "",
}: {
  config: ProfileBannerConfig;
  height?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const preset =
    BANNER_PRESETS.find((p) => p.id === config.presetId) ||
    BANNER_PRESETS[0];

  // Render canvas animasi untuk preset live
  useEffect(() => {
    if (!config.enabled) return;
    if (config.customUrl) return; // Jika ada custom upload, pakai media kustom
    if (config.mode !== "live") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = canvas.offsetWidth);
    let heightPx = (canvas.height = canvas.offsetHeight);

    const onResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      heightPx = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener("resize", onResize);

    // Particle setup berdasarkan animationType
    const animType = preset.animationType || "dna-canvas";
    const particleCount = animType === "galaxy-canvas" ? 45 : 30;
    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * heightPx,
      size: Math.random() * 2.5 + 1,
      speedX: (Math.random() - 0.5) * 1.2,
      speedY: (Math.random() - 0.5) * 0.8,
      hue: Math.random() * 60 + 170, // Cyan to blue to green
      alpha: Math.random() * 0.7 + 0.3,
    }));

    let frame = 0;

    const render = () => {
      frame++;
      ctx.clearRect(0, 0, width, heightPx);

      if (animType === "dna-canvas") {
        // Untaian DNA bergelombang melintang
        const strands = 2;
        const count = 35;
        const centerY = heightPx / 2;

        for (let i = 0; i < count; i++) {
          const x = (width / count) * i;
          const t = frame * 0.04 + i * 0.3;
          const y1 = centerY + Math.sin(t) * (heightPx * 0.32);
          const y2 = centerY + Math.sin(t + Math.PI) * (heightPx * 0.32);

          // Rung konektor DNA
          ctx.beginPath();
          ctx.moveTo(x, y1);
          ctx.lineTo(x, y2);
          ctx.strokeStyle = `rgba(255, 115, 79, ${0.15 + Math.abs(Math.cos(t)) * 0.25})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Node DNA 1
          ctx.beginPath();
          ctx.arc(x, y1, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 115, 79, ${0.6 + Math.sin(t) * 0.4})`;
          ctx.shadowColor = "#FF734F";
          ctx.shadowBlur = 4;
          ctx.fill();

          // Node DNA 2
          ctx.beginPath();
          ctx.arc(x, y2, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(16, 185, 129, ${0.6 - Math.sin(t) * 0.4})`;
          ctx.shadowColor = "#10B981";
          ctx.shadowBlur = 4;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      } else if (animType === "galaxy-canvas") {
        // Partikel hangat mengalir
        particles.forEach((p) => {
          p.x += p.speedX;
          p.y += p.speedY;
          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;
          if (p.y < 0) p.y = heightPx;
          if (p.y > heightPx) p.y = 0;

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(245, 158, 11, ${p.alpha})`;
          ctx.fill();
        });
      } else if (animType === "synthwave-canvas") {
        // Grid retro bergerak
        const gridSpacing = 28;
        const offset = (frame * 1.2) % gridSpacing;

        ctx.strokeStyle = "rgba(236, 72, 153, 0.25)";
        ctx.lineWidth = 1;

        // Garis horizontal bergerak
        for (let y = heightPx * 0.4 + offset; y < heightPx; y += gridSpacing) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }

        // Garis perspektif vertikal
        const centerX = width / 2;
        const vanishingY = heightPx * 0.35;
        for (let x = -width; x <= width * 2; x += gridSpacing * 1.5) {
          ctx.beginPath();
          ctx.moveTo(centerX, vanishingY);
          ctx.lineTo(x, heightPx);
          ctx.stroke();
        }
      } else {
        // Aurora / Electric Wave
        particles.forEach((p, idx) => {
          p.x += p.speedX * 1.2;
          p.y += Math.sin(frame * 0.05 + idx) * 0.5;
          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(16, 185, 129, ${p.alpha})`;
          ctx.shadowColor = "#10B981";
          ctx.shadowBlur = 7;
          ctx.fill();
          ctx.shadowBlur = 0;
        });
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
    };
  }, [config, preset]);

  if (!config.enabled) {
    return null;
  }

  const isCustomVideo =
    Boolean(config.customUrl) &&
    (config.customType === "video" || isVideoMediaUrl(config.customUrl));

  return (
    <div
      className={`relative w-full overflow-hidden rounded-t-2xl select-none ${className}`}
      style={{
        ...(height ? { height } : {}),
        opacity: config.opacity,
      }}
    >
      {/* 1. CUSTOM USER UPLOADED MEDIA */}
      {config.customUrl ? (
        isCustomVideo ? (
          <video
            src={config.customUrl}
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <img
            src={config.customUrl}
            alt="Custom Profile Background"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )
      ) : (
        /* 2. PRESET PRELOADED THEME */
        <div
          className={`absolute inset-0 bg-gradient-to-r ${preset.gradient} transition-all duration-500`}
        >
          {/* Subtle decorative background pattern */}
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage:
                "radial-gradient(circle at 25% 25%, rgba(255,255,255,0.2) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />

          {/* Canvas for Live Animated Preset */}
          {config.mode === "live" && (
            <canvas
              ref={canvasRef}
              className="absolute inset-0 h-full w-full pointer-events-none"
            />
          )}
        </div>
      )}

      {/* Gradient Overlay for seamless integration with card content */}
      <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent pointer-events-none" />
    </div>
  );
}
