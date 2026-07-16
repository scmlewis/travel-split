# Monochrome Precision — Design Spec

**Date:** 2026-07-16
**Scope:** Evolution of existing M3 design system — no structural/layout changes
**Target screen:** Expense & overview tab (primary), other tabs (secondary)
**Vibe:** Premium & sharp — confidence through restraint and precision

---

## 1. Color System

### Current State
Full M3 tonal palette with 5 color families: primary (teal #0D7C6B), secondary (cool slate), tertiary (indigo), error (red), neutral (cool gray), neutral-variant (cool gray).

### Proposed Change
Reduce to monochrome + one accent. The absence of color is the design. Color becomes a signal, not decoration.

| Role | Current | Proposed |
|---|---|---|
| Primary | Teal `#0D7C6B` | Near-black `#0F0F0F` (light) / Near-white `#FAFAFA` (dark) |
| Accent | — | Electric blue `#2563EB` — amounts, active states, progress bars |
| Neutral | Cool gray | True neutral gray — shift hue toward 0 (remove cool/blue bias from current palette). Values stay similar, hue changes. |
| Secondary | Cool slate | Merge into neutral (remove secondary family) |
| Tertiary | Indigo | Remove entirely |
| Error | Red `#BA1A1A` | Keep as-is |

### Implementation
- Replace primary tonal palette with near-black/white scale
- Introduce accent palette as a new set of CSS custom properties
- Update all `--md-sys-color-primary` references in light/dark schemes to use near-black/white
- Update `--accent` and `--ring` backward-compat aliases
- Update `gradient-accent` class to use accent color
- All progress bars, active tab indicators, and monetary highlights use accent color

### Accent Usage Rules
The accent blue `#2563EB` is used ONLY for:
- Total amount values (SummaryCards, ExpenseStats)
- Active tab indicator background
- Progress bar fills (budget, member spending bars)
- Filled chip/selected states
- Primary action buttons (add expense FAB)

Everything else stays neutral.

---

## 2. Typography

### Current State
Geist font. Display/Headline at 500 weight, Labels at 600 weight. Weight distribution is flat — most text looks the same.

### Proposed Change
Sharpen weight contrast for clearer hierarchy.

| Role | Current | Proposed |
|---|---|---|
| Display/Headline | 500 | **600** |
| Title Large | 500 | **600** |
| Title Medium/Small | 600 | 600 (no change) |
| Body Large | 400 | 400 (no change) |
| Body Medium | 400 | 400 (no change) |
| Label Large/Medium | 600 | **500** |
| Section headers | 600 uppercase | **500 uppercase** with wider tracking |

### Monetary Amount Styling
- Large amounts (`[28px]` totals): `font-mono 500` with `letter-spacing: -0.02em`
- Medium amounts (expense row prices): `font-mono 500`
- Small amounts (settlement details): `font-mono 400`

### Implementation
- Update `--md-sys-typescale-display-*` weights from 500 → 600
- Update `--md-sys-typescale-headline-*` weights from 500 → 600
- Update `--md-sys-typescale-title-large` weight from 500 → 600
- Update `--md-sys-typescale-label-large` and `label-medium` weights from 600 → 500
- Add utility class `.amount-large` for the negative letter-spacing on big totals

---

## 3. Card System

### Current State
Two variants: `.card` and `.card-elevated`. Both use `border: 1px solid` with outline-variant color. Elevation shadow is barely visible behind the border.

### Proposed Change
Borderless cards. Shadow does the work. Feels more physical and premium.

| Element | Current | Proposed |
|---|---|---|
| `.card` | border + surface-container-low | **No border**, surface-container-low bg, elevation-1 shadow |
| `.card-elevated` | border + surface-container + elevation-1 | **No border**, surface-container bg, elevation-2 shadow |
| Section headers | Uppercase with colored dot prefix | **No colored dot**, uppercase text only |
| Card padding | Varies (p-3, p-4) | **Consistent p-4** across all cards |

### Implementation
- Remove `border: 1px solid` from `.card` and `.card-elevated`
- Bump `.card-elevated` shadow from `elevation-1` → `elevation-2`
- Remove the teal dot `w-1.5 h-5 rounded-full` from MemberBalances section header
- Normalize padding in SummaryCards (p-3 → p-4 where needed)

---

## 4. Expense & Overview Tab Changes

### SummaryCards
- Remove "Summary" section header entirely — cards speak for themselves
- Total Spent card: amount uses accent blue
- Per Person card: amount stays neutral (on-surface)
- Budget progress bar: fill uses accent blue instead of teal
- Mobile: stack vertically (single column)
- Desktop: 2-column grid (unchanged)

### ExpenseLedger (expense list rows)
- Remove borders between rows
- Subtle background shift on hover only (`surface-container-low`)
- Amount column: `font-mono 500` with accent blue color
- Payer: tiny avatar initial (no full name in row)
- Category: small pill badge (subtle tinted background, not full chip)
- Existing stagger entrance animation preserved

### MemberBalances
- Remove teal dot prefix on section header
- Balance bar: blue for positive, error red for negative (unchanged)
- Settlement detail lines: tighter spacing, slightly muted text
- Card padding normalized to p-4

### Empty States
- Keep existing icons but reduce size slightly (w-10 → w-8)
- Add subtle accent-colored top border or line on empty state card

---

## 5. Micro-Interactions

Primarily CSS changes. No new libraries. Uses existing motion tokens. Two items require minor JS: count-up number animation (small hook) and FAB scroll listener.

### Card Press Feedback
- Interactive `.card-elevated` elements (expense rows, settlement items): `transform: scale(0.985)` on `:active`
- Duration: 100ms, standard easing
- Feels snappy, not bouncy

### Tab Bar
- Active tab: subtle background pill (rounded-full, surface-container-high)
- Tab switch: smooth background color fade (300ms)
- Tab icon/label: scale 1.0 → 1.05 → 1.0 on selection (200ms)

### Number Animations
- Summary totals: count-up effect on value change using a small `useCountUp` hook (400ms ease-out, JS + CSS)
- Budget progress bar: animated fill on mount (400ms ease-out, CSS transition on width)

### Settlement Payment
- "Mark as paid": card slides out with fade (300ms)
- Brief checkmark animation before card transitions

### FAB Scroll Behavior
- Requires a scroll listener in `App.tsx` (JS, not CSS-only)
- Scroll-down: FAB scales down (0.8) and fades (opacity 0.6) via CSS transition
- Scroll-up: returns to full size/opacity
- Press state: inner shadow inset + scale

### Dark Mode Toggle
- Crossfade between schemes: 300ms transition on all color properties

---

## 6. Scope Boundaries

### In Scope
- `src/index.css` — color tokens, typography tokens, card styles, animation keyframes, utility classes
- `src/components/SummaryCards.tsx` — remove header, accent color on amounts, count-up animation
- `src/components/MemberBalances.tsx` — remove teal dot, tighten settlement spacing
- `src/components/ExpenseStats.tsx` — accent color on stat values, remove border on bars
- `src/components/ExpenseLedger.tsx` — row styling, hover states, category pills
- `src/components/SettlementBoard.tsx` — card press feedback
- `src/App.tsx` — tab bar styling, FAB scroll behavior (scroll listener), dark mode transition
- New: `src/hooks/useCountUp.ts` — small hook for animated number transitions (~30 lines)

### Out of Scope
- No new pages or navigation changes
- No new features or data model changes
- No new dependencies or libraries
- No changes to ExpenseForm, TemplateManager, CategoryManager, MemberPanel, TripList, or ThemeToggle
- No changes to hooks, types, or business logic

---

## 7. Risk Notes

- The color system change (primary → near-black/white) will affect ALL components that reference `--md-sys-color-primary`. Most of these need the accent color instead. A systematic find-replace pass is needed.
- Removing the secondary and tertiary palettes will break any component referencing those tokens. Audit needed before removal.
- The Geist font weight change (500 → 600 for headings) requires the variable font to support weight 600. It does — verified in `package.json` and font-face declaration (`font-weight: 100 900`).
- Count-up number animation requires tracking previous values in state. Minimal component changes needed in SummaryCards.
