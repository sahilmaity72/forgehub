import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateForm({ name, username, email, password, confirmPassword }) {
  const errors = {};

  if (!name.trim()) {
    errors.name = "Name is required";
  }

  const cleanUser = username.trim().toLowerCase();
  if (cleanUser && !/^[a-z0-9](?:[a-z0-9_-]{1,22}[a-z0-9])$/.test(cleanUser)) {
    errors.username = "3–24 chars: letters, digits, _ or - (no leading/trailing _ or -)";
  }

  if (!email.trim()) {
    errors.email = "Email is required";
  } else if (!EMAIL_PATTERN.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }

  if (!password) {
    errors.password = "Password is required";
  } else if (password.length < 8) {
    errors.password = "Password must be at least 8 characters";
  }

  if (password !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match";
  }

  return errors;
}

function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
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
      const user = await register({
        name: formData.name.trim(),
        ...(formData.username.trim() ? { username: formData.username.trim() } : {}),
        email: formData.email.trim(),
        password: formData.password,
      });
      toast.success(`Welcome to ForgeHub, ${user.name}!`);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      const message =
        error.normalized?.message ||
        error.response?.data?.message ||
        "Could not create account. Please try again.";
      setServerError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div aria-hidden="true" className="velvet-mesh pointer-events-none absolute inset-0 opacity-70" />
      <div className="relative w-full max-w-md bg-velvet-card/70 backdrop-blur-xl border border-velvet-line/16 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/40">
        <h1 className="text-3xl font-medium tracking-[-0.02em] text-velvet-ink text-center">
          Create your{" "}
          <span className="font-serif italic font-normal text-velvet-lavender">account</span>
        </h1>
        <p className="mt-2 text-sm text-velvet-muted text-center">
          Join ForgeHub to find teammates and build together.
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
              htmlFor="register-name"
              className="block text-sm font-medium text-velvet-body mb-1.5"
            >
              Full name
            </label>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Alex Rivera"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "register-name-error" : undefined}
              className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60"
            />
            {errors.name && (
              <p
                id="register-name-error"
                className="mt-1.5 text-xs text-velvet-rose"
              >
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-username"
              className="block text-sm font-medium text-velvet-body mb-1.5"
            >
              Username <span className="text-velvet-faint font-normal">(optional)</span>
            </label>
            <input
              id="register-username"
              name="username"
              type="text"
              autoComplete="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="alex_dev"
              aria-invalid={Boolean(errors.username)}
              className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 text-sm font-mono text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60"
            />
            {errors.username && (
              <p className="mt-1.5 text-xs text-velvet-rose">{errors.username}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block text-sm font-medium text-velvet-body mb-1.5"
            >
              Email address
            </label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="alex@example.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={
                errors.email ? "register-email-error" : undefined
              }
              className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60"
            />
            {errors.email && (
              <p
                id="register-email-error"
                className="mt-1.5 text-xs text-velvet-rose"
              >
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block text-sm font-medium text-velvet-body mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="register-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={formData.password}
                onChange={handleChange}
                placeholder="At least 8 characters"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "register-password-error" : undefined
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
                id="register-password-error"
                className="mt-1.5 text-xs text-velvet-rose"
              >
                {errors.password}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-confirm"
              className="block text-sm font-medium text-velvet-body mb-1.5"
            >
              Confirm password
            </label>
            <input
              id="register-confirm"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="Re-enter your password"
              aria-invalid={Boolean(errors.confirmPassword)}
              className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60"
            />
            {errors.confirmPassword && (
              <p className="mt-1.5 text-xs text-velvet-rose">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover disabled:opacity-60 disabled:cursor-not-allowed px-4 py-2.5 text-sm font-semibold text-velvet-lavender-ink shadow-lg shadow-velvet-glow/20 transition-all"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            {submitting ? "Creating account..." : "Sign up"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-velvet-muted">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-velvet-lavender hover:text-velvet-ink font-medium"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
