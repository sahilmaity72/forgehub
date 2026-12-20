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
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
      <div aria-hidden="true" className="velvet-mesh pointer-events-none absolute inset-0 opacity-60" />
      <div className="relative max-w-4xl mx-auto px-5 py-14">
        <div className="bg-[#191525]/70 backdrop-blur-xl border border-[#d8c6ff]/16 rounded-3xl p-7 sm:p-9 shadow-2xl shadow-black/40">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#dfd2ff]/12 border border-[#d8c6ff]/25 flex items-center justify-center shrink-0">
              <User className="w-5 h-5 text-[#dfd2ff]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#f7f4fc] truncate">
                Welcome,{" "}
                <span className="font-serif italic font-normal text-[#dfd2ff]">
                  {user?.name}
                </span>
              </h1>
              <p className="mt-1 text-sm text-[#aea5c4]">
                Your account details loaded from your authenticated session.
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-px sm:grid-cols-3 rounded-2xl overflow-hidden bg-[#d8c6ff]/12 border border-[#d8c6ff]/12">
            {details.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="bg-[#13101d]/90 p-5"
                >
                  <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#9b90b5]">
                    <Icon className="w-3.5 h-3.5 text-[#dfd2ff] shrink-0" />
                    <span>{item.label}</span>
                  </div>
                  <p
                    className={`mt-2.5 text-sm font-medium text-[#f7f4fc] break-all ${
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
    </div>
  );
}

export default Dashboard;
