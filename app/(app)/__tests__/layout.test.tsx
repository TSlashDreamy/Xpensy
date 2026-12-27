import { afterEach, describe, expect, it, vi } from "vitest";

import { cleanup, render, screen } from "@/test-utils";

import RootLayout from "../layout";

vi.mock("next/font/google", () => ({
  Geist: () => ({ className: "geist" }),
}));

vi.mock("next-themes", () => ({
  ThemeProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Keep the cookie lookup pending so the Suspense fallback stays on screen.
vi.mock("next/headers", () => ({
  cookies: () => new Promise(() => {}),
}));

vi.mock("@/components/privacy/privacy-boundary", () => {
  const pending = new Promise<void>(() => {});

  return {
    default: () => {
      throw pending;
    },
  };
});

afterEach(cleanup);

describe("RootLayout", () => {
  it("shows the last-expenses skeleton together with the counter skeleton in the initial fallback", () => {
    render(<RootLayout>{null}</RootLayout>);

    expect(document.querySelector(".h-11.w-2xs")).toBeInTheDocument();
    const cards = document.querySelectorAll(".h-13.w-lg");
    expect(cards).toHaveLength(3);

    expect(cards[0].parentElement?.parentElement?.className).toContain(
      "bottom-0",
    );
  });

  it("shows a skeleton for the top collection button in the initial fallback", () => {
    render(<RootLayout>{null}</RootLayout>);

    expect(
      screen.queryByRole("button", { name: "Personal expenses" }),
    ).not.toBeInTheDocument();
    const buttonSkeleton = document.querySelector(".h-7.w-36");
    expect(buttonSkeleton).toBeInTheDocument();
    expect(buttonSkeleton).toHaveAttribute("data-slot", "skeleton");
    expect(buttonSkeleton?.className).toContain("top-12");
    expect(buttonSkeleton?.className).toContain("right-12");
  });
});
