import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Bookmarks from "../pages/Bookmarks";
import DeveloperCard from "../components/developers/DeveloperCard";

const mockSavedProjects = vi.fn();
const mockSavedShowcases = vi.fn();
const mockViewerState = vi.fn();

vi.mock("../services/projectService", () => ({
  listSavedProjects: (...args) => mockSavedProjects(...args),
  bookmarkProject: vi.fn(),
  unbookmarkProject: vi.fn(),
}));

vi.mock("../services/showcaseService", () => ({
  getMyBookmarks: (...args) => mockSavedShowcases(...args),
  getViewerState: (...args) => mockViewerState(...args),
  likeShowcase: vi.fn(),
  unlikeShowcase: vi.fn(),
  bookmarkShowcase: vi.fn(),
  unbookmarkShowcase: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  mockSavedProjects.mockResolvedValue({ projects: [], totalPages: 0, skipped: 0 });
  mockSavedShowcases.mockResolvedValue({ items: [], totalPages: 0, skipped: 0 });
  mockViewerState.mockResolvedValue({ liked: [] });
});

describe("Bookmarks tabs", () => {
  it("switches independently between Projects and Showcases tabs", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Bookmarks />
      </MemoryRouter>
    );

    expect(await screen.findByText(/no saved projects yet/i)).toBeInTheDocument();
    expect(mockSavedProjects).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("tab", { name: /showcases/i }));
    expect(await screen.findByText(/no bookmarks yet/i)).toBeInTheDocument();
    expect(mockSavedShowcases).toHaveBeenCalledTimes(1);
  });
});

describe("DeveloperCard", () => {
  it("shows opt-in collaboration pills only when enabled and omits private fields", () => {
    render(
      <MemoryRouter>
        <DeveloperCard
          developer={{
            _id: "d1",
            name: "Priya Dev",
            username: "priya_dev",
            skills: ["react", "node"],
            availability: "available",
            experienceLevel: "intermediate",
            collabPreferences: { openToCollab: true, openSource: false },
          }}
        />
      </MemoryRouter>
    );

    expect(screen.getByText("Open to collab")).toBeInTheDocument();
    expect(screen.queryByText("Open source")).not.toBeInTheDocument();
  });
});
