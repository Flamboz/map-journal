"use client";

import { useEffect, useState } from "react";
import { fetchAllowedLabels, fetchAllowedVisitCompanies } from "../../lib/api";

type EventFieldOptions = {
  labelOptions: string[];
  visitCompanyOptions: string[];
};

export function useEventFieldOptions(): EventFieldOptions {
  const [options, setOptions] = useState<EventFieldOptions>({ labelOptions: [], visitCompanyOptions: [] });

  useEffect(() => {
    let isActive = true;

    Promise.all([fetchAllowedLabels(), fetchAllowedVisitCompanies()])
      .then(([labelOptions, visitCompanyOptions]) => {
        if (isActive) {
          setOptions({ labelOptions, visitCompanyOptions });
        }
      })
      .catch(() => undefined);

    return () => {
      isActive = false;
    };
  }, []);

  return options;
}
