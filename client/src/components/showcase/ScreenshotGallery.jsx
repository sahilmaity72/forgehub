import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { thumbnailUrl } from "../../utils/imageUrl";

// Uses the native HTML <dialog> element so we get Escape-to-close, focus
// trapping, and top-layer backdrop rendering with zero extra packages.
function ScreenshotGallery({ screenshots = [] }) {
  const dialogRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  if (!Array.isArray(screenshots) || screenshots.length === 0) return null;

  const current = screenshots[activeIndex] || screenshots[0];

  function openViewer(index) {
    setActiveIndex(index);
    dialogRef.current?.showModal();
  }

  function closeViewer() {
    dialogRef.current?.close();
  }

  function showPrev() {
    setActiveIndex((prev) => (prev - 1 + screenshots.length) % screenshots.length);
  }

  function showNext() {
    setActiveIndex((prev) => (prev + 1) % screenshots.length);
  }

  function handleDialogKeyDown(event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showNext();
    }
  }

  return (
    <section aria-labelledby="gallery-heading" className="space-y-4">
      <h2
        id="gallery-heading"
        className="font-mono text-xs uppercase tracking-widest text-velvet-subtle"
      >
        Screenshots
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {screenshots.map((shot, index) => (
          <figure key={shot.id || shot.url} className="space-y-2">
            <button
              type="button"
              onClick={() => openViewer(index)}
              aria-label={`Open screenshot ${index + 1}${shot.alt ? `: ${shot.alt}` : ""}`}
              className="group relative block w-full aspect-video rounded-2xl overflow-hidden border border-velvet-line/16 bg-velvet-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
            >
              <img
                src={thumbnailUrl(shot.url, 800) || shot.url}
                alt={shot.alt || `Screenshot ${index + 1}`}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </button>
            {shot.caption && (
              <figcaption className="text-xs text-velvet-muted px-1">
                {shot.caption}
              </figcaption>
            )}
          </figure>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        onKeyDown={handleDialogKeyDown}
        onClick={(e) => {
          if (e.target === dialogRef.current) closeViewer();
        }}
        aria-label="Screenshot viewer"
        className="backdrop:bg-velvet-bg/85 backdrop:backdrop-blur-md bg-transparent p-0 m-auto max-w-5xl w-[calc(100%-2rem)] text-velvet-ink focus:outline-none"
      >
        <div className="rounded-3xl border border-velvet-line/20 bg-velvet-card/95 overflow-hidden shadow-2xl shadow-black/70">
          <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-velvet-line/12">
            <span className="font-mono text-xs text-velvet-muted">
              {activeIndex + 1} / {screenshots.length}
            </span>
            <button
              type="button"
              onClick={closeViewer}
              aria-label="Close screenshot viewer"
              className="rounded-full p-1.5 text-velvet-muted hover:text-velvet-ink hover:bg-velvet-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="relative bg-velvet-bg flex items-center justify-center min-h-64 max-h-[75vh]">
            <img
              src={thumbnailUrl(current.url, 1600) || current.url}
              alt={current.alt || `Screenshot ${activeIndex + 1}`}
              className="max-h-[75vh] w-auto max-w-full object-contain"
            />

            {screenshots.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={showPrev}
                  aria-label="Previous screenshot"
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-velvet-line/25 bg-velvet-card/85 hover:bg-velvet-elevated p-2 text-velvet-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  aria-label="Next screenshot"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-velvet-line/25 bg-velvet-card/85 hover:bg-velvet-elevated p-2 text-velvet-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          {(current.caption || current.alt) && (
            <p className="px-5 py-3 text-sm text-velvet-body border-t border-velvet-line/12">
              {current.caption || current.alt}
            </p>
          )}
        </div>
      </dialog>
    </section>
  );
}

export default ScreenshotGallery;
