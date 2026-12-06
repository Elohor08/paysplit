import { Activity, Briefcase, GraduationCap, Home, PiggyBank, Plane, Receipt, Wallet } from "lucide-react";

// Full class names so Tailwind can see them at build time.
export const ACCENT = {
  green: { card: "from-green-100 to-white", icon: "bg-green-500", hex: "#22c55e" },
  orange: { card: "from-orange-100 to-white", icon: "bg-orange-500", hex: "#f97316" },
  purple: { card: "from-purple-100 to-white", icon: "bg-purple-500", hex: "#a855f7" },
  blue: { card: "from-blue-100 to-white", icon: "bg-blue-500", hex: "#3b82f6" },
  red: { card: "from-red-100 to-white", icon: "bg-red-500", hex: "#ef4444" },
  yellow: { card: "from-yellow-100 to-white", icon: "bg-yellow-500", hex: "#eab308" },
  teal: { card: "from-teal-100 to-white", icon: "bg-teal-500", hex: "#14b8a6" },
  pink: { card: "from-pink-100 to-white", icon: "bg-pink-500", hex: "#ec4899" },
};

const ICONS = {
  savings: PiggyBank,
  emergency: Activity,
  rent: Home,
  bills: Receipt,
  education: GraduationCap,
  travel: Plane,
  vacation: Plane,
  investment: Briefcase,
};

export const iconFor = (category) => ICONS[String(category ?? "").toLowerCase()] ?? Wallet;