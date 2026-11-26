"use client";

import { useSyncExternalStore } from "react";
import {
  LangSchema,
  VehicleIdSchema,
  type Lang,
  type VehicleId,
} from "./schemas";

export interface UserSettings {
  lang: Lang;
  village: string;
  vehicle: VehicleId;
  deductions: string[];
}

export const DEFAULT_SETTINGS: UserSettings = {
  lang: "hi",
  village: "sanwer",
  vehicle: "trolley",
  deductions: [],
};

const SETTINGS_STORAGE_KEY = "mandi-mitra:settings";
const SETTINGS_EVENT = "mandi-mitra:settings-change";

let cachedRaw: string | null = null;
let cachedParsed: UserSettings = DEFAULT_SETTINGS;

function parseSettings(raw: string | null): UserSettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    const lang = LangSchema.safeParse(parsed.lang);
    const vehicle = VehicleIdSchema.safeParse(parsed.vehicle);
    const village =
      typeof parsed.village === "string" && parsed.village.trim()
        ? parsed.village.trim()
        : DEFAULT_SETTINGS.village;
    const deductions = Array.isArray(parsed.deductions)
      ? parsed.deductions.filter((d): d is string => typeof d === "string")
      : DEFAULT_SETTINGS.deductions;

    return {
      lang: lang.success ? lang.data : DEFAULT_SETTINGS.lang,
      village,
      vehicle: vehicle.success ? vehicle.data : DEFAULT_SETTINGS.vehicle,
      deductions,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function loadUserSettings(): UserSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedParsed = parseSettings(raw);
    }
    return cachedParsed;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveUserSettings(next: UserSettings): void {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(next);
    cachedRaw = raw;
    cachedParsed = next;
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, raw);
    window.dispatchEvent(new Event(SETTINGS_EVENT));
  } catch {
    // Ignore storage quota / private mode
  }
}

function subscribeSettings(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(SETTINGS_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(SETTINGS_EVENT, handler);
  };
}

function getServerSettingsSnapshot(): UserSettings {
  return DEFAULT_SETTINGS;
}

export function useUserSettings(): UserSettings {
  return useSyncExternalStore(
    subscribeSettings,
    loadUserSettings,
    getServerSettingsSnapshot,
  );
}
