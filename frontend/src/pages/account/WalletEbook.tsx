import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { ArrowLeft, BookOpen } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

type Chapter = { heading: string; body: string };
type Ebook = {
  title: string;
  subtitle?: string;
  author?: string;
  pages?: string;
  chapters: Chapter[];
};

export default function WalletEbookPage() {
  const [book, setBook] = useState<Ebook | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/wallet/ebook");
        setBook(data);
      } catch (error: any) {
        toast.error(error?.response?.data?.message || "Unlock the ebook from your wallet first");
      }
    })();
  }, []);

  if (!book) {
    return <p className="p-8 text-sm text-muted-foreground">Loading ebook…</p>;
  }

  const chapter = book.chapters[active];

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
        <Link to="/dashboard">
          <ArrowLeft className="mr-1 h-4 w-4" /> Dashboard
        </Link>
      </Button>
      <div className="mt-3 flex items-start gap-3">
        <span className="grid size-11 place-items-center rounded-xl bg-[#ff6545]/15">
          <BookOpen className="h-5 w-5 text-[#ff6545]" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{book.title}</h1>
          <p className="text-sm text-muted-foreground">{book.subtitle}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {book.author} · {book.pages}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[260px_1fr]">
        <aside className="h-fit rounded-2xl border bg-card p-3">
          <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-[#ff6545]">
            Contents
          </p>
          <nav className="space-y-1">
            {book.chapters.map((item, index) => (
              <button
                key={item.heading}
                type="button"
                onClick={() => setActive(index)}
                className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                  index === active
                    ? "bg-[#ff6545]/15 font-medium text-foreground"
                    : "text-muted-foreground hover:bg-muted/50"
                }`}
              >
                {item.heading}
              </button>
            ))}
          </nav>
        </aside>
        <article className="rounded-2xl border bg-card p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#ff6545]">
            Chapter {active + 1} of {book.chapters.length}
          </p>
          <h2 className="mt-2 text-xl font-semibold">{chapter.heading}</h2>
          <p className="mt-4 max-w-prose text-sm leading-7 text-muted-foreground">{chapter.body}</p>
          <div className="mt-8 flex gap-2">
            <Button
              variant="outline"
              disabled={active === 0}
              onClick={() => setActive((n) => Math.max(0, n - 1))}
            >
              Previous
            </Button>
            <Button
              className="bg-[#ff6545] hover:bg-[#ed5638]"
              disabled={active === book.chapters.length - 1}
              onClick={() => setActive((n) => Math.min(book.chapters.length - 1, n + 1))}
            >
              Next chapter
            </Button>
          </div>
        </article>
      </div>
    </div>
  );
}
