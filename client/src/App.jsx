import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ErrorBoundary from "./components/ErrorBoundary";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import EditProfile from "./pages/EditProfile";
import DeveloperProfile from "./pages/DeveloperProfile";
import Projects from "./pages/Projects";
import CreateProject from "./pages/CreateProject";
import ProjectDetail from "./pages/ProjectDetail";
import EditProject from "./pages/EditProject";
import MyProjects from "./pages/MyProjects";
import ProjectRequests from "./pages/ProjectRequests";
import MyRequests from "./pages/MyRequests";
import ProjectWorkspace from "./pages/ProjectWorkspace";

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

function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-velvet-bg text-velvet-ink">
        <Navbar />
        <ErrorBoundary>
        <Routes>
          <Route path="/" element={<Home />} />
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
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </ErrorBoundary>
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
    </AuthProvider>
  );
}

export default App;
