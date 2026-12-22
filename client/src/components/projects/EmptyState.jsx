import { FolderOpen } from "lucide-react";

function EmptyState({ icon, title, description, action }) {
  const Icon = icon || FolderOpen;
  return (
    <div className="rounded-3xl border border-velvet-line/14 bg-velvet-card/55 p-10 sm:p-14 text-center space-y-4">
      <div className="w-12 h-12 rounded-2xl bg-velvet-lavender/10 border border-velvet-line/20 flex items-center justify-center mx-auto">
        <Icon className="w-5 h-5 text-velvet-lavender" aria-hidden="true" />
      </div>
      <div className="space-y-1.5 max-w-md mx-auto">
        <h2 className="text-xl font-medium text-velvet-ink">{title}</h2>
        {description && (
          <p className="text-sm text-velvet-muted leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export default EmptyState;
