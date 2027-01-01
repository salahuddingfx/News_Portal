import type { ReactNode } from 'react'
import { useAuth } from '../auth'
import PageSkeleton from './PageSkeleton'

/** Renders children only when the signed-in admin has `perm`. */
export default function RequirePerm({ perm, children }: { perm: string; children: ReactNode }) {
  const { user, loading, can } = useAuth()
  if (loading) return <PageSkeleton />
  if (!user) return null
  if (!can(perm)) {
    return (
      <div className="flash flash-error">
        এই পেজটি দেখার অনুমতি আপনার রোলে নেই। প্রয়োজনে অ্যাডমিনের সাথে যোগাযোগ করুন।
      </div>
    )
  }
  return <>{children}</>
}
