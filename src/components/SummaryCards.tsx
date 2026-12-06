import { useMemo } from "react";
import type { Expense, CurrencyCode, Member } from "../types";
import { CURRENCY_MAP } from "../types";
import Avatar from "./Avatar";
import { WalletIcon, UsersIcon, CheckIcon, DollarIcon, ClipboardIcon } from "./Icons";

interface SummaryCardsProps {
  expenses: Expense[];
  memberCount: number;
  members?: Member[];
  pendingTransfers?: number;
  baseSymbol: string;
  budget?: number;
  baseCurrency?: CurrencyCode;
}

export default function SummaryCards({
  expenses,
  memberCount,
  members = [],
  pendingTransfers = 0,
  baseSymbol,
  budget,
  baseCurrency,
}: SummaryCardsProps) {
  const totalSpent = useMemo(() => expenses.reduce((sum, e) => sum + e.totalAmount * e.exchangeRate, 0), [expenses]);
  const perPerson = memberCount > 0 ? totalSpent / memberCount : 0;

  return (
    <section className="space-y-3">
      {/* Tactile Stitched Travel Purse Container */}
      <div className="travel-purse p-2.5 animate-fadeIn">
        {/* Subtle warm ambient glow inside purse */}
        <div
          className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full opacity-25 blur-2xl"
          style={{ background: "radial-gradient(circle, #F26A2E 0%, transparent 70%)" }}
          aria-hidden="true"
        />

        {/* Stitched inner pocket */}
        <div className="travel-purse-stitch px-4 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-6">
          {/* Purse Clasp Latch Tab */}
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{ background: "rgba(242, 106, 46, 0.2)", color: "#FF9260" }}
              >
                <WalletIcon className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-stone-300">
                Total Spent
              </span>
            </div>

            {/* Brass Clasp Pill */}
            <div className="travel-purse-clasp px-3 py-1 rounded-full flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full"
                style={{ background: "linear-gradient(135deg, #F6D38A 0%, #B8863B 100%)", boxShadow: "0 0 6px rgba(246, 211, 138, 0.6)" }}
              />
              <span className="text-[10px] font-mono font-semibold tracking-[0.14em] text-amber-100/90">
                {baseCurrency ?? "TRIP"} PURSE
              </span>
            </div>
          </div>

          {/* Hero Amount */}
          <div className="font-mono font-semibold text-4xl sm:text-5xl tracking-[-0.03em] tabular-nums leading-none text-stone-50 truncate">
            {baseSymbol}
            {totalSpent.toFixed(2)}
          </div>

          {/* Integrated Budget Meter inside the Purse */}
          {budget != null && budget > 0 && (() => {
            const pct = Math.min((totalSpent / budget) * 100, 100);
            const over = totalSpent > budget;
            const remaining = Math.max(budget - totalSpent, 0);
            const sym = baseCurrency ? (CURRENCY_MAP[baseCurrency]?.symbol ?? baseCurrency) : baseSymbol;
            return (
              <div className="mt-4 pt-3.5 border-t border-white/10">
                <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                  <span className={over ? "text-red-400 font-semibold" : "text-amber-100/90"}>
                    {over
                      ? `Over budget by ${sym}${(totalSpent - budget).toFixed(2)}`
                      : `${sym}${remaining.toFixed(2)} left in purse`}
                  </span>
                  <span className="text-stone-400 tabular-nums">
                    {pct.toFixed(0)}% of {sym}{budget.toFixed(0)}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full overflow-hidden bg-white/10">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      background: over
                        ? "linear-gradient(90deg, #EF4444, #F87171)"
                        : "linear-gradient(90deg, #D94E0F, #F59E0B)",
                    }}
                  />
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Lively Tinted Bento Grid with Background Patterns & Icons */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {/* Per Person Tile */}
        <div
          className="bento-tile bento-grid-bg p-3.5"
          style={{
            backgroundColor: "var(--md-sys-color-surface-container)",
            backgroundImage:
              "radial-gradient(circle at 100% 0%, rgba(217, 78, 15, 0.12), transparent 60%), linear-gradient(to right, color-mix(in srgb, var(--md-sys-color-on-surface) 4%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--md-sys-color-on-surface) 4%, transparent) 1px, transparent 1px)",
            backgroundSize: "100% 100%, 16px 16px, 16px 16px",
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.12em]" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Per Person
            </span>
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(217, 78, 15, 0.14)", color: "#D94E0F" }}>
              <UsersIcon className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-bold font-mono tabular-nums truncate" style={{ color: "var(--md-sys-color-on-surface)" }}>
            {baseSymbol}
            {perPerson.toFixed(2)}
          </div>
          <div className="text-[11px] mt-0.5" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            {memberCount} {memberCount === 1 ? "traveler" : "travelers"}
          </div>
        </div>

        {/* Settlement Status Tile */}
        <div
          className="bento-tile bento-grid-bg p-3.5"
          style={{
            backgroundColor: "var(--md-sys-color-surface-container)",
            backgroundImage:
              pendingTransfers > 0
                ? "radial-gradient(circle at 100% 0%, rgba(245, 158, 11, 0.14), transparent 60%), linear-gradient(to right, color-mix(in srgb, var(--md-sys-color-on-surface) 4%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--md-sys-color-on-surface) 4%, transparent) 1px, transparent 1px)"
                : "radial-gradient(circle at 100% 0%, rgba(16, 185, 129, 0.14), transparent 60%), linear-gradient(to right, color-mix(in srgb, var(--md-sys-color-on-surface) 4%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--md-sys-color-on-surface) 4%, transparent) 1px, transparent 1px)",
            backgroundSize: "100% 100%, 16px 16px, 16px 16px",
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.12em]" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Status
            </span>
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={
                pendingTransfers > 0
                  ? { background: "rgba(245, 158, 11, 0.16)", color: "#D97706" }
                  : { background: "rgba(16, 185, 129, 0.16)", color: "#059669" }
              }
            >
              {pendingTransfers > 0 ? <DollarIcon className="w-3.5 h-3.5" /> : <CheckIcon className="w-3.5 h-3.5" />}
            </div>
          </div>
          <div className="text-xl font-bold font-mono tabular-nums truncate" style={{ color: "var(--md-sys-color-on-surface)" }}>
            {pendingTransfers > 0 ? `${pendingTransfers} Open` : "Settled"}
          </div>
          <div className="text-[11px] mt-0.5" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            {pendingTransfers > 0 ? "transfers to clear" : "all square"}
          </div>
        </div>

        {/* Crew & Entries Tile */}
        <div
          className="bento-tile bento-grid-bg p-3.5 col-span-2 sm:col-span-1 flex sm:flex-col items-center sm:items-stretch justify-between gap-2"
          style={{
            backgroundColor: "var(--md-sys-color-surface-container)",
            backgroundImage:
              "radial-gradient(circle at 100% 0%, rgba(59, 91, 138, 0.13), transparent 60%), linear-gradient(to right, color-mix(in srgb, var(--md-sys-color-on-surface) 4%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--md-sys-color-on-surface) 4%, transparent) 1px, transparent 1px)",
            backgroundSize: "100% 100%, 16px 16px, 16px 16px",
          }}
        >
          <div className="flex items-center justify-between sm:mb-2">
            <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.12em]" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Crew &amp; Log
            </span>
            <div className="hidden sm:flex w-7 h-7 rounded-lg items-center justify-center" style={{ background: "rgba(59, 91, 138, 0.14)", color: "#3B5B8A" }}>
              <ClipboardIcon className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            {members.length > 0 ? (
              <div className="flex items-center -space-x-1.5">
                {members.slice(0, 4).map((m) => (
                  <div key={m.id} className="ring-2 rounded-full" style={{ ["--tw-ring-color" as string]: "var(--md-sys-color-surface-container)" }}>
                    <Avatar name={m.name} size="sm" />
                  </div>
                ))}
                {members.length > 4 && (
                  <span className="text-[10px] font-mono pl-2" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                    +{members.length - 4}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-xs" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>—</span>
            )}
            <span className="text-xs font-mono font-semibold" style={{ color: "var(--md-sys-color-on-surface)" }}>
              {expenses.length} {expenses.length === 1 ? "entry" : "entries"}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
