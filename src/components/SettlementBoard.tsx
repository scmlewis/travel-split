import { useMemo, useState } from "react";
import type { Member, Settlement, MemberBalance, Repayment } from "../types";
import Avatar from "./Avatar";
import { useToast } from "../hooks/useToast";
import { DollarIcon, CheckIcon, CalendarIcon, LinkIcon, ClipboardIcon, XIcon } from "./Icons";

interface SettlementBoardProps {
  tripName: string;
  members: Member[];
  balances: MemberBalance[];
  settlements: Settlement[];
  repayments: Repayment[];
  baseSymbol: string;
  onRecordRepayment: (from: string, to: string, amount: number, note?: string) => void;
  onDeleteRepayment: (id: string) => void;
}

function getPaymentUrl(member: Member, amount: number, note: string): string | null {
  if (!member.paymentHandle) return null;
  const handle = member.paymentHandle;
  switch (member.paymentApp) {
    case "venmo":
      return `venmo://paycharge?txn=pay&recipients=${encodeURIComponent(handle)}&amount=${amount.toFixed(2)}&note=${encodeURIComponent(note)}`;
    case "paypal":
      return `https://paypal.me/${encodeURIComponent(handle)}/${amount.toFixed(2)}`;
    case "cashapp":
      return `https://cash.app/${encodeURIComponent(handle)}/${amount.toFixed(2)}`;
    default:
      return null;
  }
}

export default function SettlementBoard({
  tripName,
  members,
  balances,
  settlements,
  repayments,
  baseSymbol,
  onRecordRepayment,
  onDeleteRepayment,
}: SettlementBoardProps) {
  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const balanceMap = useMemo(() => new Map(balances.map((b) => [b.memberId, b.net])), [balances]);
  const { addToast } = useToast();

  const [partialKey, setPartialKey] = useState<string | null>(null);
  const [partialAmount, setPartialAmount] = useState("");
  const [partialNote, setPartialNote] = useState("");

  const { unpaidTotal, maxBalance, maxSettlement } = useMemo(() => {
    const uTotal = settlements.reduce((sum, s) => sum + s.amount, 0);
    const maxBal = Math.max(...balances.map((b) => Math.abs(b.net)), 1);
    const maxSet = Math.max(...settlements.map((s) => s.amount), 1);
    return { unpaidTotal: uTotal, maxBalance: maxBal, maxSettlement: maxSet };
  }, [settlements, balances]);

  const handleCopySummary = async () => {
    const lines: string[] = [];
    lines.push(`${tripName} — Settlement Summary`);
    lines.push("");
    if (settlements.length === 0) {
      lines.push("All settled up!");
    } else {
      lines.push("Transfers needed:");
      for (const s of settlements) {
        const from = memberMap.get(s.from)?.name ?? "?";
        const toMember = memberMap.get(s.to);
        const to = toMember?.name ?? "?";
        const handle = toMember?.paymentHandle ? ` (${toMember.paymentApp}: ${toMember.paymentHandle})` : "";
        lines.push(`• ${from} → ${to}: ${baseSymbol}${s.amount.toFixed(2)}${handle}`);
      }
    }
    if (repayments.length > 0) {
      lines.push("");
      lines.push("Recorded repayments:");
      for (const r of repayments) {
        const from = memberMap.get(r.from)?.name ?? "?";
        const to = memberMap.get(r.to)?.name ?? "?";
        lines.push(`✓ ${from} → ${to}: ${baseSymbol}${r.amount.toFixed(2)} (${r.date})`);
      }
    }
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      addToast("Settlement summary copied");
    } catch {
      addToast("Could not access clipboard", "error");
    }
  };

  const handleSubmitPartial = (from: string, to: string, maxAmt: number) => {
    const amt = parseFloat(partialAmount);
    if (isNaN(amt) || amt <= 0) {
      addToast("Enter a valid amount", "error");
      return;
    }
    if (amt > maxAmt + 0.01) {
      addToast(`Amount exceeds ${baseSymbol}${maxAmt.toFixed(2)}`, "error");
      return;
    }
    onRecordRepayment(from, to, Math.round(amt * 100) / 100, partialNote.trim() || undefined);
    addToast(`Recorded ${baseSymbol}${amt.toFixed(2)} repayment`);
    setPartialKey(null);
    setPartialAmount("");
    setPartialNote("");
  };

  const hasActivity = settlements.length > 0 || repayments.length > 0;

  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
          Settlements
        </h2>
        {hasActivity && (
          <button
            type="button"
            onClick={handleCopySummary}
            className="text-xs px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5 btn-press min-h-[34px]"
            style={{ background: "var(--md-sys-color-surface-container-high)", color: "var(--md-sys-color-on-surface)" }}
          >
            <ClipboardIcon className="w-3.5 h-3.5" />
            Copy Summary
          </button>
        )}
      </div>

      {!hasActivity ? (
        <div className="card-elevated text-center py-12 px-4 animate-fadeIn">
          <div className="flex justify-center mb-3" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            <DollarIcon className="w-10 h-10" />
          </div>
          <div className="text-lg font-medium mb-1" style={{ color: "var(--md-sys-color-on-surface)" }}>
            All settled up
          </div>
          <div className="text-sm" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            {members.length === 0 ? "Add members above to get started" : "Add expenses to see who owes whom"}
          </div>
        </div>
      ) : (
        <>
          {settlements.length > 0 && (
            <div className="card-elevated p-4 mb-4 animate-fadeIn">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider mb-0.5" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                    {settlements.length} payment{settlements.length !== 1 ? "s" : ""} to settle
                  </div>
                  <div className="text-2xl font-bold tabular-nums font-mono tracking-tight amount-large">
                    {baseSymbol}
                    {unpaidTotal.toFixed(2)}
                  </div>
                </div>
                <div className="text-right text-xs" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                  <div>{repayments.length > 0 ? `${repayments.length} recorded` : "minimum needed"}</div>
                </div>
              </div>
            </div>
          )}

          {members.length > 0 && (
            <div className="card-elevated p-4 mb-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                Net Balances
              </div>
              <div className="space-y-3">
                {members.map((m) => {
                  const net = balanceMap.get(m.id) ?? 0;
                  const pct = maxBalance > 0 ? (Math.abs(net) / maxBalance) * 100 : 0;
                  return (
                    <div key={m.id}>
                      <div className="hidden sm:flex items-center gap-3 text-sm">
                        <Avatar name={m.name} size="md" />
                        <span className="w-20 truncate font-medium" style={{ color: "var(--md-sys-color-on-surface)" }}>
                          {m.name}
                        </span>
                        <div className="flex-1 h-4 rounded overflow-hidden" style={{ background: "var(--md-sys-color-surface-container-highest)" }}>
                          {net > 0.005 && (
                            <div className="h-full rounded" style={{ width: `${pct}%`, background: "var(--md-sys-color-primary)" }} />
                          )}
                          {net < -0.005 && (
                            <div className="h-full rounded" style={{ width: `${pct}%`, background: "var(--md-sys-color-error)" }} />
                          )}
                        </div>
                        <span
                          className={`w-28 text-right tabular-nums font-mono font-bold text-sm ${
                            net > 0.005
                              ? "text-emerald-600 dark:text-emerald-400"
                              : net < -0.005
                                ? "text-red-500 dark:text-red-400"
                                : ""
                          }`}
                          style={Math.abs(net) <= 0.005 ? { color: "var(--md-sys-color-on-surface-variant)" } : undefined}
                        >
                          {net > 0.005 ? "+" : net < -0.005 ? "-" : ""}
                          {baseSymbol}
                          {Math.abs(net).toFixed(2)}
                        </span>
                      </div>
                      <div className="sm:hidden">
                        <div className="flex items-center gap-2.5 mb-1.5">
                          <Avatar name={m.name} size="sm" />
                          <span className="text-sm font-medium truncate" style={{ color: "var(--md-sys-color-on-surface)" }}>
                            {m.name}
                          </span>
                          <span
                            className={`ml-auto text-sm tabular-nums font-mono font-bold ${
                              net > 0.005
                                ? "text-emerald-600 dark:text-emerald-400"
                                : net < -0.005
                                  ? "text-red-500 dark:text-red-400"
                                  : ""
                            }`}
                            style={Math.abs(net) <= 0.005 ? { color: "var(--md-sys-color-on-surface-variant)" } : undefined}
                          >
                            {net > 0.005 ? "+" : net < -0.005 ? "-" : ""}
                            {baseSymbol}
                            {Math.abs(net).toFixed(2)}
                          </span>
                        </div>
                        <div className="h-2.5 rounded overflow-hidden ml-8" style={{ background: "var(--md-sys-color-surface-container-highest)" }}>
                          {net > 0.005 && (
                            <div className="h-full rounded" style={{ width: `${pct}%`, background: "var(--md-sys-color-primary)" }} />
                          )}
                          {net < -0.005 && (
                            <div className="h-full rounded" style={{ width: `${pct}%`, background: "var(--md-sys-color-error)" }} />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="card-elevated overflow-hidden">
            {settlements.length > 0 && (
              <div>
                {settlements.map((s, idx) => {
                  const from = memberMap.get(s.from);
                  const to = memberMap.get(s.to);
                  const pct = (s.amount / maxSettlement) * 100;
                  const rowKey = `${s.from}|${s.to}`;
                  const isPartialOpen = partialKey === rowKey;
                  return (
                    <div
                      key={rowKey}
                      className="px-4 py-3 transition-row row-enter"
                      style={{
                        animationDelay: `${Math.min(idx, 10) * 30}ms`,
                        borderBottom: idx < settlements.length - 1 ? "1px solid var(--md-sys-color-outline-variant)" : undefined,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {from && <Avatar name={from.name} size="sm" />}
                          <span className="text-red-600 dark:text-red-400 font-semibold text-sm truncate">{from?.name ?? "?"}</span>
                          <span className="text-base shrink-0" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                            →
                          </span>
                          {to && <Avatar name={to.name} size="sm" />}
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold text-sm truncate">{to?.name ?? "?"}</span>
                        </div>
                        <span className="font-mono tabular-nums font-bold text-lg shrink-0" style={{ color: "var(--md-sys-color-on-surface)" }}>
                          {baseSymbol}
                          {s.amount.toFixed(2)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex-1 min-w-[60px] h-2 rounded-full overflow-hidden" style={{ background: "var(--md-sys-color-surface-container-highest)" }}>
                          <div className="h-full rounded-full balance-bar opacity-50" style={{ width: `${pct}%`, background: "var(--md-sys-color-outline)" }} />
                        </div>
                        {to && getPaymentUrl(to, s.amount, `Payment from ${from?.name}`) && (
                          <a
                            href={getPaymentUrl(to, s.amount, `Payment from ${from?.name}`)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs px-3 py-1.5 rounded-lg font-semibold btn-press min-h-[38px] shrink-0 flex items-center gap-1"
                            style={{ background: "var(--md-sys-color-primary-container)", color: "var(--md-sys-color-on-primary-container)" }}
                            aria-label={`Pay ${to?.name} via ${to.paymentApp}`}
                          >
                            <LinkIcon className="w-3.5 h-3.5" />
                            Pay
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (isPartialOpen) {
                              setPartialKey(null);
                            } else {
                              setPartialKey(rowKey);
                              setPartialAmount(String(s.amount.toFixed(2)));
                              setPartialNote("");
                            }
                          }}
                          className="text-xs px-3 py-1.5 rounded-lg font-medium btn-press min-h-[38px] shrink-0"
                          style={{ background: "var(--md-sys-color-surface-container-high)", color: "var(--md-sys-color-on-surface-variant)" }}
                        >
                          Partial
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onRecordRepayment(s.from, s.to, s.amount);
                            addToast(`Recorded ${baseSymbol}${s.amount.toFixed(2)} payment`);
                          }}
                          className="text-xs px-3 py-1.5 rounded-lg font-semibold btn-press min-h-[38px] shrink-0 gradient-accent"
                          aria-label={`Mark settlement from ${from?.name} to ${to?.name} as paid`}
                        >
                          Mark Paid
                        </button>
                      </div>

                      {isPartialOpen && (
                        <div
                          className="mt-3 p-3 rounded-lg space-y-2 animate-fadeIn"
                          style={{ background: "var(--md-sys-color-surface-container)" }}
                        >
                          <div className="flex gap-2">
                            <input
                              type="number"
                              inputMode="decimal"
                              min="0.01"
                              step="0.01"
                              max={s.amount}
                              className="w-28 rounded-lg px-2.5 py-2 text-sm font-mono min-h-[40px]"
                              value={partialAmount}
                              onChange={(e) => setPartialAmount(e.target.value)}
                              placeholder="Amount"
                              aria-label="Partial repayment amount"
                            />
                            <input
                              type="text"
                              className="flex-1 rounded-lg px-2.5 py-2 text-sm min-h-[40px]"
                              value={partialNote}
                              onChange={(e) => setPartialNote(e.target.value)}
                              placeholder="Note (optional)"
                              aria-label="Repayment note"
                            />
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setPartialKey(null)}
                              className="flex-1 text-xs py-2 rounded-lg min-h-[38px]"
                              style={{ background: "var(--md-sys-color-surface-container-high)", color: "var(--md-sys-color-on-surface-variant)" }}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSubmitPartial(s.from, s.to, s.amount)}
                              className="flex-1 text-xs py-2 rounded-lg gradient-accent font-semibold min-h-[38px]"
                            >
                              Record Payment
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {repayments.length > 0 && (
              <div style={{ borderTop: settlements.length > 0 ? "1px solid var(--md-sys-color-outline-variant)" : undefined }}>
                <div
                  className="px-4 py-2 text-[11px] font-semibold uppercase tracking-wider"
                  style={{ background: "var(--md-sys-color-surface-container)", color: "var(--md-sys-color-on-surface-variant)" }}
                >
                  Recorded Repayments ({repayments.length})
                </div>
                <div>
                  {repayments.map((rep, idx) => {
                    const from = memberMap.get(rep.from);
                    const to = memberMap.get(rep.to);
                    return (
                      <div
                        key={rep.id}
                        className="px-4 py-2.5 flex items-center justify-between gap-2"
                        style={{
                          borderBottom: idx < repayments.length - 1 ? "1px solid var(--md-sys-color-outline-variant)" : undefined,
                        }}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <CheckIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span className="text-sm font-medium truncate" style={{ color: "var(--md-sys-color-on-surface)" }}>
                              {from?.name ?? "?"} → {to?.name ?? "?"}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] mt-0.5 ml-6" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                            <span className="flex items-center gap-1">
                              <CalendarIcon className="w-3 h-3" />
                              {rep.date}
                            </span>
                            {rep.note && <span className="truncate">· {rep.note}</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono tabular-nums font-semibold text-sm" style={{ color: "var(--md-sys-color-on-surface)" }}>
                            {baseSymbol}
                            {rep.amount.toFixed(2)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteRepayment(rep.id);
                              addToast("Repayment removed", "info");
                            }}
                            className="w-9 h-9 rounded-lg flex items-center justify-center hover:text-red-500 transition-colors"
                            style={{ background: "var(--md-sys-color-surface-container-high)", color: "var(--md-sys-color-on-surface-variant)" }}
                            aria-label={`Remove repayment from ${from?.name} to ${to?.name}`}
                            title="Remove repayment"
                          >
                            <XIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
