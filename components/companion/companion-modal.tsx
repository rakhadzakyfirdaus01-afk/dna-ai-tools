"use client";

import React, { useState, useEffect } from "react";
import {
  CompanionConfig,
  CompanionSkin,
  CompanionColor,
  CompanionAccessory,
  CompanionSize,
  SKINS_DATA,
  ACCESSORIES_DATA,
  COLOR_MAP,
  saveCompanionConfig,
  getCompanionConfig,
} from "@/lib/companion-store";
import CompanionAvatar from "./companion-avatar";
import { X, Check, Power, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface CompanionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CompanionModal({
  isOpen,
  onClose,
}: CompanionModalProps) {
  const [config, setConfig] = useState<CompanionConfig>(getCompanionConfig());

  useEffect(() => {
    if (isOpen) {
      setConfig(getCompanionConfig());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    saveCompanionConfig(config);
    toast.success("Karakter DNA Companion berhasil disimpan! ✨");
    onClose();
  };

  const handleReset = () => {
    const defaultConfig: CompanionConfig = {
      enabled: true,
      skin: "dna-droid",
      color: "cyan",
      accessory: "none",
      size: "normal",
      name: "DNA Buddy",
    };
    setConfig(defaultConfig);
    saveCompanionConfig(defaultConfig);
    toast.info("Karakter dikembalikan ke setelan bawaan");
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-border bg-card text-card-foreground shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border bg-secondary px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Kustomisasi DNA Companion
            </h2>
            <p className="text-xs text-muted-foreground">
              Atur gaya dan ukuran karakter pintasan layar.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition hover:bg-accent hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          <div className="relative flex flex-col items-center justify-center rounded-md border border-border bg-secondary p-6">
            <div className="mb-3 flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                Status: {config.enabled ? "Aktif" : "Nonaktif"}
              </span>
              <button
                type="button"
                onClick={() =>
                  setConfig((prev) => ({ ...prev, enabled: !prev.enabled }))
                }
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  config.enabled ? "bg-primary" : "bg-border"
                }`}
                aria-label="Aktifkan atau matikan karakter"
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    config.enabled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-col items-center py-2">
              <CompanionAvatar config={config} isFloating={config.enabled} />
              <input
                type="text"
                value={config.name}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, name: e.target.value }))
                }
                aria-label="Nama karakter"
                placeholder="Nama Karakter"
                className="mt-4 w-48 rounded-md border border-border bg-input px-3 py-2 text-center text-sm font-semibold text-foreground outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              1. Model Karakter
            </label>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {SKINS_DATA.map((skin) => {
                const isSelected = config.skin === skin.id;
                return (
                  <button
                    key={skin.id}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, skin: skin.id }))
                    }
                    className={`flex flex-col rounded-md border p-3 text-left transition ${
                      isSelected
                        ? "border-primary bg-secondary"
                        : "border-border bg-background hover:bg-accent"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">
                        {skin.name}
                      </span>
                      {isSelected && <Check size={14} className="text-primary" />}
                    </div>
                    <span className="line-clamp-1 text-[11px] text-muted-foreground">
                      {skin.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              2. Warna Aksen
            </label>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {(Object.keys(COLOR_MAP) as CompanionColor[]).map((colorKey) => {
                const item = COLOR_MAP[colorKey];
                const isSelected = config.color === colorKey;
                return (
                  <button
                    key={colorKey}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, color: colorKey }))
                    }
                    className={`flex items-center gap-2 rounded-md border p-2 transition ${
                      isSelected
                        ? "border-primary bg-secondary"
                        : "border-border bg-background hover:bg-accent"
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-border"
                      style={{ backgroundColor: item.hex }}
                    />
                    <span className="truncate text-xs font-medium text-foreground">
                      {item.label.split(" ")[1] || item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              3. Aksesoris Tambahan
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ACCESSORIES_DATA.map((acc) => {
                const isSelected = config.accessory === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, accessory: acc.id }))
                    }
                    className={`flex items-center gap-2 rounded-md border p-2.5 text-left transition ${
                      isSelected
                        ? "border-primary bg-secondary"
                        : "border-border bg-background hover:bg-accent"
                    }`}
                  >
                    <span className="text-xs font-medium text-foreground">
                      {acc.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              4. Ukuran Tampilan
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "compact", label: "Kecil" },
                  { id: "normal", label: "Standar" },
                  { id: "large", label: "Besar" },
                ] as { id: CompanionSize; label: string }[]
              ).map((sz) => {
                const isSelected = config.size === sz.id;
                return (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, size: sz.id }))
                    }
                    className={`min-h-[40px] rounded-md border px-3 py-2 text-center text-xs font-semibold transition ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {sz.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-border bg-secondary px-5 py-3.5">
          <button
            type="button"
            onClick={handleReset}
            className="flex min-h-[40px] items-center gap-1.5 text-xs text-muted-foreground transition hover:text-foreground"
          >
            <RefreshCw size={13} />
            <span>Reset Bawaan</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-md border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-accent"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="min-h-[44px] rounded-md bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-95"
            >
              Simpan Perubahan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
