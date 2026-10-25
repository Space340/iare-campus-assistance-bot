import { FileText, Link2 } from "lucide-react";

export type UpdateItem = { title: string; url: string; kind: "pdf" | "page" | "link"; category: string };

export function UpdatesList({ items, compact }: { items: UpdateItem[]; compact?: boolean }) {
  if (!items.length)
    return <p className="p-6 text-center text-sm text-muted-foreground">No updates found right now.</p>;
  return (
    <ul className="divide-y">
      {items.map((u) => (
        <li key={u.url + u.title}>
          <a
            href={u.url}
            target="_blank"
            rel="noreferrer"
            className={`group flex items-start gap-3 transition-colors hover:bg-muted ${compact ? "px-4 py-3" : "px-5 py-4"}`}
          >
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-secondary text-secondary-foreground">
              {u.kind === "pdf" ? <FileText className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-foreground group-hover:text-primary">{u.title}</span>
              <span className="mt-1 inline-flex items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded bg-accent/15 px-1.5 py-0.5 font-medium text-accent-foreground">{u.category}</span>
                {u.kind === "pdf" ? "PDF document" : "Web page"}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
