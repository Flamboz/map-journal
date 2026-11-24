import { VIDEO_FILE_EXTENSIONS } from "./media";

export const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_UPLOAD = 20;

const ALLOWED_EXTENSIONS: Record<"image" | "video", ReadonlySet<string>> = {
  image: new Set([".jpg", ".jpeg", ".png", ".gif", ".webp", ".heic", ".heif", ".avif"]),
  video: new Set([...VIDEO_FILE_EXTENSIONS].map((extension) => `.${extension}`)),
};

const EXTENSION_BY_MIME_TYPE: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "image/heic": ".heic",
  "image/heif": ".heif",
  "image/avif": ".avif",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
  "video/x-m4v": ".m4v",
  "video/ogg": ".ogg",
};

export type AttachmentSelection = {
  accepted: File[];
  rejectionMessage: string | null;
};

export function getExtensionForMimeType(mimeType: string): string | null {
  return EXTENSION_BY_MIME_TYPE[mimeType] ?? null;
}

function getMediaKind(mimeType: string): "image" | "video" | null {
  if (mimeType.startsWith("image/")) {
    return "image";
  }

  return mimeType.startsWith("video/") ? "video" : null;
}

function getFileExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf(".");
  return dotIndex >= 0 ? fileName.slice(dotIndex).toLowerCase() : "";
}

function getAttachmentProblem(file: File): string | null {
  const mediaKind = getMediaKind(file.type);
  if (!mediaKind || !ALLOWED_EXTENSIONS[mediaKind].has(getFileExtension(file.name))) {
    return `${file.name} is not a supported photo or video (use JPG, PNG, HEIC, MP4 or MOV, for example).`;
  }

  if (file.size > MAX_ATTACHMENT_BYTES) {
    return `${file.name} is larger than ${MAX_ATTACHMENT_BYTES / 1024 / 1024} MB.`;
  }

  return null;
}

export function selectValidAttachments(files: File[]): AttachmentSelection {
  const problems: string[] = [];
  const accepted = files.filter((file) => {
    const problem = getAttachmentProblem(file);
    if (problem) {
      problems.push(problem);
    }

    return problem === null;
  });

  return { accepted, rejectionMessage: problems.length > 0 ? problems.join(" ") : null };
}
