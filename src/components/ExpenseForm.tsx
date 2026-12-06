import { useState, useMemo } from "react";
import type { Member, CurrencyCode, OmitExpenseId, SplitType, ExpenseItem, Expense, ExpenseTemplate } from "../types";
import { CURRENCY_MAP, getCategoryLabel, todayString, generateId } from "../types";
import { useToast } from "../hooks/useToast";
import { CheckIcon, RepeatIcon, ClockIcon, UsersIcon } from "./Icons";
import Avatar from "./Avatar";

interface ExpenseFormProps {
  members: Member[];
  baseCurrency: CurrencyCode;
  baseSymbol: string;
  exchangeRates: Record<CurrencyCode, number>;
  allCategories: string[];
  onAdd: (expense: OmitExpenseId) => void;
  recentExpenses?: Expense[];
  onClose?: () => void;
  onGoToMembers?: () => void;
  defaultPayerId?: string;
  initialTemplate?: ExpenseTemplate | null;
}

function computeNextDate(dateStr: string, frequency: "weekly" | "monthly" | "yearly"): string {
  const d = new Date(dateStr + "T00:00:00");
  if (frequency === "weekly") d.setDate(d.getDate() + 7);
  else if (frequency === "monthly") d.setMonth(d.getMonth() + 1);
  else d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().split("T")[0];
}

export default function ExpenseForm({
  members,
  baseCurrency,
  baseSymbol,
  exchangeRates,
  allCategories,
  onAdd,
  recentExpenses = [],
  onClose,
  onGoToMembers,
  defaultPayerId = "",
  initialTemplate = null,
}: ExpenseFormProps) {
  const { addToast } = useToast();
  const [title, setTitle] = useState(() => initialTemplate?.title ?? "");
  const [amount, setAmount] = useState(() => (initialTemplate && initialTemplate.totalAmount > 0 ? String(initialTemplate.totalAmount) : ""));
  const [currency, setCurrency] = useState<CurrencyCode>(() => initialTemplate?.currency ?? baseCurrency);
  const [rate, setRate] = useState(() => {
    const c = initialTemplate?.currency ?? baseCurrency;
    return c === baseCurrency ? "1" : String(exchangeRates[c] ?? 1);
  });
  const [payerId, setPayerId] = useState(defaultPayerId);
  const [date, setDate] = useState(todayString());
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() => initialTemplate?.categories ?? []);
  const [notes, setNotes] = useState(() => initialTemplate?.notes ?? "");
  const [splitType, setSplitType] = useState<SplitType>(() => initialTemplate?.splitType ?? "equal");
  const [excludedMemberIds, setExcludedMemberIds] = useState<Set<string>>(() => new Set());
  const [customShares, setCustomShares] = useState<Record<string, string>>({});
  const [payers, setPayers] = useState<Record<string, string>>({});
  const [useMultiPayer, setUseMultiPayer] = useState(false);
  const [items, setItems] = useState<ExpenseItem[]>([]);
  const [useItems, setUseItems] = useState(false);
  const [recurringEnabled, setRecurringEnabled] = useState(false);
  const [recurringFreq, setRecurringFreq] = useState<"weekly" | "monthly" | "yearly">("monthly");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const includedMembers = useMemo(
    () => members.filter((m) => !excludedMemberIds.has(m.id)),
    [members, excludedMemberIds],
  );

  const expenseSymbol = CURRENCY_MAP[currency]?.symbol ?? currency;

  const recentUnique = useMemo(() => {
    const seen = new Set<string>();
    return recentExpenses
      .filter((e) => {
        if (seen.has(e.title)) return false;
        seen.add(e.title);
        return true;
      })
      .slice(0, 5);
  }, [recentExpenses]);

  const handleQuickAdd = (expense: Expense) => {
    setTitle(expense.title);
    setAmount(String(expense.totalAmount));
    setCurrency(expense.currency);
    setRate(expense.currency === baseCurrency ? "1" : String(exchangeRates[expense.currency] ?? expense.exchangeRate));
    setPayerId(expense.payerId);
    setDate(todayString());
    setSelectedCategories(expense.categories || []);
    const st = expense.shares[0]?.splitType || "equal";
    setSplitType(st);
    if (st === "equal") {
      const shareSet = new Set(expense.shares.map((s) => s.memberId));
      setExcludedMemberIds(new Set(members.filter((m) => !shareSet.has(m.id)).map((m) => m.id)));
    }
    setNotes(expense.notes || "");
    addToast(`Loaded "${expense.title}"`);
  };

  const handleCurrencyChange = (c: CurrencyCode) => {
    setCurrency(c);
    setRate(c === baseCurrency ? "1" : String(exchangeRates[c] ?? 1));
  };

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));
  };

  const toggleIncludedMember = (memberId: string) => {
    setExcludedMemberIds((prev) => {
      const next = new Set(prev);
      if (next.has(memberId)) next.delete(memberId);
      else next.add(memberId);
      return next;
    });
  };

  const amountNum = parseFloat(amount) || 0;
  const rateNum = parseFloat(rate) || 1;

  const currentSharesSum = useMemo(
    () => Object.values(customShares).reduce((sum, val) => sum + (parseFloat(val) || 0), 0),
    [customShares],
  );
  const diff = amountNum - currentSharesSum;

  const currentPayersSum = useMemo(
    () => Object.values(payers).reduce((sum, val) => sum + (parseFloat(val) || 0), 0),
    [payers],
  );
  const payerDiff = amountNum - currentPayersSum;

  const itemsTotal = useMemo(
    () => items.reduce((sum, item) => sum + (item.amount || 0), 0),
    [items],
  );

  const handleAddItem = () => {
    setItems((prev) => [...prev, { id: generateId(), title: "", amount: 0, assignedTo: members.map((m) => m.id) }]);
  };

  const handleUpdateItem = (id: string, field: keyof ExpenseItem, value: ExpenseItem[keyof ExpenseItem]) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const toggleItemMember = (itemId: string, memberId: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const assigned = item.assignedTo.includes(memberId)
          ? item.assignedTo.filter((id) => id !== memberId)
          : [...item.assignedTo, memberId];
        return { ...item, assignedTo: assigned };
      }),
    );
  };

  const computeSharesFromItems = (): { memberId: string; amount: number }[] => {
    if (!useItems || items.length === 0) return [];
    const shareMap: Record<string, number> = {};
    for (const m of members) shareMap[m.id] = 0;
    for (const item of items) {
      if (item.assignedTo.length === 0 || item.amount <= 0) continue;
      const perPerson = item.amount / item.assignedTo.length;
      for (const memberId of item.assignedTo) shareMap[memberId] = (shareMap[memberId] || 0) + perPerson;
    }
    return Object.entries(shareMap)
      .filter(([, v]) => v > 0.005)
      .map(([memberId, amt]) => ({ memberId, amount: Math.round(amt * 100) / 100 }));
  };

  const resetForm = (keepPayer = false) => {
    setTitle("");
    setAmount("");
    setCurrency(baseCurrency);
    setRate("1");
    if (!keepPayer) setPayerId(defaultPayerId);
    setDate(todayString());
    setSelectedCategories([]);
    setNotes("");
    setSplitType("equal");
    setExcludedMemberIds(new Set());
    setCustomShares({});
    setPayers({});
    setUseMultiPayer(false);
    setItems([]);
    setUseItems(false);
    setRecurringEnabled(false);
    setRecurringFreq("monthly");
    setShowAdvanced(false);
  };

  const handleSubmit = (keepOpen = false) => {
    const finalTitle = title.trim();
    if (!finalTitle) {
      addToast("Title cannot be empty", "error");
      return;
    }

    const effectiveAmount = useItems && items.length > 0 && amountNum <= 0 ? itemsTotal : amountNum;
    if (effectiveAmount <= 0) {
      addToast("Amount must be greater than 0", "error");
      return;
    }
    if (members.length === 0) {
      addToast("Add at least one member", "error");
      return;
    }

    let finalPayerId = payerId;
    let payersData: { memberId: string; amount: number }[] | undefined = undefined;

    if (useMultiPayer) {
      const payerEntries = Object.entries(payers).filter(([, v]) => (parseFloat(v) || 0) > 0);
      if (payerEntries.length === 0) {
        addToast("Enter amounts for who paid", "error");
        return;
      }
      if (Math.abs(effectiveAmount - currentPayersSum) > 0.01) {
        addToast("Payer amounts must sum to total", "error");
        return;
      }
      finalPayerId = payerEntries[0][0];
      payersData = payerEntries.map(([memberId, amt]) => ({ memberId, amount: parseFloat(amt) }));
    } else if (!payerId) {
      addToast("Please select who paid", "error");
      return;
    }

    let shares: { memberId: string; amount: number; splitType?: SplitType; splitValue?: number }[];

    if (useItems && items.length > 0) {
      shares = computeSharesFromItems();
      if (shares.length === 0) {
        addToast("Assign items to members", "error");
        return;
      }
      if (Math.abs(effectiveAmount - itemsTotal) > 0.01) {
        addToast(`Item total (${expenseSymbol}${itemsTotal.toFixed(2)}) must equal ${expenseSymbol}${effectiveAmount.toFixed(2)}`, "error");
        return;
      }
    } else if (splitType === "equal") {
      if (includedMembers.length === 0) {
        addToast("Select at least one person to split with", "error");
        return;
      }
      const perPerson = effectiveAmount / includedMembers.length;
      shares = includedMembers.map((m) => ({
        memberId: m.id,
        amount: Math.round(perPerson * 100) / 100,
        splitType: "equal" as SplitType,
      }));
      const roundingErr = Math.round((effectiveAmount - shares.reduce((s, sh) => s + sh.amount, 0)) * 100) / 100;
      if (Math.abs(roundingErr) >= 0.01) {
        shares[shares.length - 1].amount = Math.round((shares[shares.length - 1].amount + roundingErr) * 100) / 100;
      }
    } else if (splitType === "exact") {
      if (Math.abs(diff) > 0.01) {
        addToast("Shares must sum to total", "error");
        return;
      }
      shares = members
        .filter((m) => (parseFloat(customShares[m.id] ?? "") || 0) > 0)
        .map((m) => ({
          memberId: m.id,
          amount: parseFloat(customShares[m.id]!),
          splitType: "exact" as SplitType,
          splitValue: parseFloat(customShares[m.id]!),
        }));
    } else if (splitType === "percentage") {
      if (Math.abs(currentSharesSum - 100) > 0.5) {
        addToast("Percentages must total 100%", "error");
        return;
      }
      shares = members
        .filter((m) => (parseFloat(customShares[m.id] ?? "") || 0) > 0)
        .map((m) => {
          const pct = parseFloat(customShares[m.id]!) || 0;
          return {
            memberId: m.id,
            amount: Math.round((effectiveAmount * pct) / 100 * 100) / 100,
            splitType: "percentage" as SplitType,
            splitValue: pct,
          };
        });
      const roundingErr = Math.round((effectiveAmount - shares.reduce((s, sh) => s + sh.amount, 0)) * 100) / 100;
      if (shares.length > 0 && Math.abs(roundingErr) >= 0.01) {
        shares[shares.length - 1].amount = Math.round((shares[shares.length - 1].amount + roundingErr) * 100) / 100;
      }
    } else {
      if (currentSharesSum <= 0) {
        addToast("Add shares for at least one member", "error");
        return;
      }
      shares = members
        .filter((m) => (parseFloat(customShares[m.id] ?? "") || 0) > 0)
        .map((m) => {
          const sh = parseFloat(customShares[m.id]!) || 0;
          return {
            memberId: m.id,
            amount: Math.round((effectiveAmount * sh) / currentSharesSum * 100) / 100,
            splitType: "shares" as SplitType,
            splitValue: sh,
          };
        });
      const roundingErr = Math.round((effectiveAmount - shares.reduce((s, sh) => s + sh.amount, 0)) * 100) / 100;
      if (shares.length > 0 && Math.abs(roundingErr) >= 0.01) {
        shares[shares.length - 1].amount = Math.round((shares[shares.length - 1].amount + roundingErr) * 100) / 100;
      }
    }

    onAdd({
      title: finalTitle,
      totalAmount: effectiveAmount,
      currency,
      exchangeRate: currency === baseCurrency ? 1 : rateNum,
      payerId: finalPayerId,
      shares,
      createdAt: Date.now(),
      date,
      categories: selectedCategories.length > 0 ? selectedCategories : undefined,
      notes: notes.trim() || undefined,
      items: useItems && items.length > 0 ? items : undefined,
      payers: payersData,
      recurring: recurringEnabled
        ? { enabled: true, frequency: recurringFreq, nextDate: computeNextDate(date, recurringFreq) }
        : undefined,
    });

    addToast(`Added "${finalTitle}"`);
    resetForm(keepOpen);
    if (!keepOpen && onClose) {
      onClose();
    }
  };

  const inactiveBtn = {
    background: "var(--md-sys-color-surface-container-high)",
    color: "var(--md-sys-color-on-surface-variant)",
  };

  if (members.length === 0) {
    return (
      <div className="py-6 text-center space-y-3">
        <div className="flex justify-center">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center"
            style={{ background: "var(--md-sys-color-surface-container-high)" }}
          >
            <UsersIcon className="w-6 h-6" style={{ color: "var(--md-sys-color-primary)" }} />
          </div>
        </div>
        <div>
          <div className="text-base font-semibold" style={{ color: "var(--md-sys-color-on-surface)" }}>
            Add members first
          </div>
          <p className="text-sm mt-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            You need at least one person in the trip to record who paid and split costs.
          </p>
        </div>
        {onGoToMembers && (
          <button
            onClick={onGoToMembers}
            className="gradient-accent px-5 py-2.5 rounded-lg text-sm font-semibold btn-press min-h-[44px]"
          >
            Add Members
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {recentUnique.length > 0 && (
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <ClockIcon className="w-3.5 h-3.5" style={{ color: "var(--md-sys-color-on-surface-variant)" }} />
            <span className="text-xs font-medium" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Quick fill from recent
            </span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
            {recentUnique.map((exp) => (
              <button
                key={exp.id}
                type="button"
                onClick={() => handleQuickAdd(exp)}
                className="text-xs px-3 py-2 rounded-lg whitespace-nowrap transition-all min-h-[36px] shrink-0 font-medium"
                style={{
                  background: "var(--md-sys-color-surface-container-high)",
                  color: "var(--md-sys-color-on-surface)",
                }}
              >
                {exp.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Amount-First Hero Entry */}
      <div
        className="rounded-2xl p-4 text-center"
        style={{
          background: "var(--md-sys-color-surface-container-low)",
          border: "1px solid var(--md-sys-color-outline-variant)",
        }}
      >
        <div className="flex items-center justify-center gap-2 mb-2">
          <select
            aria-label="Expense currency"
            className="rounded-full px-3 py-1 text-xs font-mono font-semibold min-h-[32px]"
            style={{
              background: "var(--md-sys-color-surface-container)",
              border: "1px solid var(--md-sys-color-outline-variant)",
            }}
            value={currency}
            onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
          >
            {(Object.keys(CURRENCY_MAP) as CurrencyCode[]).map((c) => (
              <option key={c} value={c}>
                {c} ({CURRENCY_MAP[c].symbol})
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-baseline justify-center gap-1">
          <span className="text-2xl font-mono font-medium" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            {expenseSymbol}
          </span>
          <input
            id="expense-amount"
            className="w-44 text-center text-4xl font-bold font-mono tabular-nums bg-transparent border-0 outline-none focus:ring-0 p-1"
            style={{ background: "transparent", border: "none", boxShadow: "none" }}
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
        </div>
        {currency !== baseCurrency && (
          <div className="mt-2 pt-2 flex items-center justify-center gap-2 text-xs" style={{ borderTop: "1px dashed var(--md-sys-color-outline-variant)", color: "var(--md-sys-color-on-surface-variant)" }}>
            <span>1 {currency} =</span>
            <input
              aria-label="Exchange rate"
              className="w-20 rounded-md px-2 py-1 text-xs font-mono text-center"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.0001"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
            />
            <span className="font-mono font-semibold" style={{ color: "var(--md-sys-color-on-surface)" }}>
              ≈ {baseSymbol}{(amountNum * rateNum).toFixed(2)}
            </span>
          </div>
        )}
      </div>

      {/* Title & Date */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-2.5">
        <div>
          <label htmlFor="expense-title" className="block text-[11px] font-mono uppercase tracking-wider mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            What was it for?
          </label>
          <input
            id="expense-title"
            className="w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Hotel, Dinner"
          />
        </div>
        <div>
          <label htmlFor="expense-date" className="block text-[11px] font-mono uppercase tracking-wider mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            Date
          </label>
          <input
            id="expense-date"
            className="w-full rounded-xl px-3 py-2.5 text-sm min-h-[44px]"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      {/* 1-Tap Avatar Chips for Paid By */}
      {!useMultiPayer && (
        <div>
          <label htmlFor="expense-payer" className="block text-[11px] font-mono uppercase tracking-wider mb-1.5" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            Paid by
          </label>
          <select
            id="expense-payer"
            className="sr-only"
            value={payerId}
            onChange={(e) => setPayerId(e.target.value)}
          >
            <option value="">Who paid?</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-1.5">
            {members.map((m) => {
              const selected = payerId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPayerId(m.id)}
                  aria-pressed={selected}
                  className={`flex items-center gap-1.5 pl-1.5 pr-3 py-1.5 rounded-full text-xs transition-all min-h-[38px] ${selected ? "gradient-accent font-semibold" : ""}`}
                  style={!selected ? inactiveBtn : undefined}
                >
                  <Avatar name={m.name} size="sm" />
                  <span>{m.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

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
              className={`text-xs px-3 py-1.5 rounded-lg transition-all min-h-[36px] ${selectedCategories.includes(cat) ? "gradient-accent font-semibold" : ""}`}
              style={!selectedCategories.includes(cat) ? inactiveBtn : undefined}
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
        <div className="flex gap-1.5 mb-2">
          {(["equal", "exact", "percentage", "shares"] as SplitType[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setSplitType(st);
                setUseItems(false);
              }}
              className={`text-xs px-3 py-2 rounded-lg transition-all min-h-[38px] capitalize flex-1 ${splitType === st && !useItems ? "gradient-accent font-semibold" : ""}`}
              style={splitType !== st || useItems ? inactiveBtn : undefined}
            >
              {st}
            </button>
          ))}
        </div>

        {!useItems && (
          <>
            {splitType === "equal" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                  <span>
                    Split between{" "}
                    <strong style={{ color: "var(--md-sys-color-on-surface)" }}>
                      {includedMembers.length}/{members.length}
                    </strong>{" "}
                    {includedMembers.length > 0 && (
                      <>
                        ·{" "}
                        <span className="font-mono font-bold" style={{ color: "var(--md-sys-color-on-surface)" }}>
                          {expenseSymbol}
                          {(amountNum / includedMembers.length).toFixed(2)}
                        </span>{" "}
                        each
                      </>
                    )}
                  </span>
                  {excludedMemberIds.size > 0 && (
                    <button
                      type="button"
                      onClick={() => setExcludedMemberIds(new Set())}
                      className="text-xs font-medium"
                      style={{ color: "var(--md-sys-color-primary)" }}
                    >
                      Select all
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {members.map((m) => {
                    const included = !excludedMemberIds.has(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleIncludedMember(m.id)}
                        aria-pressed={included}
                        className={`text-xs px-3 py-1.5 rounded-lg transition-all min-h-[36px] flex items-center gap-1.5 ${included ? "gradient-accent font-semibold" : ""}`}
                        style={!included ? inactiveBtn : undefined}
                      >
                        {included && <CheckIcon className="w-3 h-3" />}
                        {m.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {splitType !== "equal" && (
              <div className="space-y-1.5 max-h-[180px] overflow-y-auto pr-1">
                {members.map((m) => (
                  <div key={m.id} className="flex items-center gap-2 text-sm">
                    <span className="w-20 truncate font-medium" style={{ color: "var(--md-sys-color-on-surface)" }}>
                      {m.name}
                    </span>
                    <input
                      className="flex-1 rounded-lg px-3 py-2 text-sm min-h-[40px] font-mono"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={customShares[m.id] ?? ""}
                      onChange={(e) => setCustomShares((prev) => ({ ...prev, [m.id]: e.target.value }))}
                      placeholder={splitType === "percentage" ? "%" : splitType === "shares" ? "shares" : "amount"}
                    />
                    <span className="text-xs w-10 text-right font-mono" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                      {splitType === "percentage" ? "%" : splitType === "shares" ? "sh" : expenseSymbol}
                    </span>
                  </div>
                ))}
                {splitType === "percentage" && (
                  <div className={`text-xs font-medium ${Math.abs(currentSharesSum - 100) <= 0.5 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500 dark:text-red-400"}`}>
                    {Math.abs(currentSharesSum - 100) <= 0.5 ? (
                      <span className="flex items-center gap-1">
                        <CheckIcon className="w-3 h-3" /> Total: 100%
                      </span>
                    ) : (
                      `Total: ${currentSharesSum.toFixed(1)}% (${(100 - currentSharesSum).toFixed(1)}% left)`
                    )}
                  </div>
                )}
                {splitType === "exact" && (
                  <div className={`text-xs font-medium ${Math.abs(diff) <= 0.01 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500 dark:text-red-400"}`}>
                    {Math.abs(diff) <= 0.01 ? (
                      <span className="flex items-center gap-1">
                        <CheckIcon className="w-3 h-3" /> Balanced
                      </span>
                    ) : (
                      `Remaining: ${expenseSymbol}${diff.toFixed(2)}`
                    )}
                  </div>
                )}
                {splitType === "shares" && (
                  <div className="text-xs font-medium" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                    Total: <span className="font-mono">{currentSharesSum.toFixed(0)}</span> shares
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <button
        type="button"
        onClick={() => setShowAdvanced(!showAdvanced)}
        className="text-xs font-medium w-full text-left py-1.5 min-h-[36px]"
        style={{ color: "var(--md-sys-color-primary)" }}
      >
        {showAdvanced ? "- Hide advanced options" : "+ Notes, multi-payer, items, recurring"}
      </button>

      {showAdvanced && (
        <div className="space-y-3 pt-2" style={{ borderTop: "1px solid var(--md-sys-color-outline-variant)" }}>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Notes
            </label>
            <input
              className="w-full rounded-lg px-3 py-2 text-sm min-h-[44px]"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes"
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-medium" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Multiple payers
            </span>
            <button
              type="button"
              onClick={() => setUseMultiPayer(!useMultiPayer)}
              className={`md-switch ${useMultiPayer ? "md-switch-on" : ""}`}
              aria-label="Toggle multiple payers"
            />
          </div>
          {useMultiPayer && (
            <div className="space-y-1.5">
              {members.map((m) => (
                <div key={m.id} className="flex items-center gap-2 text-sm">
                  <span className="w-20 truncate font-medium" style={{ color: "var(--md-sys-color-on-surface)" }}>
                    {m.name}
                  </span>
                  <input
                    className="flex-1 rounded-lg px-3 py-2 text-sm min-h-[40px] font-mono"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={payers[m.id] ?? ""}
                    onChange={(e) => setPayers((prev) => ({ ...prev, [m.id]: e.target.value }))}
                    placeholder="0.00"
                  />
                  <span className="text-xs w-10 text-right font-mono" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                    {expenseSymbol}
                  </span>
                </div>
              ))}
              <div className={`text-xs font-medium ${Math.abs(payerDiff) <= 0.01 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500 dark:text-red-400"}`}>
                {Math.abs(payerDiff) <= 0.01 ? (
                  <span className="flex items-center gap-1">
                    <CheckIcon className="w-3 h-3" /> Payers balanced
                  </span>
                ) : (
                  `Remaining: ${expenseSymbol}${payerDiff.toFixed(2)}`
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-xs font-medium" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Item-level split
            </span>
            <button
              type="button"
              onClick={() => {
                const next = !useItems;
                setUseItems(next);
                if (next && items.length === 0) handleAddItem();
              }}
              className={`md-switch ${useItems ? "md-switch-on" : ""}`}
              aria-label="Toggle item-level split"
            />
          </div>
          {useItems && (
            <div className="space-y-2">
              {items.map((item) => (
                <div key={item.id} className="p-2.5 rounded-lg" style={{ background: "var(--md-sys-color-surface-container)" }}>
                  <div className="flex gap-2 mb-2">
                    <input
                      className="flex-1 rounded-lg px-3 py-1.5 text-sm min-h-[38px]"
                      value={item.title}
                      onChange={(e) => handleUpdateItem(item.id, "title", e.target.value)}
                      placeholder="Item name"
                    />
                    <input
                      className="w-24 rounded-lg px-2 py-1.5 text-sm font-mono min-h-[38px]"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={item.amount || ""}
                      onChange={(e) => handleUpdateItem(item.id, "amount", parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="text-red-500 hover:text-red-400 px-2 min-w-[36px] min-h-[36px]"
                      aria-label="Remove item"
                    >
                      ×
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {members.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleItemMember(item.id, m.id)}
                        className={`text-xs px-2.5 py-1 rounded-md transition-all min-h-[30px] ${item.assignedTo.includes(m.id) ? "gradient-accent font-medium" : ""}`}
                        style={!item.assignedTo.includes(m.id) ? inactiveBtn : undefined}
                      >
                        {m.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between text-xs px-1">
                <span style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                  Items sum: <strong className="font-mono">{expenseSymbol}{itemsTotal.toFixed(2)}</strong>
                </span>
                {amountNum > 0 && Math.abs(amountNum - itemsTotal) > 0.01 && (
                  <button
                    type="button"
                    onClick={() => setAmount(itemsTotal.toFixed(2))}
                    className="font-medium underline"
                    style={{ color: "var(--md-sys-color-primary)" }}
                  >
                    Match total
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={handleAddItem}
                className="text-xs font-medium w-full py-2.5 rounded-lg min-h-[40px]"
                style={{ background: "var(--md-sys-color-surface-container-high)", color: "var(--md-sys-color-primary)" }}
              >
                + Add item
              </button>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-xs font-medium flex items-center gap-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              <RepeatIcon className="w-3.5 h-3.5" /> Recurring
            </span>
            <button
              type="button"
              onClick={() => setRecurringEnabled(!recurringEnabled)}
              className={`md-switch ${recurringEnabled ? "md-switch-on" : ""}`}
              aria-label="Toggle recurring"
            />
          </div>
          {recurringEnabled && (
            <div className="flex gap-1.5">
              {(["weekly", "monthly", "yearly"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setRecurringFreq(f)}
                  className={`text-xs px-3 py-2 rounded-lg flex-1 capitalize min-h-[38px] ${recurringFreq === f ? "gradient-accent font-semibold" : ""}`}
                  style={recurringFreq !== f ? inactiveBtn : undefined}
                >
                  {f}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2 pt-1">
        {onClose && (
          <button
            type="button"
            onClick={() => handleSubmit(true)}
            className="px-4 py-3 rounded-lg text-xs font-semibold btn-press min-h-[48px] shrink-0"
            style={inactiveBtn}
          >
            + Another
          </button>
        )}
        <button
          type="button"
          onClick={() => handleSubmit(false)}
          className="flex-1 gradient-accent text-sm py-3 rounded-lg font-semibold btn-press min-h-[48px]"
        >
          Add Expense
        </button>
      </div>
    </div>
  );
}
