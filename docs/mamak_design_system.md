---
name: "MAMAK Fintech"
description: "Clean, high-legibility blue fintech design system for MAMAK, an offline-first Indonesian small-business management PWA."
---

## Overview

MAMAK is a mobile-first, offline-first business companion for a solo Indonesian shop owner managing four daily income streams: a grocery stall (*warung sembako*), made-to-order cakes (*kue pesanan*), mobile credit (*pulsa & token*), and a *BRILink* banking agent counter.

The visual language is **Clean Mobile Fintech**: bright, trustworthy, and effortless to scan with one hand while serving customers at the counter. Crisp white cards float gently over a very light neutral grey canvas, anchored by a confident banking blue primary and unambiguous green/red monetary indicators. Large tap targets (minimum 48px height) and bold, tabular Rupiah figures ensure zero guesswork for a non-technical user.

## Colors

The palette uses a trustworthy banking blue primary (`#1D4ED8`) paired with pure white cards (`#FFFFFF`) and a very light cool-grey canvas (`#F5F7FA`). Semantic money colors are reserved strictly for financial state: green for money in (*pemasukan / untung*) and red for money out (*pengeluaran / rugi*).

- **Primary:** Trustworthy fintech blue for main actions, active navigation, and brand headers.
- **Surface & Neutrals:** Pure white cards on a very light grey background for clear visual separation without heavy borders.
- **Income (Green):** Used exclusively for money in, profit, and positive cashflow.
- **Expense (Red):** Used exclusively for money out, net loss, and low-stock or debt alerts.

```yaml
colors:
  primary: "#1D4ED8"
  on-primary: "#FFFFFF"
  primary-container: "#EFF6FF"
  on-primary-container: "#1E3A8A"
  secondary: "#475569"
  on-secondary: "#FFFFFF"
  secondary-container: "#E2E8F0"
  on-secondary-container: "#1E293B"
  income: "#15803D"
  on-income: "#FFFFFF"
  income-container: "#DCFCE7"
  on-income-container: "#14532D"
  expense: "#C81E1E"
  on-expense: "#FFFFFF"
  expense-container: "#FEE2E2"
  on-expense-container: "#7F1D1D"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  error: "#C81E1E"
  on-error: "#FFFFFF"
  error-container: "#FEE2E2"
  on-error-container: "#7F1D1D"
  background: "#F5F7FA"
  on-background: "#0F172A"
  surface: "#F5F7FA"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F8FAFC"
  surface-container: "#F1F5F9"
  surface-container-high: "#E2E8F0"
  on-surface: "#0F172A"
  on-surface-variant: "#475569"
  outline: "#637389"
  outline-variant: "#E2E8F0"
```

## Typography

**Plus Jakarta Sans** is used across all roles for its warm geometric clarity, open counters, and crisp numeral legibility on mobile screens. All Rupiah amounts, quantities, and timestamps must use `tabular-nums` so numbers align cleanly in lists and summary cards.

Icons: Lucide

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  label-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

Mobile-first single-column fluid layout designed for `390px` viewports and one-handed thumb reach. A strict `4px` base grid (`8px`, `12px`, `16px`, `20px`, `24px`) keeps cards and list rows aligned. Interactive controls and list rows maintain a minimum `48px` tap target height. A fixed bottom navigation bar with 4 tabs (`Ringkasan`, `Etalase`, `Aset`, `Lainnya`) anchors all top-level destinations, with `96px` bottom clearance on main content so nothing hides behind the bar.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 24px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy relies on tonal contrast between the `#F5F7FA` light grey background and `#FFFFFF` cards, reinforced by soft ambient shadows (`0 2px 10px rgba(15, 23, 42, 0.05)`) and subtle `1px` `outline-variant` dividers inside lists. Never use heavy drop shadows or dark glassmorphism.

## Shapes

Friendly, approachable rounded geometry inspired by modern Indonesian mobile banking apps. Main cards use `16px` (`rounded-lg`), action buttons and inputs use `12px` (`rounded-md`), and status chips or pills use `9999px` (`rounded-full`).

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Fast, reassuring feedback with zero decorative animation. Tap states respond within `100ms` via subtle scale or background tint changes; bottom sheets and modals enter smoothly over `220ms`.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Language:** Natural, everyday Indonesian (*Bahasa Indonesia sehari-hari*) suitable for a shop owner—clear, warm, and free of technical or accounting jargon (use *Uang Masuk*, *Uang Keluar*, *Untung Bersih*, *Laku*, *Stok Menipis*, *Utang Pelanggan* instead of *Debet/Kredit/Likuiditas*).
- **Currency:** Always format in Indonesian Rupiah with a space after `Rp` and dot thousand separators, no decimals: `Rp 150.000`, `Rp 1.250.000`.
- **Action Labels:** Short verb-led phrases (`Catat Transaksi`, `Tambah Produk`, `Catat Setoran`, `Bagikan Katalog`).
- **Offline-first Clarity:** Show a calm, unobtrusive offline/sync indicator (`Tersimpan di HP` / `Siap offline`) so the owner trusts their records even without signal.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **List** → `@components/list.html` — `list-single`, `list-two-line`, `list-leading-icon`, `list-trailing-action`, `list-interactive`, `list-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
