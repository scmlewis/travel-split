import { useState } from "react";
import type { Member, CurrencyCode } from "../types";
import { useExpenseStats } from "../hooks/useExpenseStats";
import { getCategoryLabel, formatDateShort } from "../types";
import Avatar from "./Avatar";

const CATEGORY_PALETTE = [
  "#D94E0F", // International Orange
  "#2F6F5E", // Sage Pine
  "#3B5B8A", // Editorial Slate Blue
  "#B58327", // Ochre Gold
  "#7D4E57", // Mulberry
  "#645E55", // Warm Stone
];

interface ExpenseStatsProps {
  expenses: import("../types").Expense[];
  members: Member[];
  baseCurrency: CurrencyCode;
  baseSymbol: string;
}

export default function ExpenseStats({ expenses, members, baseCurrency, baseSymbol }: ExpenseStatsProps) {
  const stats = useExpenseStats(expenses, members);
  const memberMap = new Map(members.map((m) => [m.id, m]));
  const [selectedMemberId, setSelectedMemberId] = useState<string>("all");
  const [memberMetric, setMemberMetric] = useState<"owed" | "paid">("owed");
  const [activeDay, setActiveDay] = useState<string | null>(null);

  if (stats.expenseCount === 0) {
    return (
      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
          Statistics
        </h2>
        <div className="card-elevated text-center py-12 px-4 animate-fadeIn">
          <div className="text-lg font-medium mb-1" style={{ color: "var(--md-sys-color-on-surface)" }}>No data yet</div>
          <div className="text-sm" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>Add expenses to see statistics</div>
        </div>
      </section>
    );
  }

  const maxDay = Math.max(...stats.spendingByDay.map((d) => d.total), 1);
  const maxWeek = Math.max(...stats.spendingByWeek.map((w) => w.total), 1);
  const maxMemberVal = Math.max(
    ...stats.memberSpending.map((m) => (memberMetric === "owed" ? m.totalOwed : m.totalPaid)),
    1,
  );
  const maxCat = stats.categoryBreakdown.length > 0 ? stats.categoryBreakdown[0].total : 1;

  const selectedMember = selectedMemberId !== "all" ? memberMap.get(selectedMemberId) : null;
  const selectedMemberStats = selectedMemberId !== "all"
    ? stats.memberSpending.find((m) => m.memberId === selectedMemberId) ?? null
    : null;

  const activeDayData = activeDay
    ? stats.spendingByDay.find((d) => d.date === activeDay) ?? null
    : stats.spendingByDay[stats.spendingByDay.length - 1] ?? null;

  const inactiveBtn = {
    background: "var(--md-sys-color-surface-container-high)",
    color: "var(--md-sys-color-on-surface-variant)",
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
          Statistics
        </h2>
      </div>

      {/* Personal "My View" selector */}
      {members.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedMemberId("all")}
            className={`text-xs px-3 py-1.5 rounded-lg whitespace-nowrap transition-all min-h-[34px] ${selectedMemberId === "all" ? "gradient-accent font-semibold" : ""}`}
            style={selectedMemberId !== "all" ? inactiveBtn : undefined}
          >
            Everyone
          </button>
          {members.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMemberId(m.id)}
              className={`text-xs px-3 py-1.5 rounded-lg whitespace-nowrap transition-all min-h-[34px] flex items-center gap-1.5 ${selectedMemberId === m.id ? "gradient-accent font-semibold" : ""}`}
              style={selectedMemberId !== m.id ? inactiveBtn : undefined}
            >
              {m.name}
            </button>
          ))}
        </div>
      )}

      {/* Personal Spend Summary when a member is selected */}
      {selectedMember && selectedMemberStats && (
        <div className="card-elevated p-4 animate-fadeIn space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Avatar name={selectedMember.name} size="sm" />
              <span className="text-sm font-semibold" style={{ color: "var(--md-sys-color-on-surface)" }}>
                {selectedMember.name}&apos;s Personal Spend
              </span>
            </div>
            <span className="text-xs font-mono" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              {stats.totalSpent > 0 ? `${((selectedMemberStats.totalOwed / stats.totalSpent) * 100).toFixed(0)}% of trip` : "0%"}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl" style={{ background: "var(--md-sys-color-surface-container)" }}>
              <div className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                Actual Cost
              </div>
              <div className="text-base font-bold tabular-nums amount-large truncate">
                {baseSymbol}{selectedMemberStats.totalOwed.toFixed(2)}
              </div>
            </div>
            <div className="p-3 rounded-xl" style={{ background: "var(--md-sys-color-surface-container)" }}>
              <div className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                Paid Out
              </div>
              <div className="text-base font-bold tabular-nums amount-neutral truncate">
                {baseSymbol}{selectedMemberStats.totalPaid.toFixed(2)}
              </div>
            </div>
            <div className="p-3 rounded-xl" style={{ background: "var(--md-sys-color-surface-container)" }}>
              <div className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                Net
              </div>
              <div
                className={`text-base font-bold tabular-nums font-mono truncate ${
                  selectedMemberStats.net >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500 dark:text-red-400"
                }`}
              >
                {selectedMemberStats.net >= 0 ? "+" : "-"}
                {baseSymbol}{Math.abs(selectedMemberStats.net).toFixed(2)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Overview cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total Spent" value={`${baseSymbol}${stats.totalSpent.toFixed(2)}`} accent />
        <StatCard label="Avg Expense" value={`${baseSymbol}${stats.averageExpense.toFixed(2)}`} />
        <StatCard label="Daily Burn" value={`${baseSymbol}${stats.dailyBurnRate.toFixed(2)}`} />
        <StatCard label="Trip Duration" value={`${stats.tripDuration}d`} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Expenses" value={String(stats.expenseCount)} />
        <StatCard label="Members" value={String(members.length)} />
        <StatCard label="Recurring" value={`${stats.recurringCount}`} />
        <StatCard label="One-time" value={baseSymbol + stats.oneTimeTotal.toFixed(0)} />
      </div>

      {/* Largest expense */}
      {stats.largestExpense && (
        <div className="card-elevated p-4 animate-fadeIn">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                Largest Expense
              </div>
              <div className="text-base font-bold truncate" style={{ color: "var(--md-sys-color-on-surface)" }}>
                {stats.largestExpense.title}
              </div>
              <div className="text-xs" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                {stats.largestExpense.date} · {memberMap.get(stats.largestExpense.payerId)?.name ?? "?"}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-lg font-bold amount-large">
                {baseSymbol}{(stats.largestExpense.totalAmount * stats.largestExpense.exchangeRate).toFixed(2)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Spending by day (touch-interactive) */}
      {stats.spendingByDay.length > 1 && (
        <div className="card-elevated p-4 animate-fadeIn">
          <div className="flex items-center justify-between mb-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Spending by Day
            </div>
            {activeDayData && (
              <div className="text-xs font-mono" style={{ color: "var(--md-sys-color-on-surface)" }}>
                {formatDateShort(activeDayData.date)}: <strong>{baseSymbol}{activeDayData.total.toFixed(2)}</strong>
              </div>
            )}
          </div>
          <div className="relative h-32">
            <div className="absolute inset-0 flex items-end gap-1" style={{ paddingBottom: "18px" }}>
              {stats.spendingByDay.map((d) => {
                const isSelected = activeDayData?.date === d.date;
                return (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => setActiveDay(d.date)}
                    className="flex-1 min-w-0 h-full flex items-end justify-center cursor-pointer"
                    aria-label={`${d.date}: ${baseSymbol}${d.total.toFixed(2)}`}
                  >
                    <div
                      className="w-full rounded-t-md gradient-accent transition-all duration-300"
                      style={{
                        height: `${(d.total / maxDay) * 100}%`,
                        minHeight: d.total > 0 ? "6px" : "0px",
                        opacity: isSelected ? 1 : 0.65,
                      }}
                    />
                  </button>
                );
              })}
            </div>
            <div className="absolute bottom-0 left-0 right-0 flex gap-1">
              {stats.spendingByDay.map((d) => (
                <div key={d.date} className="flex-1 min-w-0 text-center text-[9px] truncate" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                  {d.date.slice(5)}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Spending by week */}
      {stats.spendingByWeek.length > 1 && (
        <div className="card-elevated p-4 animate-fadeIn">
          <div className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            Spending by Week
          </div>
          <div className="space-y-2">
            {stats.spendingByWeek.map((w) => (
              <div key={w.date}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span style={{ color: "var(--md-sys-color-on-surface-variant)" }}>Week of {w.date.slice(5)}</span>
                  <span className="font-mono font-semibold" style={{ color: "var(--md-sys-color-on-surface)" }}>
                    {baseSymbol}{w.total.toFixed(2)}
                  </span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--md-sys-color-surface-container-highest)" }}>
                  <div className="h-full rounded-full gradient-accent" style={{ width: `${(w.total / maxWeek) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Member spending (Actual Share vs Paid toggle) */}
      <div className="card-elevated p-4 animate-fadeIn">
        <div className="flex items-center justify-between mb-3 gap-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            By Member
          </div>
          <div className="flex gap-1 p-0.5 rounded-lg" style={{ background: "var(--md-sys-color-surface-container)" }}>
            <button
              type="button"
              onClick={() => setMemberMetric("owed")}
              className={`text-[11px] px-2.5 py-1 rounded-md font-medium transition-all ${memberMetric === "owed" ? "gradient-accent font-semibold" : ""}`}
              style={memberMetric !== "owed" ? { color: "var(--md-sys-color-on-surface-variant)" } : undefined}
            >
              Actual Cost
            </button>
            <button
              type="button"
              onClick={() => setMemberMetric("paid")}
              className={`text-[11px] px-2.5 py-1 rounded-md font-medium transition-all ${memberMetric === "paid" ? "gradient-accent font-semibold" : ""}`}
              style={memberMetric !== "paid" ? { color: "var(--md-sys-color-on-surface-variant)" } : undefined}
            >
              Paid Out
            </button>
          </div>
        </div>
        <div className="space-y-3">
          {[...stats.memberSpending]
            .sort((a, b) => (memberMetric === "owed" ? b.totalOwed - a.totalOwed : b.totalPaid - a.totalPaid))
            .map((ms, idx) => {
              const member = memberMap.get(ms.memberId);
              const val = memberMetric === "owed" ? ms.totalOwed : ms.totalPaid;
              return (
                <div key={ms.memberId} className="transition-row row-enter" style={{ animationDelay: `${Math.min(idx, 10) * 30}ms` }}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar name={member?.name ?? "?"} size="sm" />
                      <span className="truncate" style={{ color: "var(--md-sys-color-on-surface)" }}>
                        {member?.name ?? "?"}
                      </span>
                      <span className="text-xs shrink-0" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                        {memberMetric === "owed"
                          ? `paid ${baseSymbol}${ms.totalPaid.toFixed(0)}`
                          : `${ms.expenseCount}x`}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums font-semibold amount-neutral shrink-0">
                      {baseSymbol}{val.toFixed(2)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--md-sys-color-surface-container-highest)" }}>
                    <div
                      className="h-full rounded-full gradient-accent transition-all duration-500"
                      style={{ width: `${(val / maxMemberVal) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* Category breakdown */}
      {stats.categoryBreakdown.length > 0 && (
        <div className="card-elevated p-4 animate-fadeIn">
          <div className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            By Category
          </div>
          {/* Stacked editorial proportion bar */}
          <div className="h-3 w-full rounded-full overflow-hidden flex gap-0.5 mb-4" style={{ background: "var(--md-sys-color-surface-container-highest)" }}>
            {stats.categoryBreakdown.map((cat, idx) => (
              <div
                key={cat.category}
                style={{
                  width: `${Math.max(cat.percentage, 2)}%`,
                  background: CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length],
                }}
                title={`${getCategoryLabel(cat.category)}: ${cat.percentage.toFixed(0)}%`}
              />
            ))}
          </div>
          <div className="space-y-3">
            {stats.categoryBreakdown.map((cat, idx) => {
              const barColor = CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length];
              return (
                <div key={cat.category} className="transition-row row-enter" style={{ animationDelay: `${Math.min(idx, 10) * 30}ms` }}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="flex items-center gap-2" style={{ color: "var(--md-sys-color-on-surface)" }}>
                      <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: barColor }} />
                      {getCategoryLabel(cat.category)}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>{cat.count}x</span>
                      <span className="font-mono tabular-nums font-semibold amount-neutral">
                        {baseSymbol}{cat.total.toFixed(2)}
                      </span>
                      <span className="text-xs w-10 text-right font-mono" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                        {cat.percentage.toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--md-sys-color-surface-container-highest)" }}>
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${(cat.total / maxCat) * 100}%`, background: barColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Currency breakdown */}
      {stats.currencyBreakdown.length > 1 && (
        <div className="card-elevated p-4 animate-fadeIn">
          <div className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            By Currency
          </div>
          <div className="space-y-2">
            {stats.currencyBreakdown.map((cb, idx) => (
              <div
                key={cb.currency}
                className="flex items-center justify-between text-sm py-1 transition-row row-enter"
                style={{ animationDelay: `${Math.min(idx, 10) * 30}ms`, borderBottom: "1px solid var(--md-sys-color-outline-variant)" }}
              >
                <div>
                  <span className="font-medium" style={{ color: "var(--md-sys-color-on-surface)" }}>{cb.currency}</span>
                  <span className="text-xs ml-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>{cb.count}x</span>
                </div>
                <div className="text-right">
                  <span className="font-mono tabular-nums amount-neutral">
                    {baseSymbol}{cb.totalConverted.toFixed(2)}
                  </span>
                  {cb.currency !== baseCurrency && (
                    <div className="text-[10px]" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                      ({cb.totalOriginal.toFixed(0)} {cb.currency})
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="card-elevated p-3">
      <div className="text-[11px] font-medium uppercase tracking-wider mb-1 truncate" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
        {label}
      </div>
      <div className={`text-lg font-bold tabular-nums tracking-tight ${accent ? "amount-large" : "amount-neutral"}`}>
        {value}
      </div>
    </div>
  );
}
