import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getTodayIsoDate } from "../../lib/dates";
import { EMPTY_FORM_STATE, type EventFormState, eventFormSchema } from "../../lib/eventForm";

export function getNewDraftValues(): EventFormState {
  return { ...EMPTY_FORM_STATE, startDate: getTodayIsoDate() };
}

export function useEventDraftForm() {
  return useForm<EventFormState>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: getNewDraftValues(),
  });
}
