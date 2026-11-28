import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_OUTERWEAR_BANNER,
  DEFAULT_POLO_BANNER,
  DEFAULT_SITE_SETTINGS,
  FABRIC_TECH_CARDS,
  MIX_MATCH_COMBOS,
  sanitizePhoneDigits,
} from '../config/shop';
import { fetchSiteSettingsApi } from '../lib/api';
import type { SiteSettings } from '../types/product';

const SETTINGS_CACHE_KEY = 'banganh_site_settings_v2';

function mergeSettings(raw?: Partial<SiteSettings> | null): SiteSettings {
  if (!raw) return DEFAULT_SITE_SETTINGS;
  return {
    phone: raw.phone?.trim() || DEFAULT_SITE_SETTINGS.phone,
    phoneDisplay: raw.phoneDisplay?.trim() || DEFAULT_SITE_SETTINGS.phoneDisplay,
    zaloUrl: raw.zaloUrl?.trim() || DEFAULT_SITE_SETTINGS.zaloUrl,
    facebookUrl: raw.facebookUrl?.trim() || DEFAULT_SITE_SETTINGS.facebookUrl,
    announcements:
      Array.isArray(raw.announcements) && raw.announcements.length > 0
        ? raw.announcements
        : DEFAULT_SITE_SETTINGS.announcements,
    heroSlides:
      Array.isArray(raw.heroSlides) && raw.heroSlides.length > 0
        ? raw.heroSlides
        : DEFAULT_SITE_SETTINGS.heroSlides,
    outerwearBanner: raw.outerwearBanner
      ? { ...DEFAULT_OUTERWEAR_BANNER, ...raw.outerwearBanner }
      : DEFAULT_OUTERWEAR_BANNER,
    poloBanner: raw.poloBanner
      ? { ...DEFAULT_POLO_BANNER, ...raw.poloBanner }
      : DEFAULT_POLO_BANNER,
    showCombos: raw.showCombos !== false,
    combos:
      Array.isArray(raw.combos) && raw.combos.length > 0
        ? raw.combos
        : MIX_MATCH_COMBOS,
    showFabrics: raw.showFabrics !== false,
    fabrics:
      Array.isArray(raw.fabrics) && raw.fabrics.length > 0
        ? raw.fabrics
        : FABRIC_TECH_CARDS,
    updatedAt: raw.updatedAt,
  };
}

function readCachedSettings(): SiteSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_CACHE_KEY);
    if (raw) {
      return mergeSettings(JSON.parse(raw) as Partial<SiteSettings>);
    }
  } catch {
    // ignore storage restriction
  }
  return DEFAULT_SITE_SETTINGS;
}

function writeCachedSettings(s: SiteSettings) {
  try {
    localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}

interface SiteSettingsContextValue {
  settings: SiteSettings;
  phoneHref: string;
  refreshSettings: () => Promise<void>;
  setSettings: (next: SiteSettings) => void;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue>({
  settings: DEFAULT_SITE_SETTINGS,
  phoneHref: `tel:${DEFAULT_SITE_SETTINGS.phone}`,
  refreshSettings: async () => {},
  setSettings: () => {},
});

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettingsState] = useState<SiteSettings>(() => readCachedSettings());

  const setSettings = useCallback((next: SiteSettings) => {
    const merged = mergeSettings(next);
    setSettingsState(merged);
    writeCachedSettings(merged);
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const live = await fetchSiteSettingsApi();
      setSettings(live);
    } catch {
      // keep cached or default settings if offline / sleeping
    }
  }, [setSettings]);

  useEffect(() => {
    const controller = new AbortController();
    fetchSiteSettingsApi(controller.signal)
      .then((live) => {
        if (!controller.signal.aborted) {
          setSettings(live);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [setSettings]);

  const phoneHref = useMemo(
    () => `tel:${sanitizePhoneDigits(settings.phone)}`,
    [settings.phone]
  );

  const value = useMemo(
    () => ({ settings, phoneHref, refreshSettings, setSettings }),
    [settings, phoneHref, refreshSettings, setSettings]
  );

  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
}

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}
