import { useState } from "react";
import type { Group, CurrencyCode } from "../types";
import { CURRENCY_MAP } from "../types";
import ThemeToggle from "./ThemeToggle";
import Avatar from "./Avatar";
import type { Theme } from "../hooks/useTheme";
import { useToast } from "../hooks/useToast";
import { XIcon, GlobeIcon, DownloadIcon } from "./Icons";

const TRIP_MOODS = [
  { accent: "#D94E0F", wash: "rgba(217, 78, 15, 0.09)" }, // Terracotta
  { accent: "#2F6F5E", wash: "rgba(47, 111, 94, 0.09)" }, // Kyoto Matcha
  { accent: "#3B5B8A", wash: "rgba(59, 91, 138, 0.09)" }, // Aegean Slate
  { accent: "#C87A14", wash: "rgba(200, 122, 20, 0.10)" }, // Saffron Ochre
  { accent: "#8E4460", wash: "rgba(142, 68, 96, 0.09)" }, // Mulberry
];

function getTripMood(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return TRIP_MOODS[Math.abs(hash) % TRIP_MOODS.length];
}

interface TripListProps {
  trips: Group[];
  onSelect: (id: string) => void;
  onCreate: (name: string, baseCurrency: CurrencyCode, initialMembers?: string[]) => void;
  onDelete: (id: string) => void;
  onImportClick?: () => void;
  onLoadSample?: () => void;
  theme: Theme;
  onThemeChange: (t: Theme) => void;
}

export default function TripList({
  trips,
  onSelect,
  onCreate,
  onDelete,
  onImportClick,
  onLoadSample,
  theme,
  onThemeChange,
}: TripListProps) {
  const [name, setName] = useState("");
  const [membersInput, setMembersInput] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>("HKD");
  const { addToast } = useToast();

  const handleCreate = () => {
    const n = name.trim();
    if (!n) return;
    const parsedMembers = membersInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    onCreate(n, currency, parsedMembers.length > 0 ? parsedMembers : undefined);
    setName("");
    setMembersInput("");
    addToast(`Trip "${n}" created`);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col justify-center px-4 py-10 relative bg-ledger-grid">
      <div className="w-full max-w-xl mx-auto animate-scaleIn relative z-10">
        {/* Editorial Masthead */}
        <header className="flex items-end justify-between pb-6 mb-6" style={{ borderBottom: "1px solid var(--md-sys-color-outline-variant)" }}>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.18em] mb-1.5" style={{ color: "var(--md-sys-color-primary)" }}>
              Travel Ledger · Passport Edition
            </div>
            <h1 className="font-editorial text-4xl sm:text-5xl font-medium leading-none" style={{ color: "var(--md-sys-color-on-surface)" }}>
              Travel Split
            </h1>
          </div>
          <ThemeToggle theme={theme} onChange={onThemeChange} />
        </header>

        {/* New Trip Card */}
        <div
          className="rounded-2xl p-5 sm:p-6"
          style={{
            background: "var(--md-sys-color-surface-container)",
            border: "1px solid var(--md-sys-color-outline-variant)",
            boxShadow: "var(--md-sys-elevation-2)",
          }}
        >
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-editorial text-2xl font-medium" style={{ color: "var(--md-sys-color-on-surface)" }}>
              Start a Trip
            </h2>
            <span className="text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
              New Itinerary
            </span>
          </div>

          <div className="space-y-3">
            <input
              className="w-full px-4 py-3.5 text-base transition-shadow min-h-[52px]"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              placeholder="Where are you going?"
            />
            <input
              className="w-full px-4 py-3 text-sm transition-shadow min-h-[46px]"
              value={membersInput}
              onChange={(e) => setMembersInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              placeholder="Travelers (optional, e.g. Alice, Bob, Sam)"
              aria-label="Initial trip members"
            />
            <div className="flex flex-col sm:flex-row gap-2.5">
              <select
                className="flex-1 min-w-0 px-4 py-3.5 text-sm font-mono min-h-[52px]"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                aria-label="Base currency"
              >
                {Object.entries(CURRENCY_MAP).map(([code, info]) => (
                  <option key={code} value={code}>
                    {code} — {info.label}
                  </option>
                ))}
              </select>
              <button
                onClick={handleCreate}
                className="gradient-accent px-8 py-3.5 text-sm uppercase tracking-wider font-semibold btn-press min-h-[52px] shrink-0"
              >
                Create
              </button>
            </div>
          </div>

          {(onImportClick || onLoadSample) && (
            <div className="mt-4 pt-3.5 flex flex-wrap justify-between items-center gap-2" style={{ borderTop: "1px dashed var(--md-sys-color-outline-variant)" }}>
              <span className="text-[11px]" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                Offline-first · Stored on device
              </span>
              <div className="flex items-center gap-1">
                {onLoadSample && (
                  <button
                    type="button"
                    onClick={onLoadSample}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg hover:opacity-80 transition-opacity min-h-[34px]"
                    style={{ color: "var(--md-sys-color-on-surface)" }}
                  >
                    Sample Trip
                  </button>
                )}
                {onImportClick && (
                  <button
                    type="button"
                    onClick={onImportClick}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg flex items-center gap-1.5 hover:opacity-80 transition-opacity min-h-[34px]"
                    style={{ color: "var(--md-sys-color-primary)" }}
                  >
                    <DownloadIcon className="w-3.5 h-3.5" />
                    Import Backup
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Boarding-Pass Trips List */}
        {trips.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                Boarding Passes
              </div>
              <div className="text-xs font-mono" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                {String(trips.length).padStart(2, "0")} {trips.length === 1 ? "TRIP" : "TRIPS"}
              </div>
            </div>
            <div className="space-y-3">
              {trips.map((trip, idx) => {
                const totalSpent = trip.expenses.reduce(
                  (sum, e) => sum + e.totalAmount * e.exchangeRate,
                  0,
                );
                const sym = CURRENCY_MAP[trip.baseCurrency]?.symbol ?? trip.baseCurrency;
                const mood = getTripMood(trip.name);
                return (
                  <div
                    key={trip.id}
                    className="card boarding-pass overflow-hidden group cursor-pointer row-enter"
                    style={{
                      animationDelay: `${idx * 45}ms`,
                      backgroundImage: `radial-gradient(circle at 100% 0%, ${mood.wash}, transparent 55%)`,
                    }}
                    onClick={() => onSelect(trip.id)}
                  >
                    {/* Destination Mood Top Ribbon */}
                    <div className="h-1.5 w-full" style={{ background: mood.accent }} />
                    <div className="p-4 sm:p-5">
                      {/* Top Ticket Stub */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="stamp-badge" style={{ color: mood.accent }}>
                              {trip.baseCurrency}
                            </span>
                          <span className="text-[11px] font-mono" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                            {trip.expenses.length} {trip.expenses.length === 1 ? "ENTRY" : "ENTRIES"}
                          </span>
                        </div>
                        <div className="font-editorial text-2xl font-medium truncate" style={{ color: "var(--md-sys-color-on-surface)" }}>
                          {trip.name}
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.confirm(`Delete trip "${trip.name}"?`)) {
                            onDelete(trip.id);
                            addToast(`Trip "${trip.name}" deleted`);
                          }
                        }}
                        className="transition-opacity sm:opacity-0 sm:group-hover:opacity-100 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 shrink-0"
                        style={{ color: "var(--md-sys-color-on-surface-variant)" }}
                        aria-label={`Delete trip ${trip.name}`}
                      >
                        <XIcon className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Perforated Divider */}
                    <div className="passport-perforation my-3.5" />

                    {/* Bottom Ticket Stub */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        {trip.members.length > 0 ? (
                          <div className="flex items-center -space-x-1.5">
                            {trip.members.slice(0, 5).map((m) => (
                              <div key={m.id} className="ring-2 rounded-full" style={{ ["--tw-ring-color" as string]: "var(--md-sys-color-surface-container)" }}>
                                <Avatar name={m.name} size="sm" />
                              </div>
                            ))}
                            {trip.members.length > 5 && (
                              <span
                                className="text-[10px] font-mono pl-2.5"
                                style={{ color: "var(--md-sys-color-on-surface-variant)" }}
                              >
                                +{trip.members.length - 5}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                            No travelers yet
                          </span>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[10px] font-mono uppercase tracking-wider" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                          Total
                        </div>
                        <div className="text-lg font-bold tabular-nums font-mono" style={{ color: "var(--md-sys-color-on-surface)" }}>
                          {sym}
                          {totalSpent.toFixed(2)}
                        </div>
                      </div>
                    </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Empty state */}
        {trips.length === 0 && (
          <div className="mt-6 text-center">
            <div
              className="rounded-2xl p-8"
              style={{
                background: "var(--md-sys-color-surface-container)",
                border: "1px dashed var(--md-sys-color-outline-variant)",
              }}
            >
              <div className="flex justify-center mb-3">
                <GlobeIcon className="w-7 h-7" style={{ color: "var(--md-sys-color-primary)" }} />
              </div>
              <div className="font-editorial text-xl font-medium mb-1" style={{ color: "var(--md-sys-color-on-surface)" }}>
                Ready to go?
              </div>
              <div className="text-sm mb-4" style={{ color: "var(--md-sys-color-on-surface-variant)" }}>
                Create your first itinerary above, or explore a sample trip.
              </div>
              {onLoadSample && (
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="text-xs font-semibold px-4 py-2.5 rounded-lg btn-press min-h-[40px]"
                  style={{
                    background: "var(--md-sys-color-primary-container)",
                    color: "var(--md-sys-color-on-primary-container)",
                  }}
                >
                  Try Sample Trip (Kyoto Autumn)
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
