import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import LikeButton from "../components/showcase/LikeButton";
import MessageBubble from "../components/chat/MessageBubble";
import Login from "../pages/Login";

const mockLogin = vi.fn();
const mockLike = vi.fn();
const mockUnlike = vi.fn();
const mockAuth = { user: { _id: "u1", name: "Asha" }, login: mockLogin };

vi.mock("../context/AuthContext", () => ({
  useAuth: () => mockAuth,
}));

vi.mock("../services/showcaseService", () => ({
  likeShowcase: (...args) => mockLike(...args),
  unlikeShowcase: (...args) => mockUnlike(...args),
}));

function LikeHarness({ initialLiked = false, initialCount = 2, isOwner = false }) {
  const [state, setState] = useState({ liked: initialLiked, likeCount: initialCount });
  return (
    <LikeButton
      slug="demo-123456"
      liked={state.liked}
      likeCount={state.likeCount}
      isOwner={isOwner}
      onChange={setState}
    />
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockAuth.user = { _id: "u1", name: "Asha" };
});

describe("LikeButton", () => {
  it("updates optimistically, handles rapid clicks safely, and rolls back on failure", async () => {
    const user = userEvent.setup();
    let resolveLike;
    mockLike.mockImplementationOnce(
      () => new Promise((res) => { resolveLike = res; })
    );

    render(
      <MemoryRouter>
        <LikeHarness initialCount={2} />
      </MemoryRouter>
    );

    const btn = screen.getByRole("button", { name: /like showcase/i });
    await user.click(btn);
    expect(screen.getByText("3")).toBeInTheDocument();

    // Second click while busy should be ignored so only one API call fires.
    await user.click(btn);
    expect(mockLike).toHaveBeenCalledTimes(1);

    resolveLike({ liked: true, likeCount: 3 });
    await waitFor(() => expect(btn).toBeEnabled());

    mockUnlike.mockRejectedValueOnce({ normalized: { message: "Server down" } });
    await user.click(btn);
    await waitFor(() => expect(screen.getByText("3")).toBeInTheDocument());
  });

  it("is disabled for the project owner", () => {
    render(
      <MemoryRouter>
        <LikeHarness isOwner />
      </MemoryRouter>
    );
    expect(screen.getByRole("button", { name: /like showcase/i })).toBeDisabled();
  });
});

describe("MessageBubble", () => {
  it("renders raw HTML payloads as plain text with zero img elements", () => {
    const xss = '<img src=x onerror=alert(1)>';
    const { container } = render(
      <MessageBubble
        message={{
          _id: "m1",
          clientId: "c1",
          text: xss,
          createdAt: "2026-12-23T10:00:00.000Z",
          sender: { name: "Rohan" },
        }}
        isMine={false}
        showHeader
      />
    );
    expect(screen.getByText(xss)).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
  });
});

describe("Login form", () => {
  it("shows validation errors and surfaces server error messages", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    await user.click(screen.getByRole("button", { name: /^login$/i }));
    expect(screen.getByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();

    mockLogin.mockRejectedValueOnce({
      normalized: { message: "Invalid email or password" },
    });
    await user.type(screen.getByLabelText(/email or username/i), "asha@example.com");
    await user.type(screen.getByLabelText(/^password$/i), "password123");
    await user.click(screen.getByRole("button", { name: /^login$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password"
    );
  });
});
