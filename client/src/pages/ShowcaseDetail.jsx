import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, Calendar, FolderX, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getShowcase, getViewerState } from "../services/showcaseService";
import { formatShowcaseDate } from "../utils/imageUrl";
import { formatCategory } from "../utils/projectUtils";
import ScreenshotGallery from "../components/showcase/ScreenshotGallery";
import ExternalLinks from "../components/showcase/ExternalLinks";
import TeamList from "../components/showcase/TeamList";
import LikeButton from "../components/showcase/LikeButton";
import BookmarkButton from "../components/showcase/BookmarkButton";
import ShareButton from "../components/showcase/ShareButton";
import ReportButton from "../components/moderation/ReportButton";

function ShowcaseDetail() {
  const { slug } = useParams();
  const { user } = useAuth();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusCode, setStatusCode] = useState(null);
  const [error, setError] = useState("");
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError("");
        setStatusCode(null);
      }
    });

    getShowcase(slug, { signal: controller.signal })
      .then((data) => {
        setItem(data);
        document.title = `${data.title} — ForgeHub Showcase`;
      })
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setStatusCode(err.response?.status || null);
        setError(err.normalized?.message || "Could not load showcase.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => {
      controller.abort();
      document.title = "ForgeHub";
    };
  }, [slug]);

  useEffect(() => {
    if (!user || !item?.slug) return undefined;
    const controller = new AbortController();
    getViewerState([item.slug], { signal: controller.signal })
      .then((data) => {
        setLiked((data.liked || []).includes(item.slug));
        setBookmarked((data.bookmarked || []).includes(item.slug));
      })
      .catch(() => {});
    return () => controller.abort();
  }, [user, item?.slug]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3 text-velvet-muted">
        <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" aria-hidden="true" />
        <p className="text-sm">Loading showcase...</p>
      </div>
    );
  }

  if (statusCode === 400 || statusCode === 404) {
    return (
      <main className="max-w-lg mx-auto px-5 py-24 text-center space-y-4">
        <FolderX className="w-10 h-10 text-velvet-subtle mx-auto" aria-hidden="true" />
        <h1 className="font-serif italic text-3xl text-velvet-ink">
          Showcase not found
        </h1>
        <p className="text-sm text-velvet-muted">
          This showcase may have been unpublished, deleted, or the link is invalid.
        </p>
        <Link
          to="/showcase"
          className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
        >
          Browse showcase gallery
        </Link>
      </main>
    );
  }

  if (error || !item) {
    return (
      <main className="max-w-lg mx-auto px-5 py-24 text-center">
        <div
          role="alert"
          className="rounded-2xl border border-velvet-rose/35 bg-velvet-rose/10 p-6 space-y-3"
        >
          <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" aria-hidden="true" />
          <p className="text-sm text-velvet-rose">{error}</p>
        </div>
      </main>
    );
  }

  const publishedLabel = formatShowcaseDate(item.publishedAt || item.completedAt);

  return (
    <main className="max-w-5xl mx-auto px-5 py-12 space-y-10">
      <Link
        to="/showcase"
        className="inline-flex items-center gap-1.5 text-xs text-velvet-muted hover:text-velvet-ink transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>All showcases</span>
      </Link>

      <header className="rounded-3xl border border-velvet-line/16 bg-velvet-card/75 backdrop-blur-xl p-6 sm:p-9 space-y-6 shadow-2xl shadow-black/40">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full border border-velvet-lavender/30 bg-velvet-lavender/12 px-3 py-0.5 font-mono text-[11px] uppercase tracking-wider text-velvet-lavender">
              {formatCategory(item.category)}
            </span>
            {publishedLabel && (
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-velvet-subtle">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                {publishedLabel}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LikeButton
              slug={item.slug}
              liked={user ? liked : false}
              likeCount={item.likeCount}
              size="md"
              onChange={(next) => {
                setLiked(next.liked);
                setItem((prev) => ({ ...prev, likeCount: next.likeCount }));
              }}
            />
            <BookmarkButton
              slug={item.slug}
              bookmarked={user ? bookmarked : false}
              showLabel
              onChange={(next) => setBookmarked(next)}
            />
            <ShareButton slug={item.slug} title={item.title} />
            <ReportButton
              targetType="showcase"
              targetId={item.slug}
              targetLabel={item.title}
            />
          </div>
        </div>

        <div className="space-y-3">
          <h1 className="font-serif italic text-4xl sm:text-5xl font-normal text-velvet-ink wrap-break-word">
            {item.title}
          </h1>
          <p className="text-base sm:text-lg text-velvet-body leading-relaxed">
            {item.tagline}
          </p>
        </div>

        <ExternalLinks liveLink={item.liveLink} githubRepo={item.githubRepo} />
      </header>

      <ScreenshotGallery screenshots={item.screenshots} />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-8 space-y-6">
          <section className="rounded-3xl border border-velvet-line/14 bg-velvet-card/65 p-6 sm:p-8 space-y-3">
            <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
              About the build
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-velvet-body whitespace-pre-line wrap-break-word">
              {item.description}
            </p>
          </section>

          {item.techStack?.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
                Tech stack
              </h2>
              <ul className="flex flex-wrap gap-2">
                {item.techStack.map((tech) => (
                  <li
                    key={tech}
                    className="rounded-full border border-velvet-line/16 bg-velvet-surface px-3 py-1 font-mono text-xs text-velvet-body"
                  >
                    {tech}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="md:col-span-4 space-y-6">
          <TeamList members={item.members} />
        </aside>
      </div>
    </main>
  );
}

export default ShowcaseDetail;
