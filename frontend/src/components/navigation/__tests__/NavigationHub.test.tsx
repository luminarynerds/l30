/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { Book, Folder, Star } from "lucide-react";
import NavigationHub, { type HubCategory } from "../NavigationHub";

// Mock AdminShell to avoid pulling StaffLayout into the test render graph.
vi.mock("../../shells", () => ({
  AdminShell: ({
    children,
    title,
    subtitle,
    actions,
  }: {
    children: React.ReactNode;
    title: string;
    subtitle?: string;
    actions?: React.ReactNode;
  }) => (
    <div>
      <h1>{title}</h1>
      {subtitle && <p data-testid="subtitle">{subtitle}</p>}
      {actions && <div data-testid="header-action">{actions}</div>}
      {children}
    </div>
  ),
}));

// Mock OrganizationFeatures so tests can control flag state.
const mockIsFeatureEnabled = vi.fn();
vi.mock("../../../contexts/OrganizationFeaturesContext", async () => {
  const actual = await vi.importActual<typeof import("../../../contexts/OrganizationFeaturesContext")>(
    "../../../contexts/OrganizationFeaturesContext",
  );
  return {
    ...actual,
    useOrganizationFeatures: () => ({
      features: null,
      loading: false,
      fetchFeatures: vi.fn(),
      isFeatureEnabled: mockIsFeatureEnabled,
    }),
  };
});

function wrap(ui: React.ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

const baseCategories: HubCategory[] = [
  {
    id: "alpha",
    title: "Alpha",
    icon: Folder,
    items: [
      { to: "/alpha/one", label: "Alpha One", description: "First alpha item", icon: Book },
      { to: "/alpha/two", label: "Alpha Two", description: "Second alpha item", icon: Book },
    ],
  },
  {
    id: "beta",
    title: "Beta",
    icon: Folder,
    items: [
      { to: "/beta/one", label: "Beta One", description: "First beta item", icon: Star },
    ],
  },
];

beforeEach(() => {
  mockIsFeatureEnabled.mockReset();
  mockIsFeatureEnabled.mockReturnValue(true);
});

describe("NavigationHub", () => {
  describe("Rendering & default state", () => {
    it("renders categories with default-closed state (items not visible)", () => {
      wrap(<NavigationHub title="Test Hub" categories={baseCategories} />);

      // Category headers visible
      expect(screen.getByRole("heading", { name: "Alpha" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Beta" })).toBeInTheDocument();

      // aria-expanded is false on each header button
      const alphaButton = screen.getByRole("button", { name: /Alpha/i });
      expect(alphaButton).toHaveAttribute("aria-expanded", "false");

      // Items NOT in the DOM (collapsed)
      expect(screen.queryByText("Alpha One")).not.toBeInTheDocument();
      expect(screen.queryByText("Beta One")).not.toBeInTheDocument();
    });

    it("auto-computes subtitle from total items and category count", () => {
      wrap(<NavigationHub title="Test Hub" categories={baseCategories} />);
      expect(screen.getByTestId("subtitle").textContent).toBe("3 items across 2 categories");
    });

    it("uses custom itemNoun in subtitle and per-card counts", () => {
      wrap(
        <NavigationHub
          title="Test Hub"
          categories={baseCategories}
          itemNoun={{ singular: "tool", plural: "tools" }}
        />,
      );
      expect(screen.getByTestId("subtitle").textContent).toBe("3 tools across 2 categories");
      // Per-card "N tools" line
      expect(screen.getByText("2 tools")).toBeInTheDocument();
      expect(screen.getByText("1 tool")).toBeInTheDocument();
    });

    it("respects an explicit subtitle override", () => {
      wrap(<NavigationHub title="Test Hub" subtitle="custom subtitle" categories={baseCategories} />);
      expect(screen.getByTestId("subtitle").textContent).toBe("custom subtitle");
    });

    it("renders a defaultOpen category as expanded on first render", () => {
      const cats: HubCategory[] = [
        { ...baseCategories[0], defaultOpen: true },
        baseCategories[1],
      ];
      wrap(<NavigationHub title="Test Hub" categories={cats} />);
      expect(screen.getByText("Alpha One")).toBeInTheDocument();
      expect(screen.queryByText("Beta One")).not.toBeInTheDocument();
    });
  });

  describe("Accordion behavior", () => {
    it("flips aria-expanded when toggle button is clicked", async () => {
      const user = userEvent.setup();
      wrap(<NavigationHub title="Test Hub" categories={baseCategories} />);

      const alphaButton = screen.getByRole("button", { name: /Alpha/i });
      expect(alphaButton).toHaveAttribute("aria-expanded", "false");

      await user.click(alphaButton);
      expect(alphaButton).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByText("Alpha One")).toBeInTheDocument();

      await user.click(alphaButton);
      expect(alphaButton).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByText("Alpha One")).not.toBeInTheDocument();
    });
  });

  describe("Search", () => {
    it("does not render the search input when searchPlaceholder is omitted", () => {
      wrap(<NavigationHub title="Test Hub" categories={baseCategories} />);
      expect(screen.queryByPlaceholderText(/search/i)).not.toBeInTheDocument();
    });

    it("renders the search input when searchPlaceholder is provided", () => {
      wrap(
        <NavigationHub title="Test Hub" categories={baseCategories} searchPlaceholder="Search test..." />,
      );
      expect(screen.getByPlaceholderText("Search test...")).toBeInTheDocument();
    });

    it("auto-expands matching categories and hides non-matches during search", async () => {
      const user = userEvent.setup();
      wrap(
        <NavigationHub title="Test Hub" categories={baseCategories} searchPlaceholder="Search..." />,
      );

      const input = screen.getByPlaceholderText("Search...");
      await user.type(input, "Alpha");

      // Alpha header still there and auto-expanded
      const alphaButton = screen.getByRole("button", { name: /Alpha/i });
      expect(alphaButton).toHaveAttribute("aria-expanded", "true");
      // Alpha items now visible
      expect(screen.getByText("Alpha One")).toBeInTheDocument();
      expect(screen.getByText("Alpha Two")).toBeInTheDocument();
      // Beta category is filtered out entirely
      expect(screen.queryByRole("heading", { name: "Beta" })).not.toBeInTheDocument();
    });

    it("shows an empty state when search has no matches", async () => {
      const user = userEvent.setup();
      wrap(
        <NavigationHub title="Test Hub" categories={baseCategories} searchPlaceholder="Search..." />,
      );

      const input = screen.getByPlaceholderText("Search...");
      await user.type(input, "zzzzz-nothing");

      expect(screen.getByText(/No items match/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Clear search/i })).toBeInTheDocument();
    });

    it("renders result count when searching", async () => {
      const user = userEvent.setup();
      wrap(
        <NavigationHub title="Test Hub" categories={baseCategories} searchPlaceholder="Search..." />,
      );
      const input = screen.getByPlaceholderText("Search...");
      await user.type(input, "Alpha");
      expect(screen.getByText(/2 results?/)).toBeInTheDocument();
    });
  });

  describe("Feature-flag gating", () => {
    it("hides items whose featureFlag is disabled", async () => {
      const user = userEvent.setup();
      mockIsFeatureEnabled.mockImplementation((flag: string) => flag !== "events_enabled");

      const cats: HubCategory[] = [
        {
          id: "mixed",
          title: "Mixed",
          icon: Folder,
          items: [
            { to: "/a", label: "Always Visible", icon: Book },
            { to: "/b", label: "Flag Hidden", icon: Book, featureFlag: "events_enabled" },
          ],
        },
      ];
      wrap(<NavigationHub title="Test Hub" categories={cats} />);

      // Open the category
      await user.click(screen.getByRole("button", { name: /Mixed/i }));

      expect(screen.getByText("Always Visible")).toBeInTheDocument();
      expect(screen.queryByText("Flag Hidden")).not.toBeInTheDocument();
    });

    it("hides an entirely-flag-gated category", () => {
      mockIsFeatureEnabled.mockReturnValue(false);

      const cats: HubCategory[] = [
        {
          id: "all-gated",
          title: "All Gated",
          icon: Folder,
          items: [{ to: "/x", label: "Gated", icon: Book, featureFlag: "events_enabled" }],
        },
        {
          id: "open",
          title: "Open",
          icon: Folder,
          items: [{ to: "/y", label: "Always", icon: Book }],
        },
      ];
      wrap(<NavigationHub title="Test Hub" categories={cats} />);

      expect(screen.queryByRole("heading", { name: "All Gated" })).not.toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Open" })).toBeInTheDocument();
    });
  });

  describe("Column prop", () => {
    it("renders a 2-column grid by default", () => {
      const { container } = wrap(<NavigationHub title="Test Hub" categories={baseCategories} />);
      const grid = container.querySelector(".grid");
      expect(grid).toHaveClass("grid-cols-1", "md:grid-cols-2");
      expect(grid).not.toHaveClass("xl:grid-cols-3");
    });

    it("renders a 3-column grid when columns={3}", () => {
      const { container } = wrap(
        <NavigationHub title="Test Hub" categories={baseCategories} columns={3} />,
      );
      const grid = container.querySelector(".grid");
      expect(grid).toHaveClass("grid-cols-1", "md:grid-cols-2", "xl:grid-cols-3");
    });
  });

  describe("Forward-hook props", () => {
    it("renders headerAction in the shell header slot", () => {
      wrap(
        <NavigationHub
          title="Test Hub"
          categories={baseCategories}
          headerAction={<button>Action</button>}
        />,
      );
      const slot = screen.getByTestId("header-action");
      expect(slot).toContainElement(screen.getByRole("button", { name: "Action" }));
    });

    it("renders beforeGrid above the grid", () => {
      wrap(
        <NavigationHub
          title="Test Hub"
          categories={baseCategories}
          beforeGrid={<div data-testid="custom-widget">Custom Widget</div>}
        />,
      );
      expect(screen.getByTestId("custom-widget")).toBeInTheDocument();
    });

    it("renders item badge when provided", async () => {
      const user = userEvent.setup();
      const cats: HubCategory[] = [
        {
          id: "cat",
          title: "Cat",
          icon: Folder,
          items: [{ to: "/x", label: "Badged Item", icon: Book, badge: "NEW" }],
        },
      ];
      wrap(<NavigationHub title="Test Hub" categories={cats} />);
      await user.click(screen.getByRole("button", { name: /Cat/i }));
      expect(screen.getByText("NEW")).toBeInTheDocument();
    });

    it("uses itemSlot to render a custom item when it returns a node", async () => {
      const user = userEvent.setup();
      const cats: HubCategory[] = [
        {
          id: "cat",
          title: "Cat",
          icon: Folder,
          items: [{ to: "/x", label: "Original", icon: Book }],
        },
      ];
      wrap(
        <NavigationHub
          title="Test Hub"
          categories={cats}
          itemSlot={(item) => <span data-testid="slot">slot-{item.label}</span>}
        />,
      );
      await user.click(screen.getByRole("button", { name: /Cat/i }));
      expect(screen.getByTestId("slot").textContent).toBe("slot-Original");
      // Default row not rendered when slot returns a node
      expect(screen.queryByRole("link", { name: /Original/i })).not.toBeInTheDocument();
    });
  });

  describe("Item rendering", () => {
    it("renders items without icons gracefully (AdminSettingsHub case)", async () => {
      const user = userEvent.setup();
      const cats: HubCategory[] = [
        {
          id: "cat",
          title: "Cat",
          icon: Folder,
          items: [{ to: "/x", label: "Iconless", description: "no icon here" }],
        },
      ];
      wrap(<NavigationHub title="Test Hub" categories={cats} />);
      await user.click(screen.getByRole("button", { name: /Cat/i }));

      const link = screen.getByRole("link", { name: /Iconless/i });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", "/x");
    });
  });
});
