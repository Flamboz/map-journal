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

/**
 * The display copies of the photos either side of `index` (wrapping around), for
 * loading ahead of time. Videos and photos without a resized copy are skipped:
 * their only file is the full upload, too heavy to fetch on the off chance.
 */
export function getNeighbourPhotoUrls(media: { url: string; displayUrl: string }[], index: number): string[] {
  if (media.length < 2) return [];

  const neighbours = [media[(index + 1) % media.length], media[(index - 1 + media.length) % media.length]];
  return [...new Set(neighbours.flatMap((item) => (item && item.displayUrl !== item.url ? [item.displayUrl] : [])))];
}
