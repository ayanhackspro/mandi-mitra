"use client";

import Link from "next/link";
import type { Lang } from "@/lib/schemas";

export type NavTab = "home" | "sell" | "prices" | "check";

interface TabBarProps {
  active: NavTab;
  lang: Lang;
  variant: "mobile" | "desktop";
}

function HomeIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
    </svg>
  );
}

function SellIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 7h16M4 12h10M4 17h13" />
    </svg>
  );
}

function PricesIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 17l6-6 4 4 8-8" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="6" width="18" height="14" rx="2" />
      <circle cx="12" cy="13" r="3" />
    </svg>
  );
}

export function TabBar({ active, lang, variant }: TabBarProps) {
  const items: { id: NavTab; href: string; label: string; icon: React.ReactNode }[] = [
    {
      id: "home",
      href: "/",
      label: lang === "hi" ? "होम" : "Home",
      icon: <HomeIcon />,
    },
    {
      id: "sell",
      href: "/sell",
      label: lang === "hi" ? "बेचें" : "Sell",
      icon: <SellIcon />,
    },
    {
      id: "prices",
      href: "/prices",
      label: lang === "hi" ? "भाव" : "Prices",
      icon: <PricesIcon />,
    },
    {
      id: "check",
      href: "/check",
      label: lang === "hi" ? "माल जाँच" : "Check",
      icon: <CheckIcon />,
    },
  ];

  if (variant === "desktop") {
    return (
      <nav
        aria-label={lang === "hi" ? "मुख्य मेनू" : "Primary navigation"}
        className="hidden min-[960px]:flex items-center gap-1"
      >
        {items.map((item) => {
          const isCurrent = item.id === active;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isCurrent ? "page" : undefined}
              className={`flex min-h-[56px] items-center gap-2 border-b-4 px-3.5 text-[16px] ${
                isCurrent
                  ? "border-soya font-bold text-ink"
                  : "border-transparent font-medium text-mitti hover:text-ink"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav
      aria-label={lang === "hi" ? "मुख्य मेनू" : "Primary navigation"}
      className="fixed right-0 bottom-0 left-0 z-40 grid h-16 grid-cols-4 border-t border-rekha bg-parchi min-[960px]:hidden"
    >
      {items.map((item) => {
        const isCurrent = item.id === active;
        return (
          <Link
            key={item.id}
            href={item.href}
            aria-current={isCurrent ? "page" : undefined}
            className={`flex h-full flex-col items-center justify-center gap-0.5 border-t-4 text-[15px] ${
              isCurrent
                ? "border-soya font-bold text-ink"
                : "border-transparent font-medium text-mitti"
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
