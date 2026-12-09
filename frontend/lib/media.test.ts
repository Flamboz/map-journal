import { describe, expect, it } from "vitest";
import { getNeighbourPhotoUrls } from "./media";

const photo = (name: string) => ({ url: `/uploads/${name}?exp=1&sig=x`, displayUrl: `/uploads/display-${name}?exp=1&sig=x` });

describe("getNeighbourPhotoUrls", () => {
  it("returns the photos either side, wrapping around", () => {
    const media = [photo("a.jpg"), photo("b.jpg"), photo("c.jpg")];

    expect(getNeighbourPhotoUrls(media, 0)).toEqual([media[1].displayUrl, media[2].displayUrl]);
    expect(getNeighbourPhotoUrls(media, 2)).toEqual([media[0].displayUrl, media[1].displayUrl]);
  });

  it("skips files without a resized copy, repeats and single photos", () => {
    const video = { url: "/uploads/clip.mp4", displayUrl: "/uploads/clip.mp4" };
    expect(getNeighbourPhotoUrls([photo("a.jpg"), video], 0)).toEqual([]);
    expect(getNeighbourPhotoUrls([photo("a.jpg"), photo("b.jpg")], 0)).toEqual([photo("b.jpg").displayUrl]);
    expect(getNeighbourPhotoUrls([photo("a.jpg")], 0)).toEqual([]);
  });
});
