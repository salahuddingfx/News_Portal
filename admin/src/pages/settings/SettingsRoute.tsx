import { Navigate, useParams } from 'react-router-dom'
import SettingsSectionPage, { SECTIONS, type SectionKey } from './SettingsSectionPage'

/** Resolves `/settings/:section` to the matching settings page. */
export default function SettingsRoute() {
  const { section } = useParams()
  if (!section || !(section in SECTIONS)) {
    return <Navigate to="/settings/brand" replace />
  }
  return <SettingsSectionPage key={section} section={section as SectionKey} />
}
