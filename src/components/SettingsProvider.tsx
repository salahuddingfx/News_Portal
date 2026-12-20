'use client'

import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { mergeSettings, type MergedSettings, type SiteSettings } from '@/lib/cmsSettings'

const SettingsContext = createContext<MergedSettings>(mergeSettings(null))

/**
 * Provides the CMS-managed site settings (fetched in the root layout) to
 * every client component: header, footer, menus, ads, videos …
 */
export function SettingsProvider({
  settings,
  children,
}: {
  settings: SiteSettings
  children: ReactNode
}) {
  const merged = useMemo(() => mergeSettings(settings), [settings])
  return <SettingsContext.Provider value={merged}>{children}</SettingsContext.Provider>
}

export function useSiteSettings(): MergedSettings {
  return useContext(SettingsContext)
}
