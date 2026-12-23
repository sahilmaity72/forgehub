// Escape every RegExp metacharacter before turning user text into a regex.
// Used ONLY for anchored, case-insensitive PREFIX searches (^escaped) on
// admin user name/email lookups.
// NOTE: A regex prefix search without a matching index scans the collection;
// that is acceptable only at ForgeHub's small resume-project scale.
const REGEX_META = /[.*+?^${}()|[\]\\]/g;

export function escapeRegExp(text) {
  if (typeof text !== "string") return "";
  return text.replace(REGEX_META, "\\$&");
}
