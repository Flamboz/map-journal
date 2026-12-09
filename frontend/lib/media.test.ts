import { describe, expect, it } from "vitest";
import { getNeighbourPhotoUrls } from "./media";

const photo = (name: string) => ({ url: `/uploads/${name}?exp=1&sig=x` });

describe("getNeighbourPhotoUrls", () => {
  it("returns the photos either side, wrapping around", () => {
    const media = [photo("a.jpg"), photo("b.jpg"), photo("c.jpg")];

    expect(getNeighbourPhotoUrls(media, 0)).toEqual([media[1].url, media[2].url]);
    expect(getNeighbourPhotoUrls(media, 2)).toEqual([media[0].url, media[1].url]);
  });

  it("skips videos, repeats and single photos", () => {
    expect(getNeighbourPhotoUrls([photo("a.jpg"), photo("clip.mp4")], 0)).toEqual([]);
    expect(getNeighbourPhotoUrls([photo("a.jpg"), photo("b.jpg")], 0)).toEqual([photo("b.jpg").url]);
    expect(getNeighbourPhotoUrls([photo("a.jpg")], 0)).toEqual([]);
  });
});
