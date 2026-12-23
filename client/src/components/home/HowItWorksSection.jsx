import { Compass, Hammer, Sparkles } from "lucide-react";

const STEPS = [
  {
    number: "01",
    title: "Discover",
    description:
      "Browse open projects and builders filtered by stack, role, and goals.",
    icon: Compass,
  },
  {
    number: "02",
    title: "Match",
    description:
      "Spot teammates whose strengths and schedules naturally align with yours.",
    icon: Sparkles,
  },
  {
    number: "03",
    title: "Build",
    description:
      "Form your team and ship cleanly with tasks, chat, GitHub, and a showcase.",
    icon: Hammer,
  },
];

function HowItWorksSection() {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="py-20 sm:py-28 px-5 border-t border-velvet-line/10"
    >
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-velvet-subtle">
              How it works
            </p>
            <h2
              id="how-it-works-heading"
              className="mt-2 text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-velvet-ink"
            >
              From idea to{" "}
              <span className="font-serif italic font-normal text-velvet-lavender">
                shipped work
              </span>
            </h2>
          </div>
          <p className="max-w-sm text-sm text-velvet-muted">
            Three unhurried steps designed to replace noisy group chats.
          </p>
        </div>

        <ol className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-px rounded-2xl overflow-hidden bg-velvet-line/12 border border-velvet-line/12">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <li
                key={step.number}
                className="bg-velvet-surface/90 hover:bg-velvet-elevated p-7 sm:p-8 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-velvet-subtle">
                    {step.number}
                  </span>
                  <Icon
                    className="w-4 h-4 text-velvet-lavender"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-8 text-xl font-medium tracking-tight text-velvet-ink">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-velvet-muted">
                  {step.description}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export default HowItWorksSection;
