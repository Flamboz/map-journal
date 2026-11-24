import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EventDetailsPage from "./page";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));

vi.mock("next-auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next-auth")>();
  return {
    ...actual,
    getServerSession: vi.fn(),
  };
});

vi.mock("./EventDetailsPageContent", () => ({
  default: ({ eventId, authToken }: { eventId: string; authToken: string }) => (
    <div data-testid="event-details-page-content">{`${eventId}-${authToken}`}</div>
  ),
}));

describe("Event details page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes auth-gated props into page content", async () => {
    const eventId = "550e8400-e29b-41d4-a716-446655440001";

    vi.mocked(getServerSession).mockResolvedValue({
      accessToken: "token-1",
      user: {
        id: "1",
        email: "owner@example.com",
      },
    } as Awaited<ReturnType<typeof getServerSession>>);

    const view = await EventDetailsPage({
      params: Promise.resolve({ eventId }),
    });

    render(view);

    expect(screen.getByTestId("event-details-page-content")).toHaveTextContent(
      `${eventId}-token-1`,
    );
  });

  it("redirects to sign-in when auth token is missing", async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);

    vi.mocked(redirect).mockImplementation(() => {
      throw new Error("REDIRECT_TRIGGERED");
    });

    await expect(
      EventDetailsPage({
        params: Promise.resolve({ eventId: "550e8400-e29b-41d4-a716-446655440001" }),
      }),
    ).rejects.toThrow("REDIRECT_TRIGGERED");

    expect(redirect).toHaveBeenCalledWith("/auth/signin");
  });
});
