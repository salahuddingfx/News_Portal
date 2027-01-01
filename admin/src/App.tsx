import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import RequirePerm from './components/RequirePerm'
import { AuthProvider, useAuth } from './auth'
import { LiveProvider } from './live'
import { getToken } from './api'

const CategoriesPage = lazy(() => import('./pages/CategoriesPage'))
const ContactMessagesPage = lazy(() => import('./pages/ContactMessagesPage'))
const JobApplicationsPage = lazy(() => import('./pages/JobApplicationsPage'))
const NewsletterPage = lazy(() => import('./pages/NewsletterPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const PostFormPage = lazy(() => import('./pages/PostFormPage'))
const PostsPage = lazy(() => import('./pages/PostsPage'))
const TrashPage = lazy(() => import('./pages/TrashPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'))
const RolesPage = lazy(() => import('./pages/RolesPage'))
const UsersPage = lazy(() => import('./pages/UsersPage'))
const SettingsLayout = lazy(() => import('./pages/settings/SettingsLayout'))
const SettingsRoute = lazy(() => import('./pages/settings/SettingsRoute'))

function RequireAuth({ children }: { children: JSX.Element }) {
  const location = useLocation()
  if (!getToken()) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}

function AdminSkeleton() {
  return (
    <div className="skeleton-page" aria-busy="true" aria-label="লোড হচ্ছে">
      <div className="skeleton" style={{ height: 34, width: 210 }} />
      <div className="skeleton-grid">
        <div className="skeleton" style={{ height: 92 }} />
        <div className="skeleton" style={{ height: 92 }} />
        <div className="skeleton" style={{ height: 92 }} />
        <div className="skeleton" style={{ height: 92 }} />
      </div>
      <div className="skeleton" style={{ height: 240 }} />
    </div>
  )
}

/** Sends the signed-in user to the first page their role can access. */
function HomeRedirect() {
  const { user, loading, can } = useAuth()
  if (loading) return <AdminSkeleton />
  if (!user) return null
  if (can('dashboard.view')) return <Navigate to="/dashboard" replace />
  if (can('posts.view')) return <Navigate to="/posts" replace />
  if (can('posts.create')) return <Navigate to="/posts/new" replace />
  if (can('categories.manage')) return <Navigate to="/categories" replace />
  if (can('settings.manage')) return <Navigate to="/settings/brand" replace />
  if (can('contact.manage')) return <Navigate to="/messages" replace />
  if (can('users.manage')) return <Navigate to="/users" replace />
  if (can('roles.manage')) return <Navigate to="/roles" replace />
  return (
    <div className="flash flash-error">
      আপনার রোলে এই মুহূর্তে কোনো পেজ দেখার অনুমতি নেই — অ্যাডমিনের সাথে যোগাযোগ করুন।
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route
        element={
          <RequireAuth>
            <AuthProvider>
              <LiveProvider>
                <Layout />
              </LiveProvider>
            </AuthProvider>
          </RequireAuth>
        }
      >
        <Route path="/" element={<HomeRedirect />} />
        <Route
          path="/dashboard"
          element={
            <RequirePerm perm="dashboard.view">
              <DashboardPage />
            </RequirePerm>
          }
        />
        <Route
          path="/posts"
          element={
            <RequirePerm perm="posts.view">
              <PostsPage />
            </RequirePerm>
          }
        />
        <Route
          path="/trash"
          element={
            <RequirePerm perm="posts.view">
              <TrashPage />
            </RequirePerm>
          }
        />
        <Route
          path="/posts/new"
          element={
            <RequirePerm perm="posts.create">
              <PostFormPage />
            </RequirePerm>
          }
        />
        <Route
          path="/posts/:id/edit"
          element={
            <RequirePerm perm="posts.edit">
              <PostFormPage />
            </RequirePerm>
          }
        />
        <Route
          path="/categories"
          element={
            <RequirePerm perm="categories.manage">
              <CategoriesPage />
            </RequirePerm>
          }
        />
        <Route
          path="/settings"
          element={
            <RequirePerm perm="settings.manage">
              <SettingsLayout />
            </RequirePerm>
          }
        >
          <Route index element={<Navigate to="/settings/brand" replace />} />
          <Route path=":section" element={<SettingsRoute />} />
        </Route>
        <Route
          path="/messages"
          element={
            <RequirePerm perm="contact.manage">
              <ContactMessagesPage />
            </RequirePerm>
          }
        />
        <Route
          path="/applications"
          element={
            <RequirePerm perm="contact.manage">
              <JobApplicationsPage />
            </RequirePerm>
          }
        />
        <Route
          path="/newsletter"
          element={
            <RequirePerm perm="contact.manage">
              <NewsletterPage />
            </RequirePerm>
          }
        />
        <Route path="/profile" element={<ProfilePage />} />
        <Route
          path="/users"
          element={
            <RequirePerm perm="users.manage">
              <UsersPage />
            </RequirePerm>
          }
        />
        <Route
          path="/roles"
          element={
            <RequirePerm perm="roles.manage">
              <RolesPage />
            </RequirePerm>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
