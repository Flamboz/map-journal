import { fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { EMPTY_FORM_STATE, type EventFormState } from "../../lib/eventForm";
import { EventDateRangeFields, EventVisitCompanyField } from "./EventFormFields";

function EventFieldsForm({ values = {} }: { values?: Partial<EventFormState> }) {
  const form = useForm<EventFormState>({ defaultValues: { ...EMPTY_FORM_STATE, ...values } });

  return (
    <form>
      <EventDateRangeFields form={form} />
      <EventVisitCompanyField form={form} visitCompanyOptions={["Friends", "Family"]} />
    </form>
  );
}

describe("EventVisitCompanyField", () => {
  it("selects one visit company and clears it when tapped again", () => {
    render(<EventFieldsForm values={{ visitCompany: "Family" }} />);

    fireEvent.click(screen.getByRole("button", { name: "Friends" }));
    expect(screen.getByRole("button", { name: "Friends", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Family", pressed: false })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Friends" }));
    expect(screen.getByRole("button", { name: "Friends", pressed: false })).toBeInTheDocument();
  });
});

describe("EventDateRangeFields", () => {
  it("adds and removes the end date", () => {
    render(<EventFieldsForm values={{ startDate: "2026-03-04" }} />);

    expect(screen.getByLabelText("Date")).toHaveValue("2026-03-04");
    fireEvent.click(screen.getByRole("button", { name: "Add end date" }));
    expect(screen.getByLabelText("End date")).toHaveFocus();
    expect(screen.getByLabelText("Start date")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Remove end date" }));
    expect(screen.queryByLabelText("End date")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Date")).toHaveFocus();
  });

  it("shows the end date when the event already has one", () => {
    render(<EventFieldsForm values={{ startDate: "2026-03-04", endDate: "2026-03-06" }} />);

    expect(screen.getByLabelText("End date")).toHaveValue("2026-03-06");
  });
});
