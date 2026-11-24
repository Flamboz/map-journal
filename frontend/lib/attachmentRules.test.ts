import { describe, expect, it } from "vitest";
import { getExtensionForMimeType, MAX_ATTACHMENT_BYTES, selectValidAttachments } from "./attachmentRules";

function makeFile(name: string, type: string, size = 10): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("selectValidAttachments", () => {
  it("accepts supported photos and videos", () => {
    const files = [makeFile("a.jpg", "image/jpeg"), makeFile("clip.MOV", "video/quicktime")];

    const selection = selectValidAttachments(files);

    expect(selection.accepted).toEqual(files);
    expect(selection.rejectionMessage).toBeNull();
  });

  it("rejects unsupported types and oversized files with a message naming each file", () => {
    const valid = makeFile("ok.png", "image/png");
    const files = [
      valid,
      makeFile("notes.pdf", "application/pdf"),
      makeFile("scan.tiff", "image/tiff"),
      makeFile("huge.jpg", "image/jpeg", MAX_ATTACHMENT_BYTES + 1),
    ];

    const selection = selectValidAttachments(files);

    expect(selection.accepted).toEqual([valid]);
    expect(selection.rejectionMessage).toContain("notes.pdf");
    expect(selection.rejectionMessage).toContain("scan.tiff");
    expect(selection.rejectionMessage).toContain("huge.jpg is larger than 25 MB");
  });
});

describe("getExtensionForMimeType", () => {
  it("maps pasted MIME types to extensions the server accepts", () => {
    expect(getExtensionForMimeType("video/quicktime")).toBe(".mov");
    expect(getExtensionForMimeType("image/jpeg")).toBe(".jpg");
    expect(getExtensionForMimeType("image/svg+xml")).toBeNull();
  });
});
