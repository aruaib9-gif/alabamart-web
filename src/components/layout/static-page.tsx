import { Breadcrumbs, type Crumb } from "@/components/ui/breadcrumbs";

/** Shared shell for the prose pages: help, legal, about. */
export function StaticPage({
  title,
  lead,
  crumbs,
  children,
}: {
  title: string;
  lead?: string;
  crumbs: Crumb[];
  children: React.ReactNode;
}) {
  return (
    <div className="container-page max-w-3xl py-6">
      <Breadcrumbs className="mb-4" items={crumbs} />
      <h1 className="text-2xl font-bold tracking-tight text-fg">{title}</h1>
      {lead && <p className="mt-2 text-base text-fg-muted">{lead}</p>}
      <div className="mt-7 space-y-6 text-sm leading-relaxed text-fg-secondary [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-fg [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
        {children}
      </div>
    </div>
  );
}
