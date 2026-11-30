export type CompanionSkin =
  | "dna-droid"
  | "cyber-neko"
  | "gamer-bot"
  | "pixel-pet"
  | "scholar"
  | "ninja-shadow";

export type CompanionColor =
  | "cyan"
  | "purple"
  | "emerald"
  | "amber"
  | "rose"
  | "blue";

export type CompanionAccessory =
  | "none"
  | "glasses"
  | "crown"
  | "halo"
  | "sparks";

export type CompanionSize = "compact" | "normal" | "large";

export interface CompanionConfig {
  enabled: boolean;
  skin: CompanionSkin;
  color: CompanionColor;
  accessory: CompanionAccessory;
  size: CompanionSize;
  name: string;
}

export const DEFAULT_COMPANION_CONFIG: CompanionConfig = {
  enabled: true,
  skin: "dna-droid",
  color: "amber",
  accessory: "none",
  size: "normal",
  name: "DNA Buddy",
};

export const COLOR_MAP: Record<
  CompanionColor,
  { label: string; bg: string; border: string; glow: string; text: string; hex: string }
> = {
  cyan: {
    label: "Vermilion Accent",
    bg: "bg-orange-600",
    border: "border-orange-500",
    glow: "rgba(255, 115, 79, 0.25)",
    text: "text-orange-500",
    hex: "#FF734F",
  },
  purple: {
    label: "Muted Plum",
    bg: "bg-stone-600",
    border: "border-stone-500",
    glow: "rgba(120, 113, 108, 0.25)",
    text: "text-stone-400",
    hex: "#78716C",
  },
  emerald: {
    label: "Sage Emerald",
    bg: "bg-emerald-600",
    border: "border-emerald-500",
    glow: "rgba(16, 185, 129, 0.25)",
    text: "text-emerald-500",
    hex: "#10B981",
  },
  amber: {
    label: "Warm Amber",
    bg: "bg-amber-600",
    border: "border-amber-500",
    glow: "rgba(217, 119, 6, 0.25)",
    text: "text-amber-500",
    hex: "#D97706",
  },
  rose: {
    label: "Terracotta Red",
    bg: "bg-red-600",
    border: "border-red-500",
    glow: "rgba(173, 46, 15, 0.25)",
    text: "text-red-500",
    hex: "#AD2E0F",
  },
  blue: {
    label: "Neutral Slate",
    bg: "bg-neutral-500",
    border: "border-neutral-400",
    glow: "rgba(118, 114, 104, 0.25)",
    text: "text-neutral-400",
    hex: "#767268",
  },
};

export const SKINS_DATA: {
  id: CompanionSkin;
  name: string;
  tag: string;
  desc: string;
}[] = [
  {
    id: "dna-droid",
    name: "DNA Cyber Bot",
    tag: "Original",
    desc: "Maskot resmi DNA AI berbentuk kapsul cyber hologram terapung.",
  },
  {
    id: "cyber-neko",
    name: "Cyber Neko",
    tag: "Cute",
    desc: "Dilengkapi telinga kucing hologram neon dan kumis cyber.",
  },
  {
    id: "gamer-bot",
    name: "RGB Gamer Bot",
    tag: "Tech",
    desc: "Memakai headset gaming neon RGB dan visor mata futuristik.",
  },
  {
    id: "pixel-pet",
    name: "8-Bit Retro Pet",
    tag: "Arcade",
    desc: "Gaya retro game 8-bit klasik dengan aura scanline.",
  },
  {
    id: "scholar",
    name: "Sarjana Genius",
    tag: "Pintar",
    desc: "Memakai topi toga wisuda dan kacamata akademisi jenius.",
  },
  {
    id: "ninja-shadow",
    name: "Cyber Ninja",
    tag: "Cool",
    desc: "Memakai ikat kepala ninja neon berani dan aksen bayangan.",
  },
];

export const ACCESSORIES_DATA: {
  id: CompanionAccessory;
  name: string;
  icon: string;
}[] = [
  { id: "none", name: "Tanpa Aksesoris", icon: "-" },
  { id: "glasses", name: "Visor Minimalis", icon: "VIS" },
  { id: "crown", name: "Mahkota Emas", icon: "CRN" },
  { id: "halo", name: "Halo Hangat", icon: "HLO" },
  { id: "sparks", name: "Petir Aksen", icon: "ZAP" },
];

export const COMPANION_STORAGE_KEY = "dna_companion_config_v1";
export const COMPANION_EVENT_KEY = "dna_companion_changed";
export const COMPANION_OPEN_CUSTOMIZER_EVENT = "dna_companion_open_customizer";

export function getCompanionConfig(): CompanionConfig {
  if (typeof window === "undefined") {
    return DEFAULT_COMPANION_CONFIG;
  }
  try {
    const raw = localStorage.getItem(COMPANION_STORAGE_KEY);
    if (!raw) return DEFAULT_COMPANION_CONFIG;
    return { ...DEFAULT_COMPANION_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_COMPANION_CONFIG;
  }
}

export function saveCompanionConfig(config: CompanionConfig) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(COMPANION_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(
      new CustomEvent(COMPANION_EVENT_KEY, { detail: config })
    );
  } catch (e) {
    console.error("Failed to save companion config", e);
  }
}

export function openCompanionCustomizer() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(COMPANION_OPEN_CUSTOMIZER_EVENT));
}
