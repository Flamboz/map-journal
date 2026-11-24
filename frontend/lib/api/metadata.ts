import * as z from "zod";
import { createCachedFetcher } from "./cache";
import { requestJson } from "./request";

const fetchCachedLabels = createCachedFetcher(async () => {
  const data = await requestJson({
    path: "/events/labels",
    errorCode: "EVENT_LABELS_FETCH_FAILED",
    schema: z.object({ labels: z.array(z.string()) }),
  });
  return data.labels;
});

const fetchCachedVisitCompanies = createCachedFetcher(async () => {
  const data = await requestJson({
    path: "/events/visit-companies",
    errorCode: "EVENT_VISIT_COMPANIES_FETCH_FAILED",
    schema: z.object({ visitCompanies: z.array(z.string()) }),
  });
  return data.visitCompanies;
});

export async function fetchAllowedLabels(): Promise<string[]> {
  return fetchCachedLabels();
}

export async function fetchAllowedVisitCompanies(): Promise<string[]> {
  return fetchCachedVisitCompanies();
}
