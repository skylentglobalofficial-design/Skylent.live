import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { ArrowLeft, Copy, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

type Group = { heading: string; prompts: string[] };
type Sheet = {
  title: string;
  subtitle?: string;
  author?: string;
  pages?: string;
  groups: Group[];
};

export default function WalletPromptsPage() {
  const [sheet, setSheet] = useState<Sheet | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/wallet/prompts");
        setSheet(data);
      } catch (error: any) {
        toast.error(error?.response?.data?.message || "Unlock the prompt sheet from your wallet first");
      }
    })();
  }, []);

  if (!sheet) {
    return <p className="p-8 text-sm text-muted-foreground">Loading prompt sheet…</p>;
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
        <Link to="/dashboard">
          <ArrowLeft className="mr-1 h-4 w-4" /> Dashboard
        </Link>
      </Button>
      <div className="mt-3 flex items-start gap-3">
        <span className="grid size-11 place-items-center rounded-xl bg-[#ff6545]/15">
          <Sparkles className="h-5 w-5 text-[#ff6545]" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{sheet.title}</h1>
          <p className="text-sm text-muted-foreground">{sheet.subtitle}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {sheet.author} · {sheet.pages}
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-6">
        {sheet.groups.map((group) => (
          <section key={group.heading} className="rounded-2xl border bg-card p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-[#ff6545]">
              {group.heading}
            </h2>
            <ul className="mt-3 space-y-3">
              {group.prompts.map((prompt) => (
                <li
                  key={prompt}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 p-4"
                >
                  <p className="whitespace-pre-wrap text-sm leading-6">{prompt}</p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="shrink-0"
                    onClick={() => {
                      void navigator.clipboard.writeText(prompt);
                      toast.success("Copied");
                    }}
                  >
                    <Copy className="mr-1 h-3.5 w-3.5" />
                    Copy
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
