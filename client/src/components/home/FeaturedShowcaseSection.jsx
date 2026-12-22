import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getFeaturedShowcases } from "../../services/showcaseService";
import ShowcaseCard from "../showcase/ShowcaseCard";

function FeaturedShowcaseSection() {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getFeaturedShowcases({ signal: controller.signal })
      .then((data) => {
        setItems(data.items || []);
      })
      .catch(() => {
        // Keep the landing page resilient if the backend is offline or empty.
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoaded(true);
      });
    return () => controller.abort();
  }, []);

  if (!loaded || items.length === 0) return null;

  return (
    <section
      aria-labelledby="featured-showcase-heading"
      className="py-20 sm:py-24 px-5 border-t border-velvet-line/10"
    >
      <div className="max-w-6xl mx-auto space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2 max-w-xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-velvet-subtle">
              Featured projects
            </p>
            <h2
              id="featured-showcase-heading"
              className="text-3xl sm:text-4xl font-medium tracking-tight text-velvet-ink"
            >
              Built and shipped by{" "}
              <span className="font-serif italic font-normal text-velvet-rose">
                our teams
              </span>
            </h2>
          </div>

          <Link
            to="/showcase"
            className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/20 bg-velvet-surface hover:bg-velvet-elevated px-4 py-2 text-xs font-medium text-velvet-ink transition-colors"
          >
            <span>Explore all showcases</span>
            <ArrowRight className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.slice(0, 6).map((item) => (
            <ShowcaseCard key={item.slug} item={item} showActions={false} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default FeaturedShowcaseSection;
