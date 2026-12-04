import Link from "next/link";
import { signOut } from "@/server/actions";
import { BackIcon, CalendarIcon, GuideIcon, HomeIcon, LeafIcon, PlusIcon, ScaleIcon } from "./icons";

type Tab = "home" | "log" | "history" | "compost" | "guide";

const TABS: { key: Tab; href: string; label: string; Icon: typeof HomeIcon }[] = [
  { key: "home", href: "/", label: "Home", Icon: HomeIcon },
  { key: "log", href: "/log", label: "Log", Icon: PlusIcon },
  { key: "history", href: "/history", label: "History", Icon: CalendarIcon },
  { key: "compost", href: "/diversion", label: "Compost", Icon: LeafIcon },
  { key: "guide", href: "/sop", label: "Guide", Icon: GuideIcon },
];

/** Phone layout: header, scrolling body, bottom tab bar (mockups 02–06, 11). */
export function PhoneShell({
  title,
  subtitle,
  eyebrow,
  back,
  tab,
  headerRight,
  children,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  back?: string;
  tab?: Tab;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh justify-center bg-frame sm:py-6">
      <div className="flex min-h-dvh w-full max-w-[430px] flex-col bg-canvas sm:min-h-[calc(100dvh-3rem)] sm:rounded-3xl sm:shadow-sm">
        <header className="flex items-center gap-1.5 border-b border-line bg-white px-3 py-3.5 sm:rounded-t-3xl">
          {back ? (
            <Link href={back} aria-label="Back" className="flex size-11 items-center justify-center text-ink">
              <BackIcon />
            </Link>
          ) : (
            <span className="w-2" />
          )}
          <div className="min-w-0 flex-1">
            {eyebrow && <div className="text-xs font-medium text-muted">{eyebrow}</div>}
            <h1 className="truncate font-display text-lg font-semibold">{title}</h1>
            {subtitle && <div className="truncate text-[13px] text-muted">{subtitle}</div>}
          </div>
          {headerRight}
        </header>
        <main className="flex flex-1 flex-col gap-4 px-5 py-4">{children}</main>
        {tab && (
          <nav
            aria-label="Main"
            className="sticky bottom-0 grid h-[72px] grid-cols-5 border-t border-line bg-white text-[11px] font-semibold sm:rounded-b-3xl"
          >
            {TABS.map(({ key, href, label, Icon }) => (
              <Link
                key={key}
                href={href}
                aria-current={key === tab ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 ${key === tab ? "text-brand" : "text-muted"}`}
              >
                <Icon />
                {label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}

type DeskTab = "cohort" | "schools" | "export" | "users" | "guide";

/** Laptop layout for coordinators and programme leads (mockups 07–10, 12). */
export function DesktopShell({
  active,
  isLead,
  crumbs,
  children,
}: {
  active: DeskTab;
  isLead: boolean;
  crumbs?: { label: string; href?: string }[];
  children: React.ReactNode;
}) {
  const links: { key: DeskTab; href: string; label: string; leadOnly?: boolean }[] = [
    { key: "cohort", href: "/dashboard", label: "Cohort overview", leadOnly: true },
    { key: "schools", href: "/schools", label: "Schools" },
    { key: "export", href: "/export", label: "Export" },
    { key: "users", href: "/admin/users", label: "Users", leadOnly: true },
    { key: "guide", href: "/sop", label: "Weighing guide" },
  ];
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
          <Link href="/" className="flex items-center gap-2.5 text-ink no-underline">
            <span className="flex size-9 items-center justify-center rounded-[10px] bg-brand text-white">
              <ScaleIcon size={20} />
            </span>
            <span className="font-display text-lg font-semibold">Sisa Kantin</span>
          </Link>
          <nav aria-label="Main" className="flex flex-1 flex-wrap gap-1 text-sm font-semibold">
            {links
              .filter((l) => isLead || !l.leadOnly)
              .map((l) => (
                <Link
                  key={l.key}
                  href={l.href}
                  aria-current={l.key === active ? "page" : undefined}
                  className={`rounded-lg px-3 py-2 ${l.key === active ? "bg-brand-soft text-brand" : "text-muted-2 hover:bg-canvas"}`}
                >
                  {l.label}
                </Link>
              ))}
          </nav>
          <form action={signOut}>
            <button className="text-sm font-semibold text-muted hover:text-ink">Sign out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-6">
        {crumbs && (
          <div className="mb-2 text-sm text-muted">
            {crumbs.map((c, i) => (
              <span key={i}>
                {i > 0 && " › "}
                {c.href ? <Link href={c.href}>{c.label}</Link> : c.label}
              </span>
            ))}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
