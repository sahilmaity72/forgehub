import "dotenv/config";
import mongoose from "mongoose";
import Showcase from "../models/Showcase.js";
import Like from "../models/Like.js";

// Pure helper: compare stored likeCount against aggregated Like counts.
export function findDriftedCounts(showcases, aggregatedRows) {
  const actualMap = new Map(
    (aggregatedRows || []).map((row) => [String(row._id), Number(row.count) || 0])
  );

  const drifted = [];
  for (const sc of showcases || []) {
    const actual = actualMap.get(String(sc._id)) || 0;
    const stored = Number(sc.likeCount) || 0;
    if (actual !== stored) {
      drifted.push({ _id: sc._id, from: stored, to: actual });
    }
  }
  return drifted;
}

async function run() {
  if (process.env.NODE_ENV === "production" && !process.argv.includes("--yes")) {
    console.error("Refusing to run in production without --yes.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  try {
    const [showcases, rows] = await Promise.all([
      Showcase.find({}).select("_id likeCount").lean(),
      Like.aggregate([{ $group: { _id: "$showcase", count: { $sum: 1 } } }]),
    ]);

    const drifted = findDriftedCounts(showcases, rows);
    if (drifted.length > 0) {
      await Showcase.bulkWrite(
        drifted.map((item) => ({
          updateOne: {
            filter: { _id: item._id },
            update: { $set: { likeCount: item.to } },
          },
        }))
      );
    }

    console.log(`Repair complete: fixed ${drifted.length} of ${showcases.length} showcase(s).`);
  } finally {
    await mongoose.disconnect();
  }
}

// Run only when executed directly from the command line.
if (process.argv[1] && process.argv[1].endsWith("repairShowcaseCounts.js")) {
  run().catch((err) => {
    console.error("Repair failed:", err?.message || "error");
    process.exit(1);
  });
}
