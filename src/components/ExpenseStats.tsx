import { useState } from "react";
import type { ReactNode } from "react";
import type { Member, CurrencyCode } from "../types";
import { useExpenseStats } from "../hooks/useExpenseStats";
import { getCategoryLabel, formatDateShort } from "../types";
import Avatar from "./Avatar";
import { WalletIcon, DollarIcon, ZapIcon, ClockIcon, PieChartIcon } from "./Icons";

const CATEGORY_PALETTE = [
  "#D94E0F", // International Orange
  "#2F6F5E", // Sage Pine
  "#3B5B8A", // Editorial Slate Blue
  "#D98A1F", // Saffron Ochre
  "#9B4D6B", // Mulberry Rose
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
  const [activeCat, setActiveCat] = useState<string | null>(null);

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

  const selectedMember = selectedMemberId !== "all" ? memberMap.get(selectedMemberId) : null;
  const selectedMemberStats = selectedMemberId !== "all"
    ? stats.memberSpending.find((m) => m.memberId === selectedMemberId) ?? null
    : null;

  const activeDayData = activeDay
    ? stats.spendingByDay.find((d) => d.date === activeDay) ?? null
    : stats.spendingByDay[stats.spendingByDay.length - 1] ?? null;

  const selectedCatData = activeCat
    ? stats.categoryBreakdown.find((c) => c.category === activeCat) ?? null
    : null;

  const inactiveBtn = {
    background: "var(--md-sys-color-surface-container-high)",
    color: "var(--md-sys-color-on-surface-variant)",
  };

  // Precompute SVG donut segments
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const pieSegments = stats.categoryBreakdown.reduce<
    Array<{ category: string; total: number; count: number; percentage: number; color: string; dash: number; offset: number }>
  >((acc, cat, idx) => {
    const prevSum = acc.reduce((s, item) => s + item.percentage, 0);
    const dash = (cat.percentage / 100) * circumference;
    const offset = -((prevSum / 100) * circumference);
    acc.push({
      ...cat,
      color: CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length],
      dash: Math.max(dash - 2.5, 1),
      offset,
    });
    return acc;
  }, []);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-mono font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
          Statistics
        </h2>
      </div>

      {/* Personal "My View" selector */}
      {members.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedMemberId("all")}
            className={`text-xs px-3 py-1.5 rounded-full whitespace-nowrap transition-all min-h-[34px] ${selectedMemberId === "all" ? "gradient-accent font-semibold" : ""}`}
            style={selectedMemberId !== "all" ? inactiveBtn : undefined}
          >
            Everyone
          </button>
          {members.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMemberId(m.id)}
              className={`text-xs px-3 py-1.5 rounded-full whitespace-nowrap transition-all min-h-[34px] flex items-center gap-1.5 ${selectedMemberId === m.id ? "gradient-accent font-semibold" : ""}`}
              style={selectedMemberId !== m.id ? inactiveBtn : undefined}
            >
              {m.name}
            </button>
          ))}
        </div>
      )}

      {/* Personal Spend Summary when a member is selected */}
      {selectedMember && selectedMemberStats && (
        <div className="travel-purse p-2.5 animate-fadeIn">
          <div className="travel-purse-stitch p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Avatar name={selectedMember.name} size="sm" />
                <span className="font-editorial text-lg text-stone-100">
                  {selectedMember.name}&apos;s Purse Share
                </span>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-amber-200">
                {stats.totalSpent > 0 ? `${((selectedMemberStats.totalOwed / stats.totalSpent) * 100).toFixed(0)}% of trip` : "0%"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400 mb-0.5">Actual Cost</div>
                <div className="text-sm sm:text-base font-bold font-mono tabular-nums text-amber-300 truncate">
                  {baseSymbol}{selectedMemberStats.totalOwed.toFixed(2)}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400 mb-0.5">Paid Out</div>
                <div className="text-sm sm:text-base font-bold font-mono tabular-nums text-stone-100 truncate">
                  {baseSymbol}{selectedMemberStats.totalPaid.toFixed(2)}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400 mb-0.5">Net</div>
                <div
                  className={`text-sm sm:text-base font-bold font-mono tabular-nums truncate ${
                    selectedMemberStats.net >= 0 ? "text-emerald-400" : "text-red-400"
                  }`}
                >
                  {selectedMemberStats.net >= 0 ? "+" : "-"}
                  {baseSymbol}{Math.abs(selectedMemberStats.net).toFixed(2)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lively Tinted Bento KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <BentoStatCard
          label="Total Spent"
          value={`${baseSymbol}${stats.totalSpent.toFixed(2)}`}
          sub={`${stats.expenseCount} entries`}
          tint="rgba(217, 78, 15, 0.14)"
          iconColor="#D94E0F"
          icon={<WalletIcon className="w-4 h-4" />}
        />
        <BentoStatCard
          label="Daily Burn"
          value={`${baseSymbol}${stats.dailyBurnRate.toFixed(2)}`}
          sub="per day avg"
          tint="rgba(47, 111, 94, 0.14)"
          iconColor="#2F6F5E"
          icon={<ZapIcon className="w-4 h-4" />}
        />
        <BentoStatCard
          label="Avg Expense"
          value={`${baseSymbol}${stats.averageExpense.toFixed(2)}`}
          sub={`1-time ${baseSymbol}${stats.oneTimeTotal.toFixed(0)}`}
          tint="rgba(59, 91, 138, 0.14)"
          iconColor="#3B5B8A"
          icon={<DollarIcon className="w-4 h-4" />}
        />
        <BentoStatCard
          label="Trip Span"
          value={`${stats.tripDuration}d`}
          sub={`${members.length} travelers`}
          tint="rgba(217, 138, 31, 0.16)"
          iconColor="#C87A14"
          icon={<ClockIcon className="w-4 h-4" />}
        />
      </div>

      {/* Interactive Pie / Donut Chart for Lump Categories */}
      {stats.categoryBreakdown.length > 0 && (
        <div
          className="bento-tile p-4 sm:p-5 animate-fadeIn"
          style={{ background: "var(--md-sys-color-surface-container)" }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(217, 78, 15, 0.12)", color: "#D94E0F" }}>
                <PieChartIcon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em]" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                  Spending by Category
                </div>
              </div>
            </div>
            {selectedCatData && (
              <button
                type="button"
                onClick={() => setActiveCat(null)}
                className="text-[11px] font-mono underline"
                style={{ color: "var(--md-sys-color-primary)" }}
              >
                Show all
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-5 items-center">
            {/* SVG Interactive Donut Chart */}
            <div className="relative w-44 h-44 mx-auto shrink-0">
              <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90" role="img" aria-label="Spending by category pie chart">
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke="var(--md-sys-color-surface-container-highest)"
                  strokeWidth="22"
                />
                {pieSegments.map((seg) => {
                  const isActive = activeCat === seg.category;
                  const dimmed = activeCat !== null && !isActive;
                  return (
                    <circle
                      key={seg.category}
                      cx="90"
                      cy="90"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isActive ? 28 : 22}
                      strokeDasharray={`${seg.dash} ${circumference}`}
                      strokeDashoffset={seg.offset}
                      strokeLinecap="butt"
                      opacity={dimmed ? 0.35 : 1}
                      className="cursor-pointer transition-all duration-300"
                      onClick={() => setActiveCat(isActive ? null : seg.category)}
                    />
                  );
                })}
              </svg>
              {/* Center Readout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                <span className="text-[10px] font-mono uppercase tracking-wider truncate max-w-[100px]" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                  {selectedCatData ? getCategoryLabel(selectedCatData.category) : "Total"}
                </span>
                <span className="text-base font-bold font-mono tabular-nums leading-tight mt-0.5" style={{ color: "var(--md-sys-color-on-surface)" }}>
                  {baseSymbol}
                  {(selectedCatData ? selectedCatData.total : stats.totalSpent).toFixed(0)}
                </span>
                <span className="text-[11px] font-mono font-semibold mt-0.5" style={{ color: "var(--md-sys-color-primary)" }}>
                  {selectedCatData ? `${selectedCatData.percentage.toFixed(0)}%` : `${stats.categoryBreakdown.length} cats`}
                </span>
              </div>
            </div>

            {/* Interactive Category Legend Grid */}
            <div className="grid grid-cols-1 gap-2">
              {pieSegments.map((seg) => {
                const isActive = activeCat === seg.category;
                return (
                  <button
                    key={seg.category}
                    type="button"
                    onClick={() => setActiveCat(isActive ? null : seg.category)}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition-all"
                    style={{
                      background: isActive ? "var(--md-sys-color-surface-container-high)" : "var(--md-sys-color-surface-container-low)",
                      border: isActive ? `1px solid ${seg.color}` : "1px solid transparent",
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ background: seg.color }} />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate" style={{ color: "var(--md-sys-color-on-surface)" }}>
                          {getCategoryLabel(seg.category)}
                        </div>
                        <div className="text-[10px] font-mono" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                          {seg.count} {seg.count === 1 ? "entry" : "entries"}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold font-mono tabular-nums" style={{ color: "var(--md-sys-color-on-surface)" }}>
                        {baseSymbol}{seg.total.toFixed(2)}
                      </div>
                      <div className="text-[10px] font-mono" style={{ color: seg.color }}>
                        {seg.percentage.toFixed(0)}%
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Largest expense highlight */}
      {stats.largestExpense && (
        <div
          className="bento-tile bento-grid-bg p-4 animate-fadeIn"
          style={{
            backgroundColor: "var(--md-sys-color-surface-container)",
            backgroundImage:
              "radial-gradient(circle at 100% 50%, rgba(217, 78, 15, 0.10), transparent 55%), linear-gradient(to right, color-mix(in srgb, var(--md-sys-color-on-surface) 4%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--md-sys-color-on-surface) 4%, transparent) 1px, transparent 1px)",
            backgroundSize: "100% 100%, 16px 16px, 16px 16px",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.14em] mb-1" style={{ color: "var(--md-sys-color-primary)" }}>
                Top Splurge
              </div>
              <div className="font-editorial text-xl font-medium truncate" style={{ color: "var(--md-sys-color-on-surface)" }}>
                {stats.largestExpense.title}
              </div>
              <div className="text-xs mt-0.5" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                {stats.largestExpense.date} · {memberMap.get(stats.largestExpense.payerId)?.name ?? "?"}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xl font-bold font-mono tabular-nums" style={{ color: "var(--md-sys-color-on-surface)" }}>
                {baseSymbol}{(stats.largestExpense.totalAmount * stats.largestExpense.exchangeRate).toFixed(2)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Spending by day (touch-interactive) */}
      {stats.spendingByDay.length > 1 && (
        <div className="bento-tile p-4 animate-fadeIn" style={{ background: "var(--md-sys-color-surface-container)" }}>
          <div className="flex items-center justify-between mb-3">
            <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em]" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Daily Pace
            </div>
            {activeDayData && (
              <div className="text-xs font-mono" style={{ color: "var(--md-sys-color-on-surface)" }}>
                {formatDateShort(activeDayData.date)}: <strong>{baseSymbol}{activeDayData.total.toFixed(2)}</strong>
              </div>
            )}
          </div>
          <div className="relative h-32">
            <div className="absolute inset-0 flex items-end gap-1.5" style={{ paddingBottom: "18px" }}>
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
                      className="w-full rounded-t-lg gradient-accent transition-all duration-300"
                      style={{
                        height: `${(d.total / maxDay) * 100}%`,
                        minHeight: d.total > 0 ? "8px" : "0px",
                        opacity: isSelected ? 1 : 0.6,
                      }}
                    />
                  </button>
                );
              })}
            </div>
            <div className="absolute bottom-0 left-0 right-0 flex gap-1.5">
              {stats.spendingByDay.map((d) => (
                <div key={d.date} className="flex-1 min-w-0 text-center text-[10px] font-mono truncate" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                  {d.date.slice(5)}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Spending by week */}
      {stats.spendingByWeek.length > 1 && (
        <div className="bento-tile p-4 animate-fadeIn" style={{ background: "var(--md-sys-color-surface-container)" }}>
          <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] mb-3" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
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
      <div className="bento-tile p-4 animate-fadeIn" style={{ background: "var(--md-sys-color-surface-container)" }}>
        <div className="flex items-center justify-between mb-3 gap-2">
          <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em]" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            By Traveler
          </div>
          <div className="flex gap-1 p-0.5 rounded-lg" style={{ background: "var(--md-sys-color-surface-container-low)" }}>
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
                      <span className="truncate font-medium" style={{ color: "var(--md-sys-color-on-surface)" }}>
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

      {/* Currency breakdown */}
      {stats.currencyBreakdown.length > 1 && (
        <div className="bento-tile p-4 animate-fadeIn" style={{ background: "var(--md-sys-color-surface-container)" }}>
          <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] mb-3" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            By Currency
          </div>
          <div className="space-y-2">
            {stats.currencyBreakdown.map((cb, idx) => (
              <div
                key={cb.currency}
                className="flex items-center justify-between text-sm py-1.5 transition-row row-enter"
                style={{ animationDelay: `${Math.min(idx, 10) * 30}ms`, borderBottom: "1px solid var(--md-sys-color-outline-variant)" }}
              >
                <div className="flex items-center gap-2">
                  <span className="stamp-badge" style={{ color: "var(--md-sys-color-primary)" }}>
                    {cb.currency}
                  </span>
                  <span className="text-xs" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>{cb.count}x</span>
                </div>
                <div className="text-right">
                  <span className="font-mono tabular-nums font-semibold amount-neutral">
                    {baseSymbol}{cb.totalConverted.toFixed(2)}
                  </span>
                  {cb.currency !== baseCurrency && (
                    <div className="text-[10px] font-mono" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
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

function BentoStatCard({
  label,
  value,
  sub,
  tint,
  iconColor,
  icon,
}: {
  label: string;
  value: string;
  sub: string;
  tint: string;
  iconColor: string;
  icon: ReactNode;
}) {
  return (
    <div
      className="bento-tile bento-grid-bg p-3.5"
      style={{
        backgroundColor: "var(--md-sys-color-surface-container)",
        backgroundImage: `radial-gradient(circle at 100% 0%, ${tint}, transparent 65%), linear-gradient(to right, color-mix(in srgb, var(--md-sys-color-on-surface) 4%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--md-sys-color-on-surface) 4%, transparent) 1px, transparent 1px)`,
        backgroundSize: "100% 100%, 16px 16px, 16px 16px",
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.12em] truncate" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
          {label}
        </span>
        <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: tint, color: iconColor }}>
          {icon}
        </div>
      </div>
      <div className="text-lg font-bold font-mono tabular-nums tracking-tight truncate" style={{ color: "var(--md-sys-color-on-surface)" }}>
        {value}
      </div>
      <div className="text-[10px] mt-0.5 truncate" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
        {sub}
      </div>
    </div>
  );
}
