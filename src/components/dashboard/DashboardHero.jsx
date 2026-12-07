import { useEffect, useState } from "react";
import { Bell, ChevronRight, Plus, Upload } from "lucide-react";
import Button from "../common/Button";
import { greeting, longDate } from "../../utils/dashboardData";

// Shown only when there are no notifications yet.
const WELCOME = { id: "welcome", message: "Welcome to Paysplit. Your next step is to complete onboarding." };
const ALL_SET = { id: "all-set", message: "You're all set. Salary updates and splits will show up here." };

export default function DashboardHero({ firstName, notifications, onboarded, exporting, onExport, onCreateWallet }) {
  const items = notifications.length ? notifications : [onboarded ? ALL_SET : WELCOME];
  const [index, setIndex] = useState(0);
  const active = index % items.length;
  const { weekday, rest } = longDate();

  useEffect(() => {
    if (items.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % items.length), 6000);
    return () => clearInterval(t);
  }, [items.length]);

  return (
    <section
      className="text-white"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 60% 90% at 0% 100%, rgba(18,98,160,0.35), transparent 70%), linear-gradient(180deg, #050505 0%, #07141f 100%)",
      }}
    >
      <div className="relative mx-auto flex min-h-[320px] max-w-[1440px] flex-col justify-end gap-5 px-4 pb-6 pt-8 sm:px-9 lg:min-h-[360px] lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 lg:max-w-[calc(50%-170px)]">
          <h1 className="truncate text-3xl font-medium sm:text-4xl lg:text-[32px]">
            {greeting()}, {firstName}!
          </h1>
          <p className="mt-1 text-sm text-white/80 sm:text-base">
            <span className="font-semibold text-white">{weekday},</span> {rest}
          </p>
        </div>

        <div className="flex flex-col rounded-2xl border border-white/10 bg-gradient-to-b from-[#0c2033] to-[#08131f] p-4 lg:absolute lg:bottom-0 lg:left-1/2 lg:top-[30%] lg:w-[300px] lg:-translate-x-1/2 lg:rounded-b-none">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">
              <Bell className="h-4 w-4" /> Notification
            </span>
            {/* TODO: link to the notifications page once it exists */}
            <button type="button" className="flex items-center gap-1 text-brand-500 hover:underline">
              View <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-5 text-base leading-snug">{items[active].message}</p>
          <div className="mt-auto flex justify-center gap-1.5 pt-6">
            {items.map((n, i) => (
              <button
                key={n.id ?? i}
                type="button"
                aria-label={`Show notification ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-1 rounded-full transition-all ${i === active ? "w-6 bg-brand-500" : "w-1.5 bg-white/30"}`}
              />
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            variant="outline"
            loading={exporting}
            onClick={onExport}
            className="!h-[52px] !w-auto gap-2 !rounded-xl !border !border-white/30 !bg-white/5 !px-6 !text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] backdrop-blur-sm hover:!bg-white/10"
          >
            Export <Upload className="h-4 w-4" />
          </Button>
          <Button onClick={onCreateWallet} className="!h-[52px] !w-auto px-6">
            <Plus className="h-4 w-4" /> Create Wallet
          </Button>
        </div>
      </div>
    </section>
  );
}