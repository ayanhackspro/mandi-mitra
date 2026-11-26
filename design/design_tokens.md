# Design tokens (reference for builders)

Paste into the app's global stylesheet when implementing.

```css
:root {
  --khet: #EDF0E8;
  --parchi: #FFFFFF;
  --board: #123D2E;
  --soya: #F2B705;
  --hara: #1F7A45;
  --laal: #B3261E;
  --ink: #1B2B23;
  --mitti: #56605A;
  --chalk: #F4F6EF;
  --rekha: #C9D0C4;

  --r-slip: 2px; --r-board: 6px; --r-btn: 14px; --r-sheet: 24px;

  --font-ui: "Anek Devanagari", "Noto Sans Devanagari", system-ui, sans-serif;
  --font-advice: "Noto Serif Devanagari", Georgia, serif;

  --num-xl: clamp(3.5rem, 12vw, 4.5rem);
  --num-l: clamp(2rem, 7vw, 2.5rem);
  --title: clamp(1.5rem, 5vw, 1.75rem);
  --body: 1.125rem;
  --meta: 0.9375rem;

  --tap: 56px;
}
```

## Tailwind v4 mapping + base rules

```css
@import "tailwindcss";
@import "./tokens.css";

@theme inline {
  --color-khet: var(--khet);
  --color-parchi: var(--parchi);
  --color-board: var(--board);
  --color-soya: var(--soya);
  --color-hara: var(--hara);
  --color-laal: var(--laal);
  --color-ink: var(--ink);
  --color-mitti: var(--mitti);
  --color-chalk: var(--chalk);
  --color-rekha: var(--rekha);
  --font-sans: var(--font-ui);
  --font-serif: var(--font-advice);
}

html { background: var(--khet); color: var(--ink); font-family: var(--font-ui); font-size: 16px; }
body { font-size: var(--body); line-height: 1.5; -webkit-text-size-adjust: 100%; }
.num { font-stretch: 75%; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1.15; }
:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; box-shadow: 0 0 0 6px var(--soya); }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
```
