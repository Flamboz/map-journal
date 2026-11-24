"use client";

import { type KeyboardEvent, useRef } from "react";

type StarRatingProps = {
  rating?: number | null;
  max?: number;
  ariaLabel?: string;
  className?: string;
  onRatingChange?: (rating: number | null) => void;
  hoveredRating?: number | null;
  onHoveredRatingChange?: (rating: number | null) => void;
  allowClear?: boolean;
  clearLabel?: string;
};

function getSafeRating(rating: number | null | undefined, max: number): number {
  if (typeof rating !== "number" || rating <= 0) {
    return 0;
  }

  return Math.min(max, Math.max(0, Math.round(rating)));
}

function getKeyboardRating(key: string, currentRating: number, max: number): number | null {
  switch (key) {
    case "ArrowRight":
    case "ArrowUp":
      return Math.min(max, currentRating + 1);
    case "ArrowLeft":
    case "ArrowDown":
      return Math.max(1, currentRating - 1);
    case "Home":
      return 1;
    case "End":
      return max;
    default:
      return null;
  }
}

export default function StarRating({
  rating,
  max = 10,
  ariaLabel = "Event rating",
  className,
  onRatingChange,
  hoveredRating,
  onHoveredRatingChange,
  allowClear = false,
  clearLabel = "Clear",
}: StarRatingProps) {
  const starRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const safeRating = getSafeRating(rating, max);
  const isInteractive = typeof onRatingChange === "function";
  const activeRating = isInteractive ? getSafeRating(hoveredRating ?? safeRating, max) : safeRating;
  const handleStarRowMouseLeave = isInteractive ? () => onHoveredRatingChange?.(null) : undefined;
  const focusableValue = safeRating > 0 ? safeRating : 1;
  const ratingText = safeRating > 0 ? `${safeRating} out of ${max}` : "Not rated";

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, value: number) {
    const nextRating = getKeyboardRating(event.key, value, max);
    if (nextRating === null || !onRatingChange) {
      return;
    }

    event.preventDefault();
    onRatingChange(nextRating);
    starRefs.current[nextRating - 1]?.focus();
  }

  if (!isInteractive) {
    return (
      <div role="img" aria-label={`${ariaLabel}: ${ratingText}`} className={className}>
        <div aria-hidden="true" className="flex flex-wrap items-center gap-1">
          {Array.from({ length: max }).map((_, index) => {
            const isActive = index + 1 <= activeRating;

            return (
              <span
                key={index}
                className={`text-2xl leading-none ${isActive ? "scale-105 text-[color:var(--star)]" : "text-slate-300"}`}
              >
                {isActive ? "★" : "☆"}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-x-1 gap-y-2" onMouseLeave={handleStarRowMouseLeave}>
        <div role="radiogroup" aria-label={ariaLabel} className="flex items-center">
          {Array.from({ length: max }).map((_, index) => {
            const value = index + 1;
            const isActive = value <= activeRating;

            return (
              <button
                key={value}
                ref={(element) => {
                  starRefs.current[index] = element;
                }}
                type="button"
                role="radio"
                aria-checked={value === safeRating}
                aria-label={`${value} out of ${max}`}
                tabIndex={value === focusableValue ? 0 : -1}
                onMouseEnter={() => onHoveredRatingChange?.(value)}
                onClick={() => onRatingChange(value)}
                onKeyDown={(event) => handleKeyDown(event, value)}
                className={`rounded-sm px-px text-2xl leading-none transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--star-ring)]/50 sm:px-0.5 ${
                  isActive ? "scale-105 text-[color:var(--star)]" : "text-slate-300"
                }`}
              >
                ★
              </button>
            );
          })}
        </div>

        {safeRating > 0 && <span className="ml-1 text-sm text-slate-600">{safeRating}/{max}</span>}

        {allowClear && safeRating > 0 && (
          <button
            type="button"
            onClick={() => onRatingChange(null)}
            className="ml-2 rounded border border-slate-300 px-2 py-1 text-xs text-slate-700 pointer-coarse:min-h-11"
          >
            {clearLabel}
          </button>
        )}
      </div>

    </div>
  );
}
