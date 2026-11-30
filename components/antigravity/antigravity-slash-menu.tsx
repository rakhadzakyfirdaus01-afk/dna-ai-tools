"use client";

import React, { useEffect, useRef } from "react";
import {
  Compass,
  Target,
  BrainCircuit,
  HelpCircle,
  Globe,
  Clock,
  BookOpen,
  Zap,
  ChevronRight,
  Terminal,
} from "lucide-react";
import {
  ANTIGRAVITY_SLASH_COMMANDS,
  type SlashCommand,
} from "./slash-commands";

interface AntigravitySlashMenuProps {
  filter: string;
  selectedIndex: number;
  onSelect: (command: SlashCommand) => void;
  onClose: () => void;
}

const ICON_MAP: Record<string, React.ElementType> = {
  Compass,
  Target,
  BrainCircuit,
  HelpCircle,
  Globe,
  Clock,
  BookOpen,
};

export function AntigravitySlashMenu({
  filter,
  selectedIndex,
  onSelect,
  onClose,
}: AntigravitySlashMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  const cleanFilter = filter.toLowerCase().trim();
  const filteredCommands = ANTIGRAVITY_SLASH_COMMANDS.filter((cmd) => {
    if (!cleanFilter) return true;
    return (
      cmd.command.toLowerCase().includes(cleanFilter) ||
      cmd.label.toLowerCase().includes(cleanFilter) ||
      cmd.description.toLowerCase().includes(cleanFilter)
    );
  });

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onClose]);

  if (filteredCommands.length === 0) {
    return null;
  }

  return (
    <div
      ref={menuRef}
      className="absolute bottom-full left-0 z-50 mb-2 w-full max-w-md overflow-hidden rounded-lg border border-border bg-card p-2 shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-border px-3 py-2 text-xs font-semibold text-foreground">
        <div className="flex items-center gap-1.5">
          <Terminal size={14} className="text-primary" aria-hidden="true" />
          <span>Perintah Cepat (/slash)</span>
        </div>
        <span className="text-[11px] font-normal text-muted-foreground">
          Panah Atas/Bawah & Enter
        </span>
      </div>

      <div className="mt-1 max-h-64 space-y-1 overflow-y-auto pr-0.5">
        {filteredCommands.map((item, idx) => {
          const Icon = ICON_MAP[item.iconName] || Zap;
          const isSelected = idx === selectedIndex % filteredCommands.length;

          return (
            <button
              key={item.command}
              type="button"
              onClick={() => onSelect(item)}
              className={`flex min-h-[44px] w-full items-center justify-between rounded-md p-2.5 text-left transition ${
                isSelected
                  ? "border border-primary bg-secondary text-foreground"
                  : "border border-transparent text-foreground hover:bg-accent"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-border bg-background text-primary">
                  <Icon size={15} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">
                      {item.command}
                    </span>
                    <span className="truncate text-xs font-semibold text-card-foreground">
                      {item.label}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
              <ChevronRight size={14} aria-hidden="true" className="shrink-0 text-muted-foreground" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
