import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute";
import AdminRoute from "../components/AdminRoute";
import CompatibilityBadge from "../components/matching/CompatibilityBadge";
import NotificationBell from "../components/notifications/NotificationBell";

const mockAuthState = { user: null, loading: false };
const mockNotifState = {
  items: [],
  unreadCount: 0,
  unreadCapped: false,
  loading: false,
  markRead: vi.fn(),
  markAllRead: vi.fn(),
};

vi.mock("../context/AuthContext", () => ({
  useAuth: () => mockAuthState,
}));

vi.mock("../context/NotificationContext", () => ({
  useNotifications: () => mockNotifState,
}));

function LoginEcho() {
  const loc = useLocation();
  return <div>Login page from:{loc.state?.from?.pathname || "none"}</div>;
}

describe("ProtectedRoute & AdminRoute", () => {
  it("shows loading state while restoring session", () => {
    mockAuthState.user = null;
    mockAuthState.loading = true;
    render(
      <MemoryRouter>
        <ProtectedRoute><div>Secret</div></ProtectedRoute>
      </MemoryRouter>
    );
    expect(screen.getByText(/restoring your session/i)).toBeInTheDocument();
  });

  it("redirects guests to /login preserving the original location", () => {
    mockAuthState.user = null;
    mockAuthState.loading = false;
    render(
      <MemoryRouter initialEntries={["/projects"]}>
        <Routes>
          <Route path="/login" element={<LoginEcho />} />
          <Route path="/projects" element={<ProtectedRoute><div>Secret</div></ProtectedRoute>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText("Login page from:/projects")).toBeInTheDocument();
  });

  it("renders protected content for signed-in users", () => {
    mockAuthState.user = { _id: "1", role: "user" };
    mockAuthState.loading = false;
    render(
      <MemoryRouter>
        <ProtectedRoute><div>Protected content</div></ProtectedRoute>
      </MemoryRouter>
    );
    expect(screen.getByText("Protected content")).toBeInTheDocument();
  });

  it("blocks non-admins and allows admins in AdminRoute", () => {
    mockAuthState.user = { _id: "1", role: "user" };
    const { rerender } = render(
      <MemoryRouter>
        <AdminRoute><div>Admin area</div></AdminRoute>
      </MemoryRouter>
    );
    expect(screen.getByText(/you don't have access/i)).toBeInTheDocument();

    mockAuthState.user = { _id: "2", role: "admin" };
    rerender(
      <MemoryRouter>
        <AdminRoute><div>Admin area</div></AdminRoute>
      </MemoryRouter>
    );
    expect(screen.getByText("Admin area")).toBeInTheDocument();
  });
});

describe("CompatibilityBadge", () => {
  it("renders nothing for null/undefined and exposes accessible band labels", () => {
    const { container, rerender } = render(<CompatibilityBadge score={null} />);
    expect(container.firstChild).toBeNull();

    rerender(<CompatibilityBadge score={88} />);
    expect(screen.getByRole("img", { name: /88 percent match \(strong\)/i })).toBeInTheDocument();

    rerender(<CompatibilityBadge score={65} />);
    expect(screen.getByRole("img", { name: /65 percent match \(good\)/i })).toBeInTheDocument();

    rerender(<CompatibilityBadge score={45} />);
    expect(screen.getByRole("img", { name: /45 percent match \(fair\)/i })).toBeInTheDocument();

    rerender(<CompatibilityBadge score={20} />);
    expect(screen.getByRole("img", { name: /20 percent match \(low\)/i })).toBeInTheDocument();
  });
});

describe("NotificationBell", () => {
  it("caps badge display at 99+ and sets aria-label", () => {
    mockNotifState.unreadCount = 100;
    mockNotifState.unreadCapped = true;
    render(
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>
    );
    expect(screen.getByRole("button", { name: /notifications, 99\+ unread/i })).toBeInTheDocument();
    expect(screen.getByText("99+")).toBeInTheDocument();
  });
});
