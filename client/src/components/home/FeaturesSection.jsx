import {
  GitBranch,
  Kanban,
  MessageSquare,
  Rocket,
  Sparkles,
  Users,
} from "lucide-react";

const FEATURES = [
  {
    title: "Smart matching",
    description:
      "Compatibility scores pair you with developers who balance your stack and pace.",
    icon: Sparkles,
  },
  {
    title: "Team workspaces",
    description:
      "A calm shared home for project goals, open roles, and active collaborators.",
    icon: Users,
  },
  {
    title: "Kanban tasks",
    description:
      "Move milestones from backlog to shipped with effortless visual clarity.",
    icon: Kanban,
  },
  {
    title: "Real-time chat",
    description:
      "Keep design feedback, reviews, and quick decisions right beside the work.",
    icon: MessageSquare,
  },
  {
    title: "GitHub integration",
    description:
      "Connect your repository to view stats, topics, license, and language breakdowns in one place.",
    icon: GitBranch,
  },
  {
    title: "Project showcase",
    description:
      "Present finished builds with full team credits for recruiters and peers.",
    icon: Rocket,
  },
];

function FeaturesSection() {
  return (
    <section
      aria-labelledby="features-heading"
      className="py-20 sm:py-28 px-5 border-t border-velvet-line/10"
    >
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-velvet-subtle">
            Platform
          </p>
          <h2
            id="features-heading"
            className="mt-2 text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-velvet-ink"
          >
            Everything you need,{" "}
            <span className="font-serif italic font-normal text-velvet-lavender">
              nothing noisy
            </span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-velvet-muted">
            Thoughtful tools built to help small engineering teams stay aligned.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px rounded-2xl overflow-hidden bg-velvet-line/12 border border-velvet-line/12">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.title}
                className="group bg-velvet-surface/90 hover:bg-velvet-elevated p-7 sm:p-8 transition-colors"
              >
                <Icon
                  className="w-5 h-5 text-velvet-lavender opacity-85 group-hover:opacity-100 transition-opacity"
                  aria-hidden="true"
                />
                <h3 className="mt-6 text-base font-medium tracking-tight text-velvet-ink">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-velvet-muted">
                  {feature.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default FeaturesSection;
