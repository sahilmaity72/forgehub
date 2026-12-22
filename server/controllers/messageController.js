import Message from "../models/Message.js";
import { isValidObjectIdString } from "../utils/messageValidators.js";

const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 50;

export const listMessages = async (req, res, next) => {
  try {
    const { before, after } = req.query;

    if (before !== undefined && after !== undefined) {
      return res
        .status(400)
        .json({ message: "Provide only one of 'before' or 'after'" });
    }

    const rawLimit = Number.parseInt(String(req.query.limit ?? ""), 10);
    const limit =
      Number.isFinite(rawLimit) && rawLimit >= 1
        ? Math.min(MAX_LIMIT, rawLimit)
        : DEFAULT_LIMIT;

    const filter = { project: req.project._id };
    let sortOrder = { _id: -1 };
    let reverseForDisplay = true;

    if (before !== undefined) {
      if (!isValidObjectIdString(String(before))) {
        return res.status(400).json({ message: "Invalid 'before' message ID" });
      }
      filter._id = { $lt: before };
    } else if (after !== undefined) {
      if (!isValidObjectIdString(String(after))) {
        return res.status(400).json({ message: "Invalid 'after' message ID" });
      }
      filter._id = { $gt: after };
      // Catch-up after reconnect reads oldest-first so no gap is skipped.
      sortOrder = { _id: 1 };
      reverseForDisplay = false;
    }

    // Fetch one extra document to know reliably whether more messages exist.
    const docs = await Message.find(filter)
      .sort(sortOrder)
      .limit(limit + 1)
      .populate("sender", "name avatar")
      .lean();

    const hasMore = docs.length > limit;
    const sliced = hasMore ? docs.slice(0, limit) : docs;
    const messages = reverseForDisplay ? sliced.reverse() : sliced;

    return res.status(200).json({ messages, hasMore });
  } catch (error) {
    return next(error);
  }
};
