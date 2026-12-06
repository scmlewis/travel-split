import { useState } from "react";
import type { ExpenseTemplate, CurrencyCode } from "../types";
import { CURRENCY_MAP, generateId } from "../types";
import { PlusIcon, XIcon, TrashIcon } from "./Icons";

interface TemplateManagerProps {
  templates: ExpenseTemplate[];
  onUpdate: (templates: ExpenseTemplate[]) => void;
  onApply: (template: ExpenseTemplate) => void;
  baseCurrency: CurrencyCode;
  memberCount: number;
}

export default function TemplateManager({ templates, onUpdate, onApply, baseCurrency, memberCount }: TemplateManagerProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");

  const handleSave = () => {
    const trimmedName = name.trim();
    const trimmedTitle = title.trim();
    if (!trimmedName || !trimmedTitle) return;

    const template: ExpenseTemplate = {
      id: generateId(),
      name: trimmedName,
      title: trimmedTitle,
      totalAmount: parseFloat(amount) || 0,
      currency: baseCurrency,
      splitType: "equal",
    };
    onUpdate([...templates, template]);
    setName("");
    setTitle("");
    setAmount("");
    setShowForm(false);
  };

  const handleDelete = (id: string) => {
    onUpdate(templates.filter((t) => t.id !== id));
  };

  return (
    <div>
      {templates.length === 0 && !showForm ? (
        <div className="flex items-center justify-between">
          <span className="text-xs" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
            No templates saved
          </span>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="text-xs px-3 py-1.5 rounded-lg transition-all min-h-[34px] flex items-center gap-1 font-medium"
            style={{ background: "var(--md-sys-color-surface-container-high)", color: "var(--md-sys-color-primary)" }}
            aria-label="Create new template"
          >
            <PlusIcon className="w-3.5 h-3.5" /> New Template
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-end mb-2">
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="text-xs px-3 py-1.5 rounded-lg transition-all min-h-[34px] flex items-center gap-1 font-medium"
            style={{ background: "var(--md-sys-color-surface-container-high)", color: "var(--md-sys-color-primary)" }}
            aria-label={showForm ? "Close template form" : "Create new template"}
          >
            {showForm ? <XIcon className="w-3.5 h-3.5" /> : <PlusIcon className="w-3.5 h-3.5" />}
            {showForm ? "Cancel" : "New Template"}
          </button>
        </div>
      )}

      {showForm && (
        <div className="space-y-2 mb-3 p-3 rounded-xl" style={{ background: "var(--md-sys-color-surface-container)" }}>
          <input
            className="w-full rounded-lg px-3 py-2 text-sm min-h-[40px]"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Template name (e.g. 'Daily Coffee')"
            aria-label="Template name"
          />
          <input
            className="w-full rounded-lg px-3 py-2 text-sm min-h-[40px]"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Default expense title"
            aria-label="Default expense title"
          />
          <input
            className="w-full rounded-lg px-3 py-2 text-sm min-h-[40px] font-mono"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={`Default amount (${baseCurrency})`}
            aria-label="Default amount"
          />
          <button
            type="button"
            onClick={handleSave}
            className="w-full gradient-accent text-sm py-2.5 rounded-lg font-semibold btn-press min-h-[40px] disabled:opacity-40"
            disabled={!name.trim() || !title.trim()}
          >
            Save Template
          </button>
        </div>
      )}

      {templates.length > 0 && (
        <div className="space-y-1.5">
          {templates.map((t) => (
            <div
              key={t.id}
              className="flex items-center gap-2 py-2 px-3 rounded-xl transition-opacity"
              style={{ background: "var(--md-sys-color-surface-container)" }}
            >
              <button
                type="button"
                onClick={() => onApply(t)}
                disabled={memberCount === 0}
                className="flex-1 text-left min-w-0 disabled:opacity-50 min-h-[36px]"
                aria-label={`Use template ${t.name}`}
              >
                <div className="text-sm font-medium truncate" style={{ color: "var(--md-sys-color-on-surface)" }}>
                  {t.name}
                </div>
                <div className="text-[11px] truncate" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                  {t.title} · {CURRENCY_MAP[t.currency]?.symbol ?? ""}
                  {t.totalAmount > 0 ? t.totalAmount.toFixed(2) : "—"} · Tap to pre-fill
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleDelete(t.id)}
                className="w-9 h-9 rounded-lg flex items-center justify-center hover:text-red-500 transition-colors btn-press shrink-0"
                style={{ color: "var(--md-sys-color-on-surface-variant)" }}
                aria-label={`Delete template ${t.name}`}
              >
                <TrashIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
