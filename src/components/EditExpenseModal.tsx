import { useState, useEffect, useMemo } from "react";
import type { Expense, Member, CurrencyCode, SplitType, ExpenseShare } from "../types";
import { CURRENCY_MAP, getCategoryLabel } from "../types";
import { useToast } from "../hooks/useToast";
import { XIcon, CheckIcon } from "./Icons";

interface EditExpenseModalProps {
  expense: Expense;
  members: Member[];
  baseCurrency: CurrencyCode;
  baseSymbol: string;
  exchangeRates: Record<CurrencyCode, number>;
  allCategories: string[];
  onSave: (updated: Expense) => void;
  onClose: () => void;
}

export default function EditExpenseModal({
  expense,
  members,
  baseCurrency,
  baseSymbol,
  exchangeRates,
  allCategories,
  onSave,
  onClose,
}: EditExpenseModalProps) {
  const { addToast } = useToast();
  const [title, setTitle] = useState(expense.title);
  const [amount, setAmount] = useState(String(expense.totalAmount));
  const [currency, setCurrency] = useState<CurrencyCode>(expense.currency);
  const [rate, setRate] = useState(String(expense.exchangeRate));
  const [payerId, setPayerId] = useState(expense.payerId);
  const [date, setDate] = useState(expense.date);
  const [categories, setCategories] = useState<string[]>(expense.categories || []);
  const [notes, setNotes] = useState(expense.notes || "");
  const [splitType, setSplitType] = useState<SplitType>(expense.shares[0]?.splitType || "equal");
  const [excludedMemberIds, setExcludedMemberIds] = useState<Set<string>>(() => {
    const shareIds = new Set(expense.shares.map((s) => s.memberId));
    if (shareIds.size === 0) return new Set();
    return new Set(members.filter((m) => !shareIds.has(m.id)).map((m) => m.id));
  });
  const [exactAmounts, setExactAmounts] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const s of expense.shares) map[s.memberId] = String(s.amount);
    return map;
  });
  const [percentages, setPercentages] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const s of expense.shares) map[s.memberId] = String(s.splitValue ?? 0);
    return map;
  });
  const [shareCount, setShareCount] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const s of expense.shares) map[s.memberId] = String(s.splitValue ?? 1);
    return map;
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const includedMembers = useMemo(
    () => members.filter((m) => !excludedMemberIds.has(m.id)),
    [members, excludedMemberIds],
  );

  const expenseSymbol = CURRENCY_MAP[currency]?.symbol ?? currency;

  const toggleCategory = (cat: string) => {
    setCategories((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));
  };

  const toggleIncludedMember = (memberId: string) => {
    setExcludedMemberIds((prev) => {
      const next = new Set(prev);
      if (next.has(memberId)) next.delete(memberId);
      else next.add(memberId);
      return next;
    });
  };

  const numAmount = parseFloat(amount) || 0;

  const handleSave = () => {
    if (!title.trim()) {
      addToast("Title is required", "error");
      return;
    }
    if (isNaN(numAmount) || numAmount <= 0) {
      addToast("Invalid amount", "error");
      return;
    }
    const numRate = currency === baseCurrency ? 1 : parseFloat(rate);
    if (isNaN(numRate) || numRate <= 0) {
      addToast("Invalid exchange rate", "error");
      return;
    }
    if (!date) {
      addToast("Date is required", "error");
      return;
    }

    let shares: ExpenseShare[];
    if (splitType === "equal") {
      if (includedMembers.length === 0) {
        addToast("Select at least one person to split with", "error");
        return;
      }
      const per = numAmount / includedMembers.length;
      shares = includedMembers.map((m) => ({
        memberId: m.id,
        amount: Math.round(per * 100) / 100,
        splitType: "equal",
      }));
      const roundingErr = Math.round((numAmount - shares.reduce((s, sh) => s + sh.amount, 0)) * 100) / 100;
      if (Math.abs(roundingErr) >= 0.01) {
        shares[shares.length - 1].amount = Math.round((shares[shares.length - 1].amount + roundingErr) * 100) / 100;
      }
    } else if (splitType === "exact") {
      const sum = members.reduce((s, m) => s + parseFloat(exactAmounts[m.id] || "0"), 0);
      if (Math.abs(sum - numAmount) > 0.01) {
        addToast(`Amounts total ${sum.toFixed(2)}, must equal ${numAmount.toFixed(2)}`, "error");
        return;
      }
      shares = members
        .filter((m) => (parseFloat(exactAmounts[m.id] || "0") || 0) > 0)
        .map((m) => ({
          memberId: m.id,
          amount: parseFloat(exactAmounts[m.id] || "0"),
          splitType: "exact",
          splitValue: parseFloat(exactAmounts[m.id] || "0"),
        }));
    } else if (splitType === "percentage") {
      const sum = members.reduce((s, m) => s + parseFloat(percentages[m.id] || "0"), 0);
      if (Math.abs(sum - 100) > 0.5) {
        addToast(`Percentages total ${sum.toFixed(1)}%, must equal 100%`, "error");
        return;
      }
      shares = members
        .filter((m) => (parseFloat(percentages[m.id] || "0") || 0) > 0)
        .map((m) => {
          const pct = parseFloat(percentages[m.id] || "0");
          return {
            memberId: m.id,
            amount: Math.round(((pct / 100) * numAmount) * 100) / 100,
            splitValue: pct,
            splitType: "percentage",
          };
        });
    } else {
      const totalShares = members.reduce((s, m) => s + parseFloat(shareCount[m.id] || "0"), 0);
      if (totalShares <= 0) {
        addToast("Add shares for at least one member", "error");
        return;
      }
      shares = members
        .filter((m) => (parseFloat(shareCount[m.id] || "0") || 0) > 0)
        .map((m) => {
          const sc = parseFloat(shareCount[m.id] || "0");
          return {
            memberId: m.id,
            amount: Math.round(((sc / totalShares) * numAmount) * 100) / 100,
            splitValue: sc,
            splitType: "shares",
          };
        });
    }

    onSave({
      ...expense,
      title: title.trim(),
      totalAmount: numAmount,
      currency,
      exchangeRate: numRate,
      payerId,
      date,
      shares,
      categories: categories.length > 0 ? categories : undefined,
      notes: notes.trim() || undefined,
    });
    addToast("Expense updated", "success");
    onClose();
  };

  const inactiveBtn = {
    background: "var(--md-sys-color-surface-container-high)",
    color: "var(--md-sys-color-on-surface-variant)",
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Edit expense">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl p-5 max-h-[90vh] overflow-y-auto animate-scaleIn card-elevated">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold" style={{ color: "var(--md-sys-color-on-surface)" }}>
            Edit Expense
          </h3>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-lg flex items-center justify-center transition-colors min-w-[44px] min-h-[44px]"
            style={{ background: "var(--md-sys-color-surface-container)", color: "var(--md-sys-color-on-surface-variant)" }}
            aria-label="Close"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Title *
            </label>
            <input className="w-full rounded-lg px-3 py-2.5 text-sm min-h-[44px]" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Amount *
            </label>
            <div className="grid grid-cols-[1fr_100px] gap-2">
              <input
                className="w-full rounded-lg px-3 py-2.5 text-base font-bold font-mono tabular-nums min-h-[44px]"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                inputMode="decimal"
              />
              <select
                className="w-full rounded-lg px-3 py-2.5 text-sm min-h-[44px] font-semibold"
                value={currency}
                onChange={(e) => {
                  const v = e.target.value as CurrencyCode;
                  setCurrency(v);
                  setRate(v === baseCurrency ? "1" : String(exchangeRates[v] ?? 1));
                }}
              >
                {Object.keys(CURRENCY_MAP).map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-[1fr_130px] gap-2">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                Date *
              </label>
              <input className="w-full rounded-lg px-3 py-2.5 text-sm min-h-[44px]" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                Rate to {baseSymbol}
              </label>
              <input
                className="w-full rounded-lg px-3 py-2.5 text-sm tabular-nums min-h-[44px] font-mono"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                inputMode="decimal"
                disabled={currency === baseCurrency}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Paid by *
            </label>
            <div className="flex flex-wrap gap-1.5">
              {members.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPayerId(m.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium transition-all min-h-[38px] ${payerId === m.id ? "gradient-accent font-semibold" : ""}`}
                  style={payerId !== m.id ? inactiveBtn : undefined}
                >
                  {m.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Categories
            </label>
            <div className="flex flex-wrap gap-1.5">
              {allCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`text-xs px-3 py-1.5 rounded-lg transition-all min-h-[36px] ${categories.includes(cat) ? "gradient-accent font-semibold" : ""}`}
                  style={!categories.includes(cat) ? inactiveBtn : undefined}
                >
                  {getCategoryLabel(cat)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Split type
            </label>
            <div className="grid grid-cols-4 gap-1.5 rounded-lg p-1" style={{ background: "var(--md-sys-color-surface-container)" }}>
              {(["equal", "exact", "percentage", "shares"] as SplitType[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSplitType(st)}
                  className={`py-2 rounded-md text-xs font-medium capitalize transition-all min-h-[36px] ${splitType === st ? "gradient-accent font-semibold" : ""}`}
                  style={splitType !== st ? { background: "transparent", color: "var(--md-sys-color-on-surface-variant)" } : undefined}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Split {splitType === "exact" ? "amounts" : splitType === "percentage" ? "percentages" : splitType === "shares" ? "shares" : "equally"} *
            </label>
            <div className="rounded-xl p-3" style={{ background: "var(--md-sys-color-surface-container)" }}>
              {members.map((m) => {
                const isIncluded = !excludedMemberIds.has(m.id);
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between py-2 border-b last:border-b-0"
                    style={{ borderColor: "var(--md-sys-color-outline-variant)" }}
                  >
                    {splitType === "equal" ? (
                      <button
                        type="button"
                        onClick={() => toggleIncludedMember(m.id)}
                        className="flex items-center gap-2 text-sm font-medium min-h-[36px] text-left flex-1"
                        style={{ color: isIncluded ? "var(--md-sys-color-on-surface)" : "var(--md-sys-color-on-surface-variant)" }}
                      >
                        <span
                          className={`w-5 h-5 rounded flex items-center justify-center shrink-0 ${isIncluded ? "gradient-accent" : ""}`}
                          style={!isIncluded ? { background: "var(--md-sys-color-surface-container-highest)" } : undefined}
                        >
                          {isIncluded && <CheckIcon className="w-3.5 h-3.5" />}
                        </span>
                        <span className={!isIncluded ? "line-through opacity-60" : ""}>{m.name}</span>
                      </button>
                    ) : (
                      <span className="text-sm font-medium" style={{ color: "var(--md-sys-color-on-surface)" }}>
                        {m.name}
                      </span>
                    )}

                    {splitType === "equal" ? (
                      <span className="text-sm font-mono tabular-nums font-bold" style={{ color: isIncluded ? "var(--md-sys-color-on-surface)" : "var(--md-sys-color-on-surface-variant)" }}>
                        {isIncluded && includedMembers.length > 0 ? `${expenseSymbol}${(numAmount / includedMembers.length).toFixed(2)}` : `${expenseSymbol}0.00`}
                      </span>
                    ) : splitType === "exact" ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-mono" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                          {expenseSymbol}
                        </span>
                        <input
                          className="w-24 rounded-lg px-3 py-2 text-sm text-right tabular-nums min-h-[36px] font-mono"
                          value={exactAmounts[m.id] || ""}
                          onChange={(e) => setExactAmounts((prev) => ({ ...prev, [m.id]: e.target.value }))}
                          placeholder="0.00"
                          inputMode="decimal"
                        />
                      </div>
                    ) : splitType === "percentage" ? (
                      <div className="flex items-center gap-2">
                        <input
                          className="w-20 rounded-lg px-3 py-2 text-sm text-right tabular-nums min-h-[36px] font-mono"
                          value={percentages[m.id] || ""}
                          onChange={(e) => setPercentages((prev) => ({ ...prev, [m.id]: e.target.value }))}
                          placeholder="0"
                          inputMode="decimal"
                        />
                        <span className="text-xs" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                          %
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          className="w-20 rounded-lg px-3 py-2 text-sm text-right tabular-nums min-h-[36px] font-mono"
                          value={shareCount[m.id] || ""}
                          onChange={(e) => setShareCount((prev) => ({ ...prev, [m.id]: e.target.value }))}
                          placeholder="1"
                          inputMode="numeric"
                        />
                        <span className="text-xs" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                          shares
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Notes
            </label>
            <textarea
              className="w-full rounded-lg px-3 py-2 text-sm resize-none"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes..."
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-lg text-sm font-medium min-h-[44px]" style={inactiveBtn}>
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 py-2.5 rounded-lg text-sm font-semibold gradient-accent btn-press min-h-[44px] flex items-center justify-center gap-2"
            >
              <CheckIcon className="w-4 h-4" />
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
