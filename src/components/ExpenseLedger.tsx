import { useMemo, useState, Fragment } from "react";
import type { Expense, Member, CurrencyCode } from "../types";
import { CURRENCY_MAP, getCategoryLabel, formatDateShort } from "../types";
import Avatar from "./Avatar";
import { useToast } from "../hooks/useToast";
import { PencilIcon, XIcon, ClipboardIcon, SearchIcon, FilterIcon, CheckSquareIcon, CheckIcon, ChevronIcon, UtensilsIcon, CompassIcon, HomeIcon, TicketIcon, BagIcon, ZapIcon, BookmarkIcon } from "./Icons";

const CATEGORY_ACCENT: Record<string, { bg: string; fg: string }> = {
  food: { bg: "linear-gradient(135deg, rgba(217, 78, 15, 0.2), rgba(245, 158, 11, 0.12))", fg: "#D94E0F" },
  transport: { bg: "linear-gradient(135deg, rgba(59, 91, 138, 0.2), rgba(37, 99, 235, 0.1))", fg: "#3B5B8A" },
  accommodation: { bg: "linear-gradient(135deg, rgba(142, 68, 96, 0.2), rgba(124, 58, 237, 0.1))", fg: "#8E4460" },
  activities: { bg: "linear-gradient(135deg, rgba(47, 111, 94, 0.22), rgba(16, 185, 129, 0.1))", fg: "#2F6F5E" },
  shopping: { bg: "linear-gradient(135deg, rgba(217, 138, 31, 0.22), rgba(245, 158, 11, 0.1))", fg: "#C87A14" },
  utilities: { bg: "linear-gradient(135deg, rgba(71, 85, 105, 0.2), rgba(100, 116, 139, 0.1))", fg: "#475569" },
  other: { bg: "linear-gradient(135deg, rgba(100, 94, 85, 0.16), rgba(100, 94, 85, 0.08))", fg: "#645E55" },
};

function renderCategoryIcon(cat?: string) {
  switch (cat) {
    case "food": return <UtensilsIcon className="w-4 h-4" />;
    case "transport": return <CompassIcon className="w-4 h-4" />;
    case "accommodation": return <HomeIcon className="w-4 h-4" />;
    case "activities": return <TicketIcon className="w-4 h-4" />;
    case "shopping": return <BagIcon className="w-4 h-4" />;
    case "utilities": return <ZapIcon className="w-4 h-4" />;
    default: return <BookmarkIcon className="w-4 h-4" />;
  }
}

function getCategoryStyle(cat?: string) {
  if (!cat) return CATEGORY_ACCENT.other;
  if (cat in CATEGORY_ACCENT) return CATEGORY_ACCENT[cat];
  return CATEGORY_ACCENT.food;
}

interface ExpenseLedgerProps {
  expenses: Expense[];
  members: Member[];
  baseCurrency: CurrencyCode;
  baseSymbol: string;
  allCategories: string[];
  onDelete: (id: string) => void;
  onEdit: (expense: Expense) => void;
  onUndo?: () => void;
}

export default function ExpenseLedger({
  expenses,
  members,
  baseCurrency,
  baseSymbol,
  allCategories,
  onDelete,
  onEdit,
  onUndo,
}: ExpenseLedgerProps) {
  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const { addToast } = useToast();
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterPayer, setFilterPayer] = useState<string>("all");
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredExpenses = useMemo(() => {
    let filtered = expenses;
    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter((e) => {
        if (e.title.toLowerCase().includes(q)) return true;
        if (e.notes?.toLowerCase().includes(q)) return true;
        const payer = memberMap.get(e.payerId);
        if (payer?.name.toLowerCase().includes(q)) return true;
        if (e.categories?.some((c) => c.toLowerCase().includes(q) || getCategoryLabel(c).toLowerCase().includes(q))) return true;
        if (e.items?.some((item) => item.title.toLowerCase().includes(q))) return true;
        return false;
      });
    }
    if (filterCategory !== "all") {
      filtered = filtered.filter((e) => e.categories?.includes(filterCategory));
    }
    if (filterPayer !== "all") {
      filtered = filtered.filter((e) => e.payerId === filterPayer || e.payers?.some((p) => p.memberId === filterPayer));
    }
    return filtered;
  }, [expenses, search, filterCategory, filterPayer, memberMap]);

  const groupedExpenses = useMemo(() => {
    const sorted = [...filteredExpenses].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt - a.createdAt;
    });
    const groups: Record<string, Expense[]> = {};
    for (const exp of sorted) {
      const d = exp.date || "unknown";
      if (!groups[d]) groups[d] = [];
      groups[d].push(exp);
    }
    return groups;
  }, [filteredExpenses]);

  const dateKeys = Object.keys(groupedExpenses);
  const hasFilters = Boolean(search.trim()) || filterCategory !== "all" || filterPayer !== "all";

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    if (!window.confirm(`Delete ${selectedIds.size} expense(s)?`)) return;
    selectedIds.forEach((id) => onDelete(id));
    addToast(`Deleted ${selectedIds.size} expense(s)`, "info", onUndo, onUndo ? "Undo" : undefined);
    setSelectedIds(new Set());
    setSelectMode(false);
  };

  return (
    <section>
      <h2 className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
        Expenses
      </h2>

      {expenses.length > 0 && (
        <div className="card-elevated p-3 mb-3 space-y-2.5">
          <div className="relative">
            <SearchIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--md-sys-color-on-surface-variant)" }} />
            <input
              className="w-full rounded-lg pl-9 pr-10 py-2.5 text-sm min-h-[44px]"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search expenses..."
              aria-label="Search expenses"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg hover:opacity-70"
                style={{ color: "var(--md-sys-color-on-surface-variant)" }}
                aria-label="Clear search"
              >
                <XIcon className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between">
            <button
              onClick={() => {
                setSelectMode(!selectMode);
                setSelectedIds(new Set());
              }}
              className={`text-xs px-3 py-1.5 rounded-lg transition-all min-h-[34px] flex items-center gap-1.5 ${selectMode ? "gradient-accent font-semibold" : ""}`}
              style={!selectMode ? { background: "var(--md-sys-color-surface-container-high)", color: "var(--md-sys-color-on-surface-variant)" } : undefined}
              aria-label={selectMode ? "Cancel selection" : "Select expenses"}
            >
              <CheckSquareIcon className="w-3.5 h-3.5" />
              {selectMode ? "Cancel" : "Select"}
            </button>
            {selectMode && selectedIds.size > 0 && (
              <button
                onClick={handleBulkDelete}
                className="text-xs px-3 py-1.5 rounded-lg font-semibold min-h-[34px]"
                style={{ background: "rgba(239, 68, 68, 0.15)", color: "#ef4444" }}
                aria-label={`Delete ${selectedIds.size} selected expenses`}
              >
                Delete ({selectedIds.size})
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <FilterIcon className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--md-sys-color-on-surface-variant)" }} />
            <button
              onClick={() => setFilterCategory("all")}
              className={`text-xs px-3 py-1.5 rounded-lg whitespace-nowrap transition-all min-h-[34px] ${filterCategory === "all" && filterPayer === "all" ? "gradient-accent font-semibold" : ""}`}
              style={!(filterCategory === "all" && filterPayer === "all") ? { background: "var(--md-sys-color-surface-container-high)", color: "var(--md-sys-color-on-surface-variant)" } : undefined}
              aria-label="Show all expenses"
            >
              All
            </button>
            {allCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterCategory(filterCategory === cat ? "all" : cat)}
                className={`text-xs px-3 py-1.5 rounded-lg whitespace-nowrap transition-all min-h-[34px] ${filterCategory === cat ? "gradient-accent font-semibold" : ""}`}
                style={filterCategory !== cat ? { background: "var(--md-sys-color-surface-container-high)", color: "var(--md-sys-color-on-surface-variant)" } : undefined}
                aria-label={`Filter by ${getCategoryLabel(cat)}`}
              >
                {getCategoryLabel(cat)}
              </button>
            ))}
          </div>

          {members.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <span className="text-[11px] shrink-0" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                Paid by:
              </span>
              {members.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setFilterPayer(filterPayer === m.id ? "all" : m.id)}
                  className={`text-xs px-3 py-1.5 rounded-lg whitespace-nowrap transition-all min-h-[34px] ${filterPayer === m.id ? "gradient-accent font-semibold" : ""}`}
                  style={filterPayer !== m.id ? { background: "var(--md-sys-color-surface-container-high)", color: "var(--md-sys-color-on-surface-variant)" } : undefined}
                  aria-label={`Filter paid by ${m.name}`}
                >
                  {m.name}
                </button>
              ))}
            </div>
          )}

          {hasFilters && (
            <button
              onClick={() => {
                setSearch("");
                setFilterCategory("all");
                setFilterPayer("all");
              }}
              className="text-xs font-medium w-full py-1.5 rounded-lg min-h-[34px]"
              style={{ color: "var(--md-sys-color-primary)" }}
              aria-label="Clear all filters"
            >
              Clear all filters
            </button>
          )}
        </div>
      )}

      <div className="card-elevated overflow-hidden">
        {expenses.length === 0 ? (
          <div className="text-center py-16 px-4 animate-fadeIn">
            <div className="flex justify-center mb-3" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              <ClipboardIcon className="w-10 h-10" />
            </div>
            <div className="text-base font-medium mb-1" style={{ color: "var(--md-sys-color-on-surface)" }}>
              No expenses yet
            </div>
            <div className="text-sm" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Tap the <span style={{ color: "var(--md-sys-color-primary)" }} className="font-medium">+</span> button above to add your first expense
            </div>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="text-center py-12 px-4 animate-fadeIn">
            <div className="text-base font-medium mb-1" style={{ color: "var(--md-sys-color-on-surface)" }}>
              No matches
            </div>
            <div className="text-sm" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              Try a different search or filter
            </div>
          </div>
        ) : (
          <div>
            {dateKeys.map((date) => {
              const exps = groupedExpenses[date];
              const dayTotal = exps.reduce((s, e) => s + e.totalAmount * e.exchangeRate, 0);
              return (
                <Fragment key={date}>
                  <div
                    className="px-4 py-2 text-[11px] font-semibold uppercase tracking-wider flex items-center justify-between"
                    style={{ background: "var(--md-sys-color-surface-container)", color: "var(--md-sys-color-on-surface-variant)" }}
                  >
                    <span>{date === "unknown" ? "Unknown Date" : formatDateShort(date)}</span>
                    <span className="font-mono font-normal normal-case">
                      {baseSymbol}
                      {dayTotal.toFixed(2)}
                    </span>
                  </div>
                  <div>
                    {exps.map((exp, idx) => {
                      const payer = memberMap.get(exp.payerId);
                      const baseAmt = exp.totalAmount * exp.exchangeRate;
                      const cats = exp.categories || [];
                      const isExpanded = expandedId === exp.id;
                      const expSym = CURRENCY_MAP[exp.currency]?.symbol ?? exp.currency;
                      const isForeign = exp.currency !== baseCurrency;

                      return (
                        <div
                          key={exp.id}
                          className="transition-row row-enter"
                          style={{
                            animationDelay: `${Math.min(idx, 10) * 30}ms`,
                            borderBottom: idx < exps.length - 1 ? "1px solid var(--md-sys-color-outline-variant)" : undefined,
                          }}
                        >
                          <div
                            className="px-4 py-3 flex items-center justify-between gap-3 cursor-pointer"
                            onClick={() => {
                              if (selectMode) toggleSelect(exp.id);
                              else setExpandedId(isExpanded ? null : exp.id);
                            }}
                          >
                            {(() => {
                              const catStyle = getCategoryStyle(cats[0]);
                              return (
                                <div
                                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                                  style={{ background: catStyle.bg, color: catStyle.fg }}
                                  aria-hidden="true"
                                >
                                  {renderCategoryIcon(cats[0])}
                                </div>
                              );
                            })()}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                                <span className="text-sm font-semibold truncate" style={{ color: "var(--md-sys-color-on-surface)" }}>
                                  {exp.title}
                                </span>
                                {cats.map((cat) => (
                                  <span key={cat} className="category-pill shrink-0">
                                    {getCategoryLabel(cat)}
                                  </span>
                                ))}
                                {exp.recurring?.enabled && (
                                  <span
                                    className="category-pill shrink-0"
                                    style={{ background: "var(--md-sys-color-primary-container)", color: "var(--md-sys-color-on-primary-container)" }}
                                  >
                                    {exp.recurring.frequency}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 min-w-0">
                                {payer && <Avatar name={payer.name} size="sm" />}
                                <span className="text-xs truncate" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                                  {exp.payers && exp.payers.length > 1 ? `${exp.payers.length} payers` : `${payer?.name ?? "—"} paid`}
                                </span>
                                <span className="text-xs" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                                  ·
                                </span>
                                <span className="text-xs truncate" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                                  {exp.items && exp.items.length > 0
                                    ? `${exp.items.length} items`
                                    : exp.shares.length === members.length && exp.shares[0]?.splitType === "equal"
                                      ? "equal split"
                                      : `${exp.shares.length} people`}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <div className="text-right">
                                <div className="text-sm font-bold tabular-nums amount-large">
                                  {baseSymbol}
                                  {baseAmt.toFixed(2)}
                                </div>
                                {isForeign && (
                                  <div className="text-[11px] tabular-nums font-mono" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                                    {expSym}
                                    {exp.totalAmount.toFixed(2)} {exp.currency}
                                  </div>
                                )}
                              </div>

                              {selectMode ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleSelect(exp.id);
                                  }}
                                  className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${selectedIds.has(exp.id) ? "gradient-accent" : ""}`}
                                  style={!selectedIds.has(exp.id) ? { background: "var(--md-sys-color-surface-container-high)" } : undefined}
                                  aria-label={`Select ${exp.title}`}
                                >
                                  {selectedIds.has(exp.id) && <CheckIcon className="w-4 h-4" />}
                                </button>
                              ) : (
                                <ChevronIcon
                                  className="w-4 h-4 shrink-0 transition-transform duration-200"
                                  style={{
                                    color: "var(--md-sys-color-on-surface-variant)",
                                    transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                                  }}
                                />
                              )}
                            </div>
                          </div>

                          {isExpanded && !selectMode && (
                            <div
                              className="px-4 py-3 space-y-3 animate-fadeIn text-xs"
                              style={{ background: "var(--md-sys-color-surface-container)" }}
                            >
                              {exp.payers && exp.payers.length > 1 && (
                                <div>
                                  <div className="font-semibold uppercase tracking-wider text-[10px] mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                                    Paid by
                                  </div>
                                  <div className="space-y-1">
                                    {exp.payers.map((p) => (
                                      <div key={p.memberId} className="flex items-center justify-between">
                                        <span style={{ color: "var(--md-sys-color-on-surface)" }}>
                                          {memberMap.get(p.memberId)?.name ?? "Unknown"}
                                        </span>
                                        <span className="font-mono tabular-nums" style={{ color: "var(--md-sys-color-on-surface)" }}>
                                          {expSym}
                                          {p.amount.toFixed(2)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              <div>
                                <div className="font-semibold uppercase tracking-wider text-[10px] mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                                  Split breakdown
                                </div>
                                <div className="space-y-1">
                                  {exp.shares.map((sh) => {
                                    const m = memberMap.get(sh.memberId);
                                    const shareBase = sh.amount * exp.exchangeRate;
                                    return (
                                      <div key={sh.memberId} className="flex items-center justify-between">
                                        <span style={{ color: "var(--md-sys-color-on-surface)" }}>{m?.name ?? "Unknown"}</span>
                                        <span className="font-mono tabular-nums" style={{ color: "var(--md-sys-color-on-surface)" }}>
                                          {baseSymbol}
                                          {shareBase.toFixed(2)}
                                          {isForeign && (
                                            <span className="ml-1.5" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                                              ({expSym}
                                              {sh.amount.toFixed(2)})
                                            </span>
                                          )}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>

                              {exp.items && exp.items.length > 0 && (
                                <div>
                                  <div className="font-semibold uppercase tracking-wider text-[10px] mb-1" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                                    Items
                                  </div>
                                  <div className="space-y-1">
                                    {exp.items.map((item) => (
                                      <div key={item.id} className="flex items-center justify-between gap-2">
                                        <span className="truncate" style={{ color: "var(--md-sys-color-on-surface)" }}>
                                          {item.title || "Item"}
                                        </span>
                                        <span className="font-mono tabular-nums shrink-0" style={{ color: "var(--md-sys-color-on-surface)" }}>
                                          {expSym}
                                          {item.amount.toFixed(2)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {isForeign && (
                                <div style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                                  FX Rate: <span className="font-mono">1 {exp.currency} = {exp.exchangeRate} {baseCurrency}</span>
                                </div>
                              )}

                              {exp.notes && (
                                <div style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                                  Notes: <span style={{ color: "var(--md-sys-color-on-surface)" }}>{exp.notes}</span>
                                </div>
                              )}

                              <div className="flex gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => onEdit(exp)}
                                  className="flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 min-h-[40px] btn-press"
                                  style={{ background: "var(--md-sys-color-surface-container-high)", color: "var(--md-sys-color-primary)" }}
                                  aria-label={`Edit ${exp.title}`}
                                >
                                  <PencilIcon className="w-3.5 h-3.5" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDelete(exp.id);
                                    setExpandedId(null);
                                    addToast(`Deleted "${exp.title}"`, "info", onUndo, onUndo ? "Undo" : undefined);
                                  }}
                                  className="flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 min-h-[40px] text-red-500 hover:text-red-400 btn-press"
                                  style={{ background: "var(--md-sys-color-surface-container-high)" }}
                                  aria-label={`Delete ${exp.title}`}
                                >
                                  <XIcon className="w-3.5 h-3.5" />
                                  Delete
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </Fragment>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
