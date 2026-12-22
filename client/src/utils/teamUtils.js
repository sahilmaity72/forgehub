export const TEAM_ROLES = [
  { value: "frontend", label: "Frontend" },
  { value: "backend", label: "Backend" },
  { value: "fullstack", label: "Fullstack" },
  { value: "ui-ux", label: "UI / UX" },
  { value: "ml", label: "ML" },
  { value: "devops", label: "DevOps" },
  { value: "mobile", label: "Mobile" },
  { value: "qa", label: "QA" },
  { value: "other", label: "Other" },
];

export function formatTeamRole(value) {
  return TEAM_ROLES.find((item) => item.value === value)?.label || "Other";
}
