const BLOCK_CLASS = "rounded bg-[color:var(--paper-muted)]";

/** Holds the shape of the event page (photo, event card, actions) while it loads, so nothing jumps. */
export default function EventDetailsLoadingView() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 p-4 sm:p-6" aria-busy="true" aria-label="Loading event details">
      <div className="h-56 rounded-[var(--radius-lg)] bg-[color:var(--paper-muted)] sm:h-72 md:h-96 lg:h-[360px]" />

      <div className="paper-card p-4 sm:p-6">
        <div className={`h-8 w-56 ${BLOCK_CLASS}`} />
        <div className={`mt-2 h-4 w-36 ${BLOCK_CLASS}`} />
        <div className="mt-4 flex gap-2">
          <div className="h-8 w-16 rounded-full bg-[color:var(--paper-muted)]" />
          <div className="h-8 w-20 rounded-full bg-[color:var(--paper-muted)]" />
        </div>

        <div className="mt-4 divide-y divide-[color:var(--border-soft)] border-t border-[color:var(--border-soft)]">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
              <div className={`h-4 w-24 sm:w-32 ${BLOCK_CLASS}`} />
              <div className={`h-5 w-40 ${BLOCK_CLASS}`} />
            </div>
          ))}
        </div>
      </div>

      <div className="h-11 w-full rounded-[var(--radius-md)] bg-[color:var(--paper-muted)] sm:ml-auto sm:w-32" />
    </main>
  );
}
