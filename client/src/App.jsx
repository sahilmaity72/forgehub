import { Suspense, lazy, useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import { NotificationProvider } from "./context/NotificationContext";
import ErrorBoundary from "./components/ErrorBoundary";
import OfflineBanner from "./components/OfflineBanner";
import CommandPalette from "./components/CommandPalette";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";

// Route-level code splitting keeps heavy dependencies (like @dnd-kit inside
// ProjectWorkspace) out of the initial bundle.
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Profile = lazy(() => import("./pages/Profile"));
const EditProfile = lazy(() => import("./pages/EditProfile"));
const DeveloperProfile = lazy(() => import("./pages/DeveloperProfile"));
const Projects = lazy(() => import("./pages/Projects"));
const CreateProject = lazy(() => import("./pages/CreateProject"));
const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));
const EditProject = lazy(() => import("./pages/EditProject"));
const MyProjects = lazy(() => import("./pages/MyProjects"));
const ProjectRequests = lazy(() => import("./pages/ProjectRequests"));
const MyRequests = lazy(() => import("./pages/MyRequests"));
const ProjectWorkspace = lazy(() => import("./pages/ProjectWorkspace"));
const Notifications = lazy(() => import("./pages/Notifications"));
const NotificationSettings = lazy(() => import("./pages/NotificationSettings"));
const AccountSettings = lazy(() => import("./pages/AccountSettings"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail"));
const Showcase = lazy(() => import("./pages/Showcase"));
const ShowcaseDetail = lazy(() => import("./pages/ShowcaseDetail"));
const Bookmarks = lazy(() => import("./pages/Bookmarks"));
const SuspendedNotice = lazy(() => import("./pages/SuspendedNotice"));
const AdminRoute = lazy(() => import("./components/AdminRoute"));
const AdminLayout = lazy(() => import("./components/admin/AdminLayout"));
const AdminOverview = lazy(() => import("./pages/admin/AdminOverview"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminReports = lazy(() => import("./pages/admin/AdminReports"));
const AdminContent = lazy(() => import("./pages/admin/AdminContent"));
const AdminAudit = lazy(() => import("./pages/admin/AdminAudit"));

function PageLoader() {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3 text-velvet-muted">
      <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" aria-hidden="true" />
      <p className="text-sm">Loading page...</p>
    </div>
  );
}

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3 text-velvet-muted">
        <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" aria-hidden="true" />
        <p className="text-sm">Restoring your session...</p>
      </div>
    );
  }

  if (user) {
    const redirectTo = location.state?.from?.pathname || "/dashboard";
    return <Navigate to={redirectTo} replace />;
  }

  return children;
}

function NotFoundPage() {
  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-5 py-20 text-center">
      <div className="max-w-md space-y-4">
        <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          404
        </p>
        <h1 className="text-3xl font-medium text-velvet-ink">
          Page not{" "}
          <span className="font-serif italic font-normal text-velvet-lavender">
            found
          </span>
        </h1>
        <p className="text-sm text-velvet-muted">
          The page you are looking for does not exist or was moved.
        </p>
        <Link
          to="/"
          className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2.5 text-xs font-semibold text-velvet-lavender-ink transition-colors"
        >
          Back to home
        </Link>
      </div>
    </main>
  );
}

const ROUTE_TITLES = [
  { prefix: "/admin/audit", title: "Audit Log — ForgeHub Admin" },
  { prefix: "/admin/content", title: "Content — ForgeHub Admin" },
  { prefix: "/admin/reports", title: "Reports — ForgeHub Admin" },
  { prefix: "/admin/users", title: "Users — ForgeHub Admin" },
  { prefix: "/admin", title: "Admin Overview — ForgeHub" },
  { prefix: "/showcase", title: "Showcase — ForgeHub" },
  { prefix: "/bookmarks", title: "Bookmarks — ForgeHub" },
  { prefix: "/projects/new", title: "New Project — ForgeHub" },
  { prefix: "/projects", title: "Projects — ForgeHub" },
  { prefix: "/my-projects", title: "My Projects — ForgeHub" },
  { prefix: "/my-requests", title: "My Requests — ForgeHub" },
  { prefix: "/settings/notifications", title: "Notification Settings — ForgeHub" },
  { prefix: "/settings/account", title: "Account Settings — ForgeHub" },
  { prefix: "/notifications", title: "Notifications — ForgeHub" },
  { prefix: "/profile/edit", title: "Edit Profile — ForgeHub" },
  { prefix: "/profile", title: "Profile — ForgeHub" },
  { prefix: "/u/", title: "Developer Profile — ForgeHub" },
  { prefix: "/dashboard", title: "Dashboard — ForgeHub" },
  { prefix: "/forgot-password", title: "Forgot Password — ForgeHub" },
  { prefix: "/reset-password", title: "Reset Password — ForgeHub" },
  { prefix: "/verify-email", title: "Verify Email — ForgeHub" },
  { prefix: "/login", title: "Login — ForgeHub" },
  { prefix: "/register", title: "Sign Up — ForgeHub" },
  { prefix: "/suspended", title: "Account Suspended — ForgeHub" },
];

function RouteFocusManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const match = ROUTE_TITLES.find((item) => pathname.startsWith(item.prefix));
    document.title = match ? match.title : "ForgeHub — Find your team. Craft something real.";

    // Move focus to the page's main heading or region after lazy render settles.
    const timer = setTimeout(() => {
      const target =
        document.querySelector("main h1") ||
        document.querySelector("main") ||
        document.getElementById("main-content");
      if (target) {
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
    }, 60);

    return () => clearTimeout(timer);
  }, [pathname]);

  return null;
}

function App() {
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Global Ctrl+K / Cmd+K shortcut for quick navigation.
  useEffect(() => {
    function handleKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <AuthProvider>
      <SocketProvider>
      <NotificationProvider>
      <div className="min-h-screen bg-velvet-bg text-velvet-ink">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-100 focus:rounded-full focus:bg-velvet-lavender focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-velvet-lavender-ink focus:outline-none"
        >
          Skip to main content
        </a>
        <RouteFocusManager />
        <OfflineBanner />
        <Navbar onOpenCommandPalette={() => setPaletteOpen(true)} />
        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
        />
        <div id="main-content">
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/showcase" element={<Showcase />} />
              <Route path="/showcase/:slug" element={<ShowcaseDetail />} />
              <Route path="/suspended" element={<SuspendedNotice />} />
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminLayout />
                  </AdminRoute>
                }
              >
                <Route index element={<AdminOverview />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="reports" element={<AdminReports />} />
                <Route path="content" element={<AdminContent />} />
                <Route path="audit" element={<AdminAudit />} />
              </Route>
              <Route
                path="/bookmarks"
                element={
                  <ProtectedRoute>
                    <Bookmarks />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <Login />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicOnlyRoute>
                    <Register />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/forgot-password"
                element={
                  <PublicOnlyRoute>
                    <ForgotPassword />
                  </PublicOnlyRoute>
                }
              />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile/edit"
                element={
                  <ProtectedRoute>
                    <EditProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/developers/:id"
                element={
                  <ProtectedRoute>
                    <DeveloperProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/u/:username"
                element={
                  <ProtectedRoute>
                    <DeveloperProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings/account"
                element={
                  <ProtectedRoute>
                    <AccountSettings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/projects"
                element={
                  <ProtectedRoute>
                    <Projects />
                  </ProtectedRoute>
                }
              />
              {/* Keep /projects/new BEFORE /projects/:id so "new" isn't treated as an ID. */}
              <Route
                path="/projects/new"
                element={
                  <ProtectedRoute>
                    <CreateProject />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/projects/:id/edit"
                element={
                  <ProtectedRoute>
                    <EditProject />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/projects/:id"
                element={
                  <ProtectedRoute>
                    <ProjectDetail />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/projects/:id/requests"
                element={
                  <ProtectedRoute>
                    <ProjectRequests />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/projects/:id/workspace"
                element={
                  <ProtectedRoute>
                    <ProjectWorkspace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-projects"
                element={
                  <ProtectedRoute>
                    <MyProjects />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-requests"
                element={
                  <ProtectedRoute>
                    <MyRequests />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedRoute>
                    <Notifications />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings/notifications"
                element={
                  <ProtectedRoute>
                    <NotificationSettings />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
        </div>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "var(--color-velvet-card)",
              color: "var(--color-velvet-ink)",
              border: "1px solid rgb(216 198 255 / 0.16)",
            },
          }}
        />
      </div>
      </NotificationProvider>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
