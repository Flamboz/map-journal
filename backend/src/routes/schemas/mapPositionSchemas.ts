export const saveMapPositionSchema = {
  body: {
    type: "object",
    additionalProperties: false,
    required: ["lat", "lng", "zoom"],
    properties: {
      lat: { type: "number" },
      lng: { type: "number" },
      zoom: { type: "number" },
    },
  },
} as const;
