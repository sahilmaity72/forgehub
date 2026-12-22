import { Link } from "react-router-dom";
import { Image as ImageIcon } from "lucide-react";
import { thumbnailUrl } from "../../utils/imageUrl";
import { formatCategory } from "../../utils/projectUtils";
import { getInitials } from "../../utils/profileUtils";
import LikeButton from "./LikeButton";
import BookmarkButton from "./BookmarkButton";

function ShowcaseCard({
  item,
  liked = false,
  bookmarked = false,
  onLikeChange,
  onBookmarkChange,
  showActions = true,
}) {
  const coverSrc = item.cover?.url ? thumbnailUrl(item.cover.url, 640) : null;
  const visibleTech = Array.isArray(item.techStack) ? item.techStack.slice(0, 4) : [];

  return (
    <article className="group flex flex-col rounded-3xl border border-velvet-line/15 bg-velvet-card/70 hover:border-velvet-lavender/35 hover:bg-velvet-elevated/80 transition-colors overflow-hidden shadow-lg shadow-black/25">
      <Link
        to={`/showcase/${encodeURIComponent(item.slug)}`}
        className="relative block aspect-video bg-velvet-surface overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
      >
        {coverSrc ? (
          <img
            src={coverSrc}
            alt={item.cover?.alt || item.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-velvet-faint">
            <ImageIcon className="w-8 h-8" aria-hidden="true" />
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-full border border-velvet-line/25 bg-velvet-bg/80 backdrop-blur-md px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-velvet-lavender">
          {formatCategory(item.category)}
        </span>
      </Link>

      <div className="flex flex-col flex-1 p-5 gap-3">
        <Link
          to={`/showcase/${encodeURIComponent(item.slug)}`}
          className="space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender rounded"
        >
          <h3 className="text-lg font-medium tracking-tight text-velvet-ink group-hover:text-velvet-lavender transition-colors line-clamp-1">
            {item.title}
          </h3>
          <p className="text-xs leading-relaxed text-velvet-muted line-clamp-2">
            {item.tagline}
          </p>
        </Link>

        {visibleTech.length > 0 && (
          <ul aria-label="Tech stack" className="flex flex-wrap gap-1.5">
            {visibleTech.map((tech) => (
              <li
                key={tech}
                className="rounded-full border border-velvet-line/14 bg-velvet-surface px-2.5 py-0.5 font-mono text-[10px] text-velvet-body"
              >
                {tech}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto pt-3 border-t border-velvet-line/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-full overflow-hidden border border-velvet-line/25 bg-velvet-lavender/15 flex items-center justify-center shrink-0">
              {item.owner?.avatar ? (
                <img
                  src={item.owner.avatar}
                  alt=""
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-mono text-[9px] font-semibold text-velvet-lavender">
                  {getInitials(item.owner?.name || "Dev")}
                </span>
              )}
            </span>
            <span className="text-xs text-velvet-body truncate">
              {item.owner?.name || "Developer"}
            </span>
          </div>

          {showActions ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <LikeButton
                slug={item.slug}
                liked={liked}
                likeCount={item.likeCount}
                onChange={onLikeChange}
              />
              <BookmarkButton
                slug={item.slug}
                bookmarked={bookmarked}
                onChange={onBookmarkChange}
              />
            </div>
          ) : (
            <span className="font-mono text-[11px] text-velvet-rose shrink-0">
              ♥ {item.likeCount}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export default ShowcaseCard;
