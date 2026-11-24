import { BASE_PATH } from "../../lib/basePath";

// next-auth puts the basePath in callbackUrl, and router.push adds it again.
function stripBasePath(pathname: string): string {
  if (!BASE_PATH || BASE_PATH === "/") {
    return pathname;
  }

  if (pathname === BASE_PATH) {
    return "/";
  }

  return pathname.startsWith(`${BASE_PATH}/`) || pathname.startsWith(`${BASE_PATH}?`)
    ? pathname.slice(BASE_PATH.length) || "/"
    : pathname;
}

function isSafeRelativePath(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\");
}

export function getSafeCallbackUrl(rawCallbackUrl: string | null): string {
  if (!rawCallbackUrl) {
    return "/";
  }

  if (isSafeRelativePath(rawCallbackUrl)) {
    return stripBasePath(rawCallbackUrl);
  }

  try {
    const parsedUrl = new URL(rawCallbackUrl);
    if (typeof window !== "undefined" && parsedUrl.origin === window.location.origin) {
      return stripBasePath(`${parsedUrl.pathname}${parsedUrl.search}${parsedUrl.hash}`);
    }
  } catch {
    return "/";
  }

  return "/";
}
