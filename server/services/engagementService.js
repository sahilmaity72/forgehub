import LikeModel from "../models/Like.js";
import BookmarkModel from "../models/Bookmark.js";
import ShowcaseModel from "../models/Showcase.js";

/*
 * ORDERING & REPAIR NOTE:
 * We upsert/delete the Like row FIRST, and ONLY increment/decrement Showcase.likeCount
 * when the write actually created or removed a row (upsertedCount === 1 or deletedCount === 1).
 * In a rare crash between the two non-transactional writes, `likeCount` could drift by 1;
 * running `npm run repair:showcase-counts` recomputes exact totals from the Like collection.
 */
export function createEngagementService({
  Like = LikeModel,
  Bookmark = BookmarkModel,
  Showcase = ShowcaseModel,
} = {}) {
  async function like(userId, showcaseId) {
    const res = await Like.updateOne(
      { showcase: showcaseId, user: userId },
      { $setOnInsert: { showcase: showcaseId, user: userId } },
      { upsert: true }
    );

    const created = res?.upsertedCount === 1;
    let updated;
    if (created) {
      updated = await Showcase.findByIdAndUpdate(
        showcaseId,
        { $inc: { likeCount: 1 } },
        { returnDocument: "after", select: "likeCount" }
      );
    } else {
      updated = await Showcase.findById(showcaseId, "likeCount");
    }

    return {
      liked: true,
      created,
      likeCount: Math.max(0, Number(updated?.likeCount) || 0),
    };
  }

  async function unlike(userId, showcaseId) {
    const res = await Like.deleteOne({ showcase: showcaseId, user: userId });
    let updated;

    if (res?.deletedCount === 1) {
      // Never allow likeCount to drop below 0.
      updated = await Showcase.findOneAndUpdate(
        { _id: showcaseId, likeCount: { $gt: 0 } },
        { $inc: { likeCount: -1 } },
        { returnDocument: "after", select: "likeCount" }
      );
      if (!updated) {
        updated = await Showcase.findById(showcaseId, "likeCount");
      }
    } else {
      updated = await Showcase.findById(showcaseId, "likeCount");
    }

    return {
      liked: false,
      likeCount: Math.max(0, Number(updated?.likeCount) || 0),
    };
  }

  async function bookmark(userId, showcaseId) {
    await Bookmark.updateOne(
      { showcase: showcaseId, user: userId },
      { $setOnInsert: { showcase: showcaseId, user: userId } },
      { upsert: true }
    );
    return { bookmarked: true };
  }

  async function unbookmark(userId, showcaseId) {
    await Bookmark.deleteOne({ showcase: showcaseId, user: userId });
    return { bookmarked: false };
  }

  return { like, unlike, bookmark, unbookmark };
}

export const { like, unlike, bookmark, unbookmark } = createEngagementService();
