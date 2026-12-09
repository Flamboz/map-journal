"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

type FadeInImageProps = {
  src: string;
  alt: string;
  className?: string;
};

/**
 * Fills its nearest positioned ancestor with a photo that stays hidden behind a
 * soft placeholder until it has fully downloaded, then fades in. Large
 * originals would otherwise paint in strips from the top down.
 */
export function FadeInImage({ src, alt, className = "object-cover" }: FadeInImageProps) {
  // Tracks which src finished, so switching photos hides the old one until the new one is ready.
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const isLoaded = loadedSrc === src;

  return (
    <>
      {!isLoaded && (
        <span aria-hidden="true" className="absolute inset-0 bg-slate-400/20 motion-safe:animate-pulse" />
      )}
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        loader={({ src: source }) => source}
        onLoad={() => setLoadedSrc(src)}
        // A broken image is shown as broken rather than left behind the placeholder forever.
        onError={() => setLoadedSrc(src)}
        className={`${className} motion-safe:transition-opacity motion-safe:duration-300 ${isLoaded ? "opacity-100" : "opacity-0"}`}
      />
    </>
  );
}

/** Starts downloading these photos in the background so the next one shown is already in the browser cache. */
export function usePreloadImages(urls: string[]) {
  const urlsKey = urls.join("\n");

  useEffect(() => {
    if (!urlsKey) return;

    for (const url of urlsKey.split("\n")) {
      const image = new window.Image();
      image.decoding = "async";
      image.src = url;
    }
  }, [urlsKey]);
}
