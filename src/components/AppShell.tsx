import { Link, useRouterState } from "@tanstack/react-router";
import { Bot, Radio, Activity, GraduationCap, ExternalLink } from "lucide-react";
import type { ReactNode } from "react";

const NAV = [
  { to: "/", label: "AI Assistant", icon: Bot },
  { to: "/updates", label: "Live Updates", icon: Radio },
  { to: "/crawler", label: "Site Crawler", icon: Activity },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-5">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-sidebar-accent-foreground">IARE Campus</p>
            <p className="text-xs opacity-70">Assistant Console</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = path === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-sidebar-primary" : ""}`} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="m-3 rounded-lg border border-sidebar-border p-4 text-xs">
          <div className="mb-1 flex items-center gap-2 font-medium text-sidebar-accent-foreground">
            <span className="h-2 w-2 animate-pulse rounded-full bg-success" /> Connected to iare.ac.in
          </div>
          <p className="opacity-70">Answers draw on live pages from the official website.</p>
          <a
            href="https://www.iare.ac.in/"
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-sidebar-primary hover:underline"
          >
            Visit website <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-1 overflow-x-auto border-b bg-card px-3 py-2 md:hidden">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={`flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm ${
                path === to ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </Link>
          ))}
        </header>
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b bg-card px-6 py-5 lg:px-8">
      <div>
        <h1 className="text-xl font-semibold text-foreground lg:text-2xl">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {actions}
    </div>
  );
}
