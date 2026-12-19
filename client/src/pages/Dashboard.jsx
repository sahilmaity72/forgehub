import { Calendar, Mail, ShieldCheck, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function formatJoinDate(dateString) {
  if (!dateString) return "Unavailable";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Unavailable";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function Dashboard() {
  const { user } = useAuth();

  const details = [
    {
      label: "Email",
      value: user?.email || "Unavailable",
      icon: Mail,
    },
    {
      label: "Role",
      value: user?.role || "Unavailable",
      icon: ShieldCheck,
      capitalize: true,
    },
    {
      label: "Member since",
      value: formatJoinDate(user?.createdAt),
      icon: Calendar,
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center shrink-0">
            <User className="w-6 h-6 text-indigo-400" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-white truncate">
              Welcome, {user?.name}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Your account details loaded from your authenticated session.
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {details.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-xl bg-slate-950 border border-slate-800 p-4"
              >
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                  <Icon className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>{item.label}</span>
                </div>
                <p
                  className={`mt-2 text-sm font-medium text-white break-all ${
                    item.capitalize ? "capitalize" : ""
                  }`}
                >
                  {item.value}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
