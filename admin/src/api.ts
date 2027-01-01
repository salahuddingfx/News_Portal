/* Typed client for the PHP backend's admin JSON API. */

export interface AdminUser {
  id: number
  username: string
  displayName: string
  email?: string
  avatar?: string
  roleId: number | null
  roleName: string
  roleSlug: string
  permissions: string[]
  lastLoginAt?: string | null
  createdAt?: string | null
}

export interface ProfileInput {
  username: string
  display_name: string
  email?: string
  avatar?: string
  current_password?: string
  new_password?: string
}

export interface UserItem {
  id: number
  username: string
  displayName: string
  email: string
  avatar: string
  roleId: number | null
  roleName: string | null
  roleSlug: string | null
  isActive: boolean
  lastLoginAt: string | null
  createdAt: string
  isSelf: boolean
}

export interface UserInput {
  username?: string
  password?: string
  display_name: string
  email?: string
  avatar?: string
  role_id: number | ''
  is_active: boolean
}

export interface RoleItem {
  id: number
  name: string
  slug: string
  description: string
  permissions: string[]
  isSystem: boolean
  isAdmin: boolean
  userCount: number
}

export interface PermissionDef {
  key: string
  label: string
}

export interface RoleInput {
  name: string
  description: string
  permissions: string[]
}

export type PostStatus = 'publish' | 'draft' | 'trash'

export interface PostItem {
  id: number
  wpId: number
  title: string
  excerpt: string
  image: string
  categoryId: number | null
  categoryName: string | null
  tags: string
  author: string
  status: PostStatus
  publishedAt: string | null
  updatedAt: string | null
}

export interface PostDetail extends PostItem {
  content: string
  imageAlt: string
}

export interface CategoryItem {
  id: number
  wpId: number | null
  name: string
  slug: string
  metaTitle: string
  metaDescription: string
  postCount: number
}

export interface DashboardStats {
  stats: { published: number; draft: number; trash: number; categories: number; users: number }
  recent: Array<{ id: number; wpId: number; title: string; status: PostStatus; updatedAt: string }>
}

export interface AnalyticsSummary {
  totalViews: number
  totalVisitors: number
  todayViews: number
  todayVisitors: number
  rangeViews: number
  rangeVisitors: number
}

export interface TrendPoint {
  date: string
  views: number
  visitors: number
}

export interface HotTopic {
  category: string
  views: number
  visitors: number
}

export interface HotPost {
  postId: number
  title: string
  views: number
  visitors: number
}

export interface LocationStat {
  country: string
  region: string
  city: string
  views: number
  visitors: number
}

export interface AnalyticsData {
  days: number
  summary: AnalyticsSummary
  trend: TrendPoint[]
  hotTopics: HotTopic[]
  hotPosts: HotPost[]
  locations: LocationStat[]
}

export interface PostInput {
  title: string
  excerpt: string
  content: string
  category_id: number | ''
  tags: string
  author: string
  status: PostStatus
  published_at: string
  image_alt: string
  image_url: string
}

const TOKEN_KEY = 'focus_cms_token'
const REMEMBER_MAX_AGE = 30 * 24 * 60 * 60 // 30 days

/**
 * API origin.
 * - `vite dev` / preview on localhost → same-origin, handled by the Vite proxy.
 * - Production build on the admin subdomain → calls the API subdomain
 *   cross-origin (allowed by the backend's CORS headers). Override with
 *   VITE_API_URL at build time if the API lives somewhere else.
 */
const isLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')

export const API_BASE = (
  import.meta.env.DEV || isLocalhost
    ? ''
    : import.meta.env.VITE_API_URL || 'https://api.focuscoxsbazar.com'
).replace(/\/+$/, '')

function readCookie(name: string): string {
  if (typeof document === 'undefined') return ''
  const prefix = `${name}=`
  for (const part of document.cookie.split('; ')) {
    if (part.startsWith(prefix)) {
      try {
        return decodeURIComponent(part.slice(prefix.length))
      } catch {
        return part.slice(prefix.length)
      }
    }
  }
  return ''
}

function cookieFlags(remember = false): string {
  const secure = typeof window !== 'undefined' && window.location.protocol === 'https:'
  return `; Path=/; SameSite=Lax${remember ? `; Max-Age=${REMEMBER_MAX_AGE}` : ''}${secure ? '; Secure' : ''}`
}

/**
 * Token storage: client-side cookie (primary) + storage keyed by "remember me".
 * - Remembered: persistent cookie (30 days) + localStorage.
 * - Session only: session cookie + sessionStorage (cleared when browser closes).
 * The backend also enforces 30-day vs 12-hour token expiry.
 */
export const getToken = () =>
  readCookie(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY)

export const setToken = (token: string, remember = true) => {
  document.cookie = `${TOKEN_KEY}=${encodeURIComponent(token)}${cookieFlags(remember)}`
  if (remember) {
    localStorage.setItem(TOKEN_KEY, token)
    sessionStorage.removeItem(TOKEN_KEY)
  } else {
    sessionStorage.setItem(TOKEN_KEY, token)
    localStorage.removeItem(TOKEN_KEY)
  }
}

export const clearToken = () => {
  document.cookie = `${TOKEN_KEY}=; Max-Age=0${cookieFlags(false)}`
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

/**
 * Where the public site runs — migrated images are stored as root-relative
 * paths (/media/focus/wp/…) that belong to the Next.js origin, not the API's.
 */
export const SITE_URL = (
  import.meta.env.VITE_SITE_URL ||
  (import.meta.env.PROD && !isLocalhost ? 'https://focuscoxsbazar.com' : 'http://127.0.0.1:3000')
).replace(/\/+$/, '')

function hostIsConfigured(host: string): boolean {
  const check = (base: string) => {
    if (!base) return false
    try {
      return new URL(base).host.toLowerCase() === host.toLowerCase()
    } catch {
      return false
    }
  }
  return /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host) || check(API_BASE) || check(SITE_URL)
}

export function publicImageUrl(path: string): string {
  const raw = (path || '').trim()
  if (!raw) return ''
  // Backend uploads are stored relative (`/uploads/…`) and resolved against the
  // configured API base URL (localhost dev uses the Vite `/uploads` proxy).
  const uploadsIdx = raw.indexOf('/uploads/')
  if (uploadsIdx === 0) return `${API_BASE}${raw}`
  if (uploadsIdx > 0 && /^https?:\/\//i.test(raw)) {
    const host = raw.slice(0, uploadsIdx).replace(/^https?:\/\//i, '')
    if (hostIsConfigured(host)) return `${API_BASE}${raw.slice(uploadsIdx)}`
  }
  if (/^https?:\/\//i.test(raw)) return raw
  return SITE_URL + (raw.startsWith('/') ? raw : '/' + raw)
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const method = options.method ?? 'GET'
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let body: BodyInit | undefined
  if (options.body instanceof FormData) {
    body = options.body
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }

  // Never let a stalled API request hang the UI (SSE + PHP workers can be busy
  // for a moment); a timeout is treated like a transient network failure.
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, { method, headers, body, signal: controller.signal })
  } catch (err) {
    if (controller.signal.aborted) {
      throw new ApiError('সার্ভারের সাড়া পেতে দেরি হচ্ছে — আবার চেষ্টা করুন।', 0)
    }
    throw err
  } finally {
    clearTimeout(timer)
  }
  if (res.status === 401) {
    clearToken()
    if (!window.location.pathname.startsWith('/login')) window.location.assign('/login')
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) {
    throw new ApiError(typeof data.error === 'string' ? data.error : `Request failed (${res.status})`, res.status)
  }
  return data as T
}

/* ------------------------------- auth ------------------------------- */

export async function login(username: string, password: string, remember = false) {
  const data = await request<{ token: string; user: AdminUser }>('/api/admin/login', {
    method: 'POST',
    body: { username, password, remember },
  })
  setToken(data.token, remember)
  return data.user
}

export function forgotPassword(username: string) {
  return request<{ ok: boolean; message: string }>('/api/admin/forgot-password', {
    method: 'POST',
    body: { username },
  })
}

export function resetPassword(token: string, password: string) {
  return request<{ ok: boolean }>('/api/admin/reset-password', {
    method: 'POST',
    body: { token, password },
  })
}

export async function logout() {
  try {
    await request<{ ok: boolean }>('/api/admin/logout', { method: 'POST' })
  } finally {
    clearToken()
  }
}

export const me = () => request<{ user: AdminUser }>('/api/admin/me')

export function updateProfile(input: ProfileInput) {
  return request<{ user: AdminUser; passwordChanged: boolean }>('/api/admin/profile', {
    method: 'POST',
    body: input,
  })
}

/* ------------------------------ dashboard ------------------------------ */

export const getStats = () => request<DashboardStats>('/api/admin/stats')

export const getAnalytics = (days = 14) =>
  request<AnalyticsData>(`/api/admin/analytics?days=${encodeURIComponent(String(days))}`)

/* ------------------------------- posts ------------------------------- */

export function listPosts(params: { status?: string; q?: string } = {}) {
  const query = new URLSearchParams()
  if (params.status) query.set('status', params.status)
  if (params.q) query.set('q', params.q)
  const qs = query.toString()
  return request<{ items: PostItem[] }>(`/api/admin/posts${qs ? `?${qs}` : ''}`)
}

export const getPost = (id: number) => request<PostDetail>(`/api/admin/posts/${id}`)

export function createPost(input: PostInput) {
  const form = toFormData(input)
  return request<PostItem>('/api/admin/posts', { method: 'POST', body: form })
}

export function updatePost(id: number, input: PostInput) {
  const form = toFormData(input)
  return request<PostItem>(`/api/admin/posts/${id}`, { method: 'POST', body: form })
}

export function deletePost(id: number, permanent = false) {
  return request<{ ok: boolean }>(`/api/admin/posts/${id}/delete`, {
    method: 'POST',
    body: { permanent },
  })
}

/** Moves a trashed post back to draft status. */
export function restorePost(id: number) {
  return request<{ ok: boolean; restored: boolean; status: PostStatus }>(`/api/admin/posts/${id}/restore`, {
    method: 'POST',
  })
}

/* ----------------------------- categories ----------------------------- */

export const listCategories = () => request<{ items: CategoryItem[] }>('/api/admin/categories')

export function createCategory(input: { name: string; meta_title?: string; meta_description?: string }) {
  return request<CategoryItem>('/api/admin/categories', { method: 'POST', body: input })
}

export function updateCategory(
  id: number,
  input: { name: string; meta_title?: string; meta_description?: string }
) {
  return request<CategoryItem>(`/api/admin/categories/${id}`, { method: 'POST', body: input })
}

export function deleteCategory(id: number) {
  return request<{ ok: boolean }>(`/api/admin/categories/${id}/delete`, { method: 'POST' })
}

/* ------------------------------- settings ------------------------------- */

export type SettingsBag = Record<string, unknown>

export const getSettings = () => request<SettingsBag>('/api/admin/settings')

export function saveSetting(key: string, value: unknown) {
  return request<{ ok: boolean; key: string }>('/api/admin/settings', {
    method: 'POST',
    body: { key, value },
  })
}

/** Uploads an image (logo, team photo, ad creative) and returns its URL,
 *  reporting progress (0–100) for the uploader's progress bar. */
export function uploadFileWithProgress(
  file: File,
  onProgress: (percent: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const form = new FormData()
    form.append('file', file)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${API_BASE}/api/admin/upload`)
    const token = getToken()
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }
    xhr.onload = () => {
      let data: Record<string, unknown> = {}
      try {
        data = JSON.parse(xhr.responseText) as Record<string, unknown>
      } catch {
        /* non-JSON body */
      }
      if (xhr.status >= 200 && xhr.status < 300 && typeof data.url === 'string') {
        onProgress(100)
        resolve(data.url)
      } else if (xhr.status === 401) {
        clearToken()
        if (!window.location.pathname.startsWith('/login')) window.location.assign('/login')
        reject(new ApiError('সেশন শেষ হয়েছে — আবার লগইন করুন।', 401))
      } else {
        reject(
          new ApiError(
            typeof data.error === 'string' ? data.error : `আপলোড ব্যর্থ হয়েছে (${xhr.status})`,
            xhr.status
          )
        )
      }
    }
    xhr.onerror = () => reject(new ApiError('নেটওয়ার্ক সংযোগ ব্যর্থ — আবার চেষ্টা করুন।', 0))
    xhr.send(form)
  })
}

/* -------------------------------- users -------------------------------- */

export const listUsers = () => request<{ items: UserItem[] }>('/api/admin/users')

export function createUser(input: UserInput) {
  return request<UserItem>('/api/admin/users', { method: 'POST', body: input })
}

export function updateUser(id: number, input: UserInput) {
  return request<UserItem>(`/api/admin/users/${id}`, { method: 'POST', body: input })
}

export function deleteUser(id: number) {
  return request<{ ok: boolean }>(`/api/admin/users/${id}/delete`, { method: 'POST' })
}

/* -------------------------------- roles -------------------------------- */

export const listRoles = () =>
  request<{ items: RoleItem[]; catalog: PermissionDef[] }>('/api/admin/roles')

export function createRole(input: RoleInput) {
  return request<RoleItem>('/api/admin/roles', { method: 'POST', body: input })
}

export function updateRole(id: number, input: RoleInput) {
  return request<RoleItem>(`/api/admin/roles/${id}`, { method: 'POST', body: input })
}

export function deleteRole(id: number) {
  return request<{ ok: boolean }>(`/api/admin/roles/${id}/delete`, { method: 'POST' })
}

/* ---------------------------- contact inbox ---------------------------- */

export type ContactStatus = 'new' | 'read' | 'replied'

export interface ContactMessageItem {
  id: number
  name: string
  email: string
  subject: string
  message: string
  status: ContactStatus
  createdAt: string
  updatedAt: string
}

export interface ContactMessagesData {
  items: ContactMessageItem[]
  counts: { all: number; new: number; read: number; replied: number }
}

export function listContactMessages(status = '') {
  const qs = status ? `?status=${encodeURIComponent(status)}` : ''
  return request<ContactMessagesData>(`/api/admin/contact-messages${qs}`)
}

export function updateContactMessage(id: number, status: ContactStatus) {
  return request<{ ok: boolean; id: number; status: ContactStatus }>(`/api/admin/contact-messages/${id}`, {
    method: 'POST',
    body: { status },
  })
}

export function deleteContactMessage(id: number) {
  return request<{ ok: boolean }>(`/api/admin/contact-messages/${id}/delete`, {
    method: 'POST',
  })
}

/* ------------------------- newsletter ------------------------- */

export type NewsletterStatus = 'active' | 'unsubscribed'

export interface NewsletterSubscriber {
  id: number
  email: string
  name: string
  status: NewsletterStatus
  createdAt: string
  updatedAt: string
}

export interface NewsletterListData {
  items: NewsletterSubscriber[]
  counts: { all: number; active: number; unsubscribed: number }
}

export function listNewsletterSubscribers(status = '', q = '') {
  const query = new URLSearchParams()
  if (status) query.set('status', status)
  if (q) query.set('q', q)
  const qs = query.toString()
  return request<NewsletterListData>(`/api/admin/newsletter${qs ? `?${qs}` : ''}`)
}

export function sendNewsletterUpdate(payload: { subject: string; intro: string; postIds: number[] }) {
  return request<{ ok: boolean; sent: number; failed: number; total: number }>('/api/admin/newsletter/send', {
    method: 'POST',
    body: payload,
  })
}

export function deleteNewsletterSubscriber(id: number) {
  return request<{ ok: boolean }>(`/api/admin/newsletter/${id}/delete`, {
    method: 'POST',
  })
}

/* ------------------------- job applications ------------------------- */

export type ApplicationStatus = 'new' | 'reviewed' | 'shortlisted' | 'rejected'

export interface ApplicationItem {
  id: number
  jobTitle: string
  name: string
  email: string
  phone: string
  coverLetter: string
  cvName: string
  cvSize: number
  hasCv: boolean
  status: ApplicationStatus
  createdAt: string
  updatedAt: string
}

export interface ApplicationsData {
  items: ApplicationItem[]
  counts: { all: number; new: number; reviewed: number; shortlisted: number; rejected: number }
}

export function listApplications(status = '') {
  const qs = status ? `?status=${encodeURIComponent(status)}` : ''
  return request<ApplicationsData>(`/api/admin/applications${qs}`)
}

export function updateApplication(id: number, status: ApplicationStatus) {
  return request<{ ok: boolean; id: number; status: ApplicationStatus }>(`/api/admin/applications/${id}`, {
    method: 'POST',
    body: { status },
  })
}

export function deleteApplication(id: number) {
  return request<{ ok: boolean }>(`/api/admin/applications/${id}/delete`, {
    method: 'POST',
  })
}

/** Download the stored CV as a PDF file (needs the Bearer token). */
export async function downloadApplicationCv(id: number, fileName = 'cv.pdf') {
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  let res: Response
  try {
    res = await fetch(`${API_BASE}/api/admin/applications/${id}/cv`, { headers })
  } catch {
    throw new ApiError('সিভি ডাউনলোড করা যায়নি — আবার চেষ্টা করুন।', 0)
  }
  if (res.status === 401) {
    clearToken()
    if (!window.location.pathname.startsWith('/login')) window.location.assign('/login')
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
    throw new ApiError(typeof data.error === 'string' ? data.error : 'সিভি ডাউনলোড করা যায়নি।', res.status)
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName || `cv-${id}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

/* ------------------------------ helpers ------------------------------ */

function toFormData(input: PostInput): FormData {
  const form = new FormData()
  for (const [key, value] of Object.entries(input)) {
    form.append(key, value === null || value === undefined ? '' : String(value))
  }
  return form
}
