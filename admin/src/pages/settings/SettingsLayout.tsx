import { useCallback, useEffect, useState } from 'react'
import { Outlet, useOutletContext } from 'react-router-dom'
import { getSettings, type SettingsBag } from '../../api'
import { useLiveEvents } from '../../live'
import PageSkeleton from '../../components/PageSkeleton'

export interface SettingsContextValue {
  settings: SettingsBag
}

/**
 * Loads every settings key once, then renders the current section page
 * (`/settings/brand`, `/settings/nav`, …) inside the admin layout.
 */
export default function SettingsLayout() {
  const [settings, setSettings] = useState<SettingsBag | null>(null)
  const [error, setError] = useState('')

  const load = useCallback((silent = false) => {
    getSettings()
      .then((data) => {
        setSettings(data)
        setError('')
      })
      .catch((err) => {
        if (!silent) setError(err instanceof Error ? err.message : 'সেটিংস পাওয়া যায়নি।')
      })
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useLiveEvents(['settings.*'], () => load(true))

  if (error) return <div className="flash flash-error">{error}</div>
  if (!settings) return <PageSkeleton />
  return <Outlet context={{ settings } satisfies SettingsContextValue} />
}

export function useSettings(): SettingsContextValue {
  return useOutletContext<SettingsContextValue>()
}
