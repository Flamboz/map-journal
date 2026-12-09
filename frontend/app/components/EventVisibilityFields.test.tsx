import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useForm, useWatch } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { lookupShareableUserEmail } from "../../lib/api";
import { EMPTY_FORM_STATE, type EventFormState } from "../../lib/eventForm";
import { useAuthSession } from "../../lib/useAuthSession";
import { EventVisibilityFields } from "./EventVisibilityFields";

vi.mock("../../lib/api", () => ({
  lookupShareableUserEmail: vi.fn(),
}));

vi.mock("../../lib/useAuthSession", () => ({
  useAuthSession: vi.fn(),
}));

function SharedEventForm({ onSubmit }: { onSubmit: () => void }) {
  const form = useForm<EventFormState>({ defaultValues: { ...EMPTY_FORM_STATE, visibility: "share_with" } });
  const sharedWithEmails = useWatch({ control: form.control, name: "sharedWithEmails" });

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <EventVisibilityFields form={form} />
      <output data-testid="recipients">{sharedWithEmails.join(",")}</output>
    </form>
  );
}

function PrivateEventForm() {
  const form = useForm<EventFormState>({ defaultValues: EMPTY_FORM_STATE });

  return (
    <form>
      <EventVisibilityFields form={form} />
    </form>
  );
}

describe("EventVisibilityFields", () => {
  it("shows private as one line and switches to sharing and back", () => {
    render(<PrivateEventForm />);

    expect(screen.getByText("Private")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Email of the person to share with" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(screen.getByRole("textbox", { name: "Email of the person to share with" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Make private" }));
    expect(screen.queryByRole("textbox", { name: "Email of the person to share with" })).not.toBeInTheDocument();
  });

  beforeEach(() => {
    vi.mocked(useAuthSession).mockReturnValue({
      status: "authenticated",
      authToken: "token",
      currentUserEmail: "owner@example.com",
    });
    vi.mocked(lookupShareableUserEmail).mockResolvedValue("friend@example.com");
  });

  it("adds a recipient when Enter is pressed without submitting the event form", async () => {
    const onSubmit = vi.fn();
    render(<SharedEventForm onSubmit={onSubmit} />);

    const input = screen.getByRole("textbox", { name: "Email of the person to share with" });
    fireEvent.change(input, { target: { value: "Friend@Example.com" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => expect(screen.getByTestId("recipients")).toHaveTextContent("friend@example.com"));
    expect(lookupShareableUserEmail).toHaveBeenCalledWith("token", "friend@example.com");
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
