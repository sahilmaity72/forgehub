import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateForm({ email, password }) {
  const errors = {};
  const trimmed = email.trim();

  if (!trimmed) {
    errors.email = "Email is required";
  } else if (trimmed.includes("@") && !EMAIL_PATTERN.test(trimmed)) {
    errors.email = "Enter a valid email address";
  }

  if (!password) {
    errors.password = "Password is required";
  } else if (password.length < 6) {
    errors.password = "Password must be at least 6 characters";
  }

  return errors;
}

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  // Send the user back to the protected page they tried to visit, or /dashboard.
  const redirectTo = location.state?.from?.pathname || "/dashboard";

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (serverError) {
      setServerError("");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    const validationErrors = validateForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({
        identifier: formData.email.trim(),
        password: formData.password,
      });
      toast.success(`Welcome back, ${user.name}!`);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      if (
        error.response?.status === 403 &&
        error.response?.data?.code === "ACCOUNT_SUSPENDED"
      ) {
        const reason = error.response?.data?.reason;
        setServerError(
          reason
            ? `Your account has been suspended: ${reason}. If you think this is a mistake, contact the site owner.`
            : "Your account has been suspended. If you think this is a mistake, contact the site owner."
        );
      } else {
        const message =
          error.normalized?.message ||
          error.response?.data?.message ||
          "Could not log in. Please try again.";
        setServerError(message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div aria-hidden="true" className="velvet-mesh pointer-events-none absolute inset-0 opacity-70" />
      <div className="relative w-full max-w-md bg-velvet-card/70 backdrop-blur-xl border border-velvet-line/16 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/40">
        <h1 className="text-3xl font-medium tracking-[-0.02em] text-velvet-ink text-center">
          Welcome <span className="font-serif italic font-normal text-velvet-lavender">back</span>
        </h1>
        <p className="mt-2 text-sm text-velvet-muted text-center">
          Log in to continue building with your team.
        </p>

        {serverError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2 rounded-xl border border-velvet-rose/35 bg-velvet-rose/10 px-3.5 py-2.5 text-sm text-velvet-rose"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="login-email"
              className="block text-sm font-medium text-velvet-body mb-1.5"
            >
              Email or username
            </label>
            <input
              id="login-email"
              name="email"
              type="text"
              autoComplete="username"
              value={formData.email}
              onChange={handleChange}
              placeholder="alex@example.com or alex_dev"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60"
            />
            {errors.email && (
              <p id="login-email-error" className="mt-1.5 text-xs text-velvet-rose">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-velvet-body"
              >
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-velvet-lavender hover:text-velvet-ink"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "login-password-error" : undefined
                }
                className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 pr-10 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-velvet-subtle hover:text-velvet-ink"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.password && (
              <p
                id="login-password-error"
                className="mt-1.5 text-xs text-velvet-rose"
              >
                {errors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover disabled:opacity-60 disabled:cursor-not-allowed px-4 py-2.5 text-sm font-semibold text-velvet-lavender-ink shadow-lg shadow-velvet-glow/20 transition-all"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            {submitting ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-velvet-muted">
          New to ForgeHub?{" "}
          <Link
            to="/register"
            className="text-velvet-lavender hover:text-velvet-ink font-medium"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
