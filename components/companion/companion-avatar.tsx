"use client";

import React from "react";
import Image from "next/image";
import { Crown, GraduationCap, Zap } from "lucide-react";
import {
  CompanionConfig,
  COLOR_MAP,
} from "@/lib/companion-store";

interface CompanionAvatarProps {
  config: CompanionConfig;
  isFloating?: boolean;
  className?: string;
  onClick?: () => void;
}

export default function CompanionAvatar({
  config,
  isFloating = false,
  className = "",
  onClick,
}: CompanionAvatarProps) {
  const { skin, color, accessory, size } = config;
  const colorMeta = COLOR_MAP[color] || COLOR_MAP.cyan;

  // Size dimensions
  const dimension =
    size === "compact"
      ? { box: "w-12 h-12", img: 32, ring: 48 }
      : size === "large"
      ? { box: "w-20 h-20", img: 52, ring: 80 }
      : { box: "w-16 h-16", img: 42, ring: 64 };

  return (
    <div
      onClick={onClick}
      className={`relative inline-flex items-center justify-center select-none cursor-pointer ${dimension.box} ${className}`}
    >
      {/* 1. Halo (Accessory) */}
      {accessory === "halo" && (
        <div
          className="absolute -top-3.5 z-20 h-2.5 w-10 rounded-full border-2 border-amber-400 bg-amber-400/20"
          style={{ transform: "rotate(-6deg)" }}
        />
      )}

      {/* 2. Crown (Accessory) */}
      {accessory === "crown" && (
        <div className="absolute -top-3.5 z-20 text-amber-400 leading-none">
          <Crown size={16} strokeWidth={2.5} />
        </div>
      )}

      {/* 3. Scholar Mortarboard (Skin: scholar) */}
      {skin === "scholar" && (
        <div className="absolute -top-3 z-20 text-primary leading-none">
          <GraduationCap size={18} strokeWidth={2.2} />
        </div>
      )}

      {/* 4. Ears (Skin: cyber-neko) */}
      {skin === "cyber-neko" && (
        <>
          <div
            className="absolute -top-2 left-0.5 z-10 w-4 h-4 bg-card border border-primary"
            style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }}
          />
          <div
            className="absolute -top-2 right-0.5 z-10 w-4 h-4 bg-card border border-primary"
            style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }}
          />
        </>
      )}

      {/* 5. Headband (Skin: ninja-shadow) */}
      {skin === "ninja-shadow" && (
        <div className="absolute top-1 z-20 flex items-center justify-center w-full">
          <div className="h-2 w-full bg-red-600 rounded-sm border-y border-red-400 flex items-center justify-center">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
          </div>
        </div>
      )}

      {/* 6. Headset (Skin: gamer-bot) */}
      {skin === "gamer-bot" && (
        <>
          <div className="absolute -top-2 z-10 w-full h-3 border-t-4 border-primary rounded-t-full" />
          <div className="absolute -left-1.5 top-2.5 z-20 w-2.5 h-6 rounded-l-full bg-card border-2 border-primary" />
          <div className="absolute -right-1.5 top-2.5 z-20 w-2.5 h-6 rounded-r-full bg-card border-2 border-primary" />
        </>
      )}

      {/* MAIN BASE CONTAINER */}
      <div
        className={`relative flex items-center justify-center w-full h-full rounded-2xl p-1.5 overflow-hidden transition-colors duration-200 ${
          skin === "pixel-pet"
            ? "border-2 border-dashed bg-card font-mono"
            : "border-2 bg-card"
        } ${colorMeta.border}`}
      >
        <div className="relative z-10 flex items-center justify-center">
          <Image
            src="/logo-dna.png"
            alt="DNA AI Mascot"
            width={dimension.img}
            height={dimension.img}
            className={`object-contain ${
              skin === "pixel-pet" ? "image-rendering-pixelated" : ""
            }`}
            priority
          />
        </div>

        {/* EYE / VISOR / GLASSES ACCESSORIES */}
        {accessory === "glasses" && (
          <div className="absolute top-[35%] z-20 flex items-center justify-center pointer-events-none">
            <div className="flex items-center gap-0.5 bg-background px-1.5 py-0.5 rounded-sm border border-primary">
              <span className="w-2.5 h-1.5 bg-primary rounded-[1px]" />
              <span className="w-1 h-0.5 bg-border" />
              <span className="w-2.5 h-1.5 bg-primary rounded-[1px]" />
            </div>
          </div>
        )}

        {/* Whiskers */}
        {skin === "cyber-neko" && (
          <>
            <div className="absolute left-0.5 top-[52%] h-0.5 w-1.5 bg-primary" />
            <div className="absolute right-0.5 top-[52%] h-0.5 w-1.5 bg-primary" />
          </>
        )}
      </div>

      {/* SPARKS ACCESSORY */}
      {accessory === "sparks" && (
        <span className="absolute -top-1.5 -right-1.5 text-amber-400">
          <Zap size={12} strokeWidth={2.5} />
        </span>
      )}

      {/* Online Status Indicator Dot */}
      <span
        className={`absolute -bottom-1 -right-1 z-20 h-3 w-3 rounded-full border-2 border-background ${colorMeta.bg}`}
        title="DNA Mascot Online"
      />
    </div>
  );
}
