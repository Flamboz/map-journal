export const VIDEO_FILE_EXTENSIONS: ReadonlySet<string> = new Set(["mp4", "webm", "mov", "m4v", "ogg"]);

export function isVideoMedia(media: { url: string }): boolean {
  const extension = media.url.split(/[?#]/)[0].split(".").pop()?.toLowerCase() ?? "";
  return VIDEO_FILE_EXTENSIONS.has(extension);
}

/**
 * Browsers only paint a video frame once one has been decoded, so a bare <video>
 * shows a black box until playback starts. Pointing at a media fragment makes the
 * browser seek to (and render) the first frame while it is still just loading metadata.
 */
export function getVideoPosterSrc(url: string): string {
  return url.includes("#") ? url : `${url}#t=0.1`;
}

/** The photos either side of `index` (wrapping around), skipping videos, for loading ahead of time. */
export function getNeighbourPhotoUrls(media: { url: string }[], index: number): string[] {
  if (media.length < 2) return [];

  const neighbours = [media[(index + 1) % media.length], media[(index - 1 + media.length) % media.length]];
  return [...new Set(neighbours.flatMap((item) => (item && !isVideoMedia(item) ? [item.url] : [])))];
}
