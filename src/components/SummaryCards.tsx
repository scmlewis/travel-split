import { useMemo } from "react";
import type { Expense, CurrencyCode, Member } from "../types";
import { CURRENCY_MAP } from "../types";
import Avatar from "./Avatar";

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
    <section>
      <div className="hero-canvas p-5 sm:p-6 animate-fadeIn">
        {/* Top editorial meta row */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-stone-400">
              Total Spent
            </span>
            {baseCurrency && (
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-white/15 text-stone-300">
                {baseCurrency}
              </span>
            )}
          </div>
          {expenses.length > 0 && (
            <span
              className="text-[10px] font-mono uppercase tracking-[0.12em] px-2.5 py-1 rounded-full font-semibold"
              style={
                pendingTransfers > 0
                  ? { background: "rgba(242, 106, 46, 0.2)", color: "#FF8C5A" }
                  : { background: "rgba(16, 185, 129, 0.18)", color: "#34D399" }
              }
            >
              {pendingTransfers > 0
                ? `${pendingTransfers} transfer${pendingTransfers !== 1 ? "s" : ""} open`
                : "All settled"}
            </span>
          )}
        </div>

        {/* Hero figure */}
        <div className="font-mono font-semibold text-4xl sm:text-5xl tracking-[-0.03em] tabular-nums leading-none mb-5 truncate text-stone-50">
          {baseSymbol}
          {totalSpent.toFixed(2)}
        </div>

        {/* Integrated Budget Bar */}
        {budget != null && budget > 0 && (() => {
          const pct = Math.min((totalSpent / budget) * 100, 100);
          const over = totalSpent > budget;
          const remaining = Math.max(budget - totalSpent, 0);
          const sym = baseCurrency ? (CURRENCY_MAP[baseCurrency]?.symbol ?? baseCurrency) : baseSymbol;
          return (
            <div className="mb-5">
              <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                <span className={over ? "text-red-400 font-semibold" : "text-stone-300"}>
                  {over ? `Over budget by ${sym}${(totalSpent - budget).toFixed(2)}` : `${sym}${remaining.toFixed(2)} left of ${sym}${budget.toFixed(0)}`}
                </span>
                <span className="text-stone-400 tabular-nums">{pct.toFixed(0)}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full overflow-hidden bg-white/10">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${pct}%`,
                    background: over ? "#F87171" : "#F26A2E",
                  }}
                />
              </div>
            </div>
          );
        })()}

        {/* Bottom editorial strip */}
        <div className="pt-4 flex items-center justify-between gap-3 border-t border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            {members.length > 0 && (
              <div className="flex items-center -space-x-1.5 shrink-0">
                {members.slice(0, 4).map((m) => (
                  <div key={m.id} className="ring-2 ring-[#1A1815] rounded-full">
                    <Avatar name={m.name} size="sm" />
                  </div>
                ))}
                {members.length > 4 && (
                  <span className="text-[10px] font-mono pl-2.5 text-stone-400">
                    +{members.length - 4}
                  </span>
                )}
              </div>
            )}
            <div className="text-xs text-stone-400 truncate">
              {memberCount} {memberCount === 1 ? "traveler" : "travelers"} · {expenses.length} {expenses.length === 1 ? "entry" : "entries"}
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-stone-400">
              Per Person
            </div>
            <div className="text-sm font-mono font-semibold tabular-nums text-stone-100">
              {baseSymbol}
              {perPerson.toFixed(2)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
