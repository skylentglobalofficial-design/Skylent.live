import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import Editor from "@monaco-editor/react";
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, Clock3, Code2, Database, FlaskConical, Loader2, Play, Square, Table2, Terminal, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useSubmitVirtualLabAttempt, useVirtualLab, useVirtualLabs, type VirtualLab } from "@/hooks/useVirtualLabs";

type RunResult = { output: string; error: string | null; columns?: string[]; values?: unknown[][] };

function languageLabel(language: VirtualLab["language"]) { return language === "PYTHON" ? "Python" : "SQL"; }

function evaluateChecks(lab: VirtualLab, result: RunResult) {
  const checks = lab.visibleChecks || [];
  if (!checks.length || result.error) return { score: result.error ? 0 : null, passed: !result.error };
  const passed = checks.filter((check) => {
    if (check.type === "contains") return result.output.includes(String(check.value || ""));
    if (check.type === "rows") return (result.values?.length || 0) === Number(check.count);
    return false;
  }).length;
  const score = Math.round((passed / checks.length) * 100);
  return { score, passed: score === 100 };
}

export default function VirtualLabs() {
  const { slug } = useParams<{ slug?: string }>();
  return slug ? <VirtualLabWorkspace slug={slug} /> : <VirtualLabCatalog />;
}

function VirtualLabCatalog() {
  const { data: labs = [], isLoading, isError } = useVirtualLabs();
  return (
    <main className="min-h-full bg-background p-4 sm:p-6 lg:p-8"><div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><div className="mb-3 flex items-center gap-2 text-primary"><FlaskConical className="size-5" /><span className="text-xs font-semibold uppercase tracking-[0.18em]">Practical learning</span></div><h1 className="text-3xl font-semibold tracking-tight">Virtual Labs</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Run Python and SQL exercises in Skylent’s own browser workspace. Your code stays in the lab and never reaches the production database.</p></div><Button asChild variant="outline"><Link to="/lms/programs">View my programs</Link></Button></header>
      {isLoading ? <div className="flex min-h-48 items-center justify-center rounded-2xl border bg-card"><Loader2 className="size-6 animate-spin text-primary" /></div> : isError ? <Card><CardContent className="flex min-h-48 items-center justify-center text-sm text-muted-foreground">Virtual labs could not be loaded right now.</CardContent></Card> : labs.length === 0 ? <Card><CardContent className="flex min-h-64 flex-col items-center justify-center gap-4 text-center"><FlaskConical className="size-10 text-muted-foreground" /><div><h2 className="text-lg font-semibold">No published labs yet</h2><p className="mt-1 text-sm text-muted-foreground">Your instructor’s published Python and SQL labs will appear here.</p></div></CardContent></Card> : <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{labs.map((lab) => <LabCard key={lab.id} lab={lab} />)}</div>}
    </div></main>
  );
}

function LabCard({ lab }: { lab: VirtualLab }) {
  return <Card className="overflow-hidden transition-shadow hover:shadow-lg"><CardContent className="p-6"><div className="flex items-start justify-between gap-4"><span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Code2 className="size-5" /></span><Badge variant="outline">{languageLabel(lab.language)}</Badge></div><p className="mt-5 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">{lab.difficulty}</p><h2 className="mt-2 text-lg font-semibold">{lab.title}</h2><p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{lab.description || lab.instructions}</p><div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5" /> Browser runtime</span>{lab.latestAttempt?.passed ? <span className="inline-flex items-center gap-1.5 text-emerald-600"><CheckCircle2 className="size-3.5" /> Completed</span> : null}</div><Button asChild className="mt-6 w-full"><Link to={`/lms/virtual-labs/${lab.slug}`}>Open lab <ArrowRight className="size-4" /></Link></Button></CardContent></Card>;
}

function VirtualLabWorkspace({ slug }: { slug: string }) {
  const navigate = useNavigate();
  const { data: lab, isLoading, isError } = useVirtualLab(slug);
  const submitAttempt = useSubmitVirtualLabAttempt(lab?.id);
  const [code, setCode] = useState("");
  const [result, setResult] = useState<RunResult>({ output: "", error: null });
  const [hasExecuted, setHasExecuted] = useState(false);
  const [running, setRunning] = useState(false);
  const [ready, setReady] = useState(false);
  const [sqlDataset, setSqlDataset] = useState<VirtualLab["datasetDefinition"]>(lab?.datasetDefinition);
  const workerRef = useRef<Worker | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedAtRef = useRef(0);
  const readyRef = useRef(false);
  const activeRunRef = useRef<{ code: string; submitted: boolean } | null>(null);
  const storageKey = `skylent-virtual-lab:${slug}`;
  const labId = lab?.id;
  const starterCode = lab?.starterCode;

  useEffect(() => {
    if (!labId || starterCode == null) return;
    const saved = localStorage.getItem(storageKey);
    const timer = setTimeout(() => {
      setCode(saved ?? starterCode);
      setResult({ output: "", error: null });
      setHasExecuted(false);
      setSqlDataset(lab?.datasetDefinition);
    }, 0);
    return () => clearTimeout(timer);
  }, [labId, starterCode, storageKey, lab?.datasetDefinition]);
  useEffect(() => () => { workerRef.current?.terminate(); if (timeoutRef.current) clearTimeout(timeoutRef.current); readyRef.current = false; }, []);
  const editorLanguage = lab?.language === "PYTHON" ? "python" : "sql";
  const checkSummary = useMemo(() => lab && evaluateChecks(lab, result), [lab, result]);

  const clearExecutionTimeout = () => {
    if (!timeoutRef.current) return;
    clearTimeout(timeoutRef.current);
    timeoutRef.current = null;
  };

  const stop = () => {
    workerRef.current?.terminate();
    workerRef.current = null;
    clearExecutionTimeout();
    readyRef.current = false;
    activeRunRef.current = null;
    setRunning(false);
    setReady(false);
    setResult((current) => ({ ...current, error: "Execution stopped." }));
  };

  const run = async (submitted = false) => {
    if (!lab || !code.trim()) return;
    if (running) stop();
    localStorage.setItem(storageKey, code); setRunning(true); setResult({ output: "Running…", error: null }); startedAtRef.current = performance.now();
    activeRunRef.current = { code, submitted };
    let worker = workerRef.current;
    const reuseSqlWorker = lab.language === "SQL" && worker && readyRef.current;

    if (!reuseSqlWorker) {
      worker = lab.language === "PYTHON" ? new Worker(new URL("../../workers/python.worker.ts", import.meta.url), { type: "module" }) : new Worker(new URL("../../workers/sql.worker.ts", import.meta.url), { type: "module" });
      workerRef.current = worker;
      readyRef.current = false;
    }

    if (!worker) return;
    worker.onmessage = async (event: MessageEvent<Record<string, unknown>>) => {
      const data = event.data;
      if (data.type === "loading") return;
      if (data.type === "ready") { readyRef.current = true; setReady(true); worker.postMessage(lab.language === "PYTHON" ? { type: "run", code } : { type: "run", query: code }); return; }
      const request = activeRunRef.current;
      if (!request) return;
      const durationMs = Math.round(performance.now() - startedAtRef.current); clearExecutionTimeout();
      const keepSqlWorker = lab.language === "SQL" && readyRef.current;
      setRunning(false); setReady(keepSqlWorker);
      if (!keepSqlWorker) { readyRef.current = false; worker.terminate(); workerRef.current = null; }
      const next: RunResult = data.type === "error" ? { output: "", error: String(data.error || "Runtime error") } : { output: lab.language === "SQL" ? String(data.message || "") : String(data.output || ""), error: data.error ? String(data.error) : null, columns: data.columns as string[] | undefined, values: data.values as unknown[][] | undefined };
      if (lab.language === "SQL" && data.schema) setSqlDataset(data.schema as VirtualLab["datasetDefinition"]);
      setResult(next); setHasExecuted(true); const checks = evaluateChecks(lab, next);
      activeRunRef.current = null;
      try { await submitAttempt.mutateAsync({ sourceCode: request.code, engine: "browser", status: next.error ? "FAILED" : request.submitted ? "SUBMITTED" : "COMPLETED", output: next.output, error: next.error, score: checks.score, passed: checks.passed, durationMs, submitted: request.submitted }); } catch { toast.error("The run completed, but the attempt could not be saved."); }
      if (!next.error) toast.success(request.submitted ? (checks.passed ? "Lab submitted successfully" : "Submission saved — keep practicing") : "Code ran successfully");
    };
    worker.onerror = () => { clearExecutionTimeout(); readyRef.current = false; activeRunRef.current = null; setRunning(false); setReady(false); worker.terminate(); workerRef.current = null; setHasExecuted(true); setResult({ output: "", error: "The browser runtime could not start." }); };
    timeoutRef.current = setTimeout(() => { timeoutRef.current = null; readyRef.current = false; activeRunRef.current = null; worker.terminate(); workerRef.current = null; setRunning(false); setReady(false); setHasExecuted(true); setResult({ output: "", error: "Execution timed out after 15 seconds." }); }, 15_000);
    worker.postMessage(reuseSqlWorker ? { type: "run", query: code } : lab.language === "PYTHON" ? { type: "init" } : { type: "init", dataset: lab.datasetDefinition });
  };

  if (isLoading) return <div className="flex min-h-full items-center justify-center"><Loader2 className="size-6 animate-spin text-primary" /></div>;
  if (isError || !lab) return <div className="p-8 text-center text-sm text-muted-foreground">This lab is unavailable.</div>;
  return (
    <main className="min-h-full bg-background p-3 sm:p-5 lg:p-7">
      <div className="mx-auto max-w-[1500px] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate("/lms/virtual-labs")}>
            <ArrowLeft className="size-4" /> All labs
          </Button>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{languageLabel(lab.language)}</Badge>
            <Badge variant="secondary">{lab.difficulty}</Badge>
          </div>
        </div>
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/20 px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Code2 className="size-4 text-primary" /> Code workspace
              <span className="text-xs font-normal text-muted-foreground">{ready ? "Runtime ready" : "Loads on Run"}</span>
            </div>
            <div className="flex gap-2">
              {running ? (
                <Button size="sm" variant="destructive" onClick={stop}><Square className="size-3.5" /> Stop</Button>
              ) : (
                <Button size="sm" onClick={() => void run(false)}><Play className="size-3.5" /> Run</Button>
              )}
              <Button size="sm" variant="secondary" disabled={running} onClick={() => void run(true)}>Submit</Button>
            </div>
          </div>
          <div className={lab.language === "SQL" ? "grid lg:grid-cols-[minmax(0,1fr)_280px]" : undefined}>
            <Editor
              height="360px"
              language={editorLanguage}
              theme="vs-dark"
              value={code}
              onChange={(value) => {
                const next = value || "";
                setCode(next);
                localStorage.setItem(storageKey, next);
              }}
              options={{ minimap: { enabled: false }, fontSize: 14, padding: { top: 16 }, wordWrap: "on", automaticLayout: true, tabSize: 2 }}
            />
            {lab.language === "SQL" && <SqlSchemaPanel dataset={sqlDataset} />}
          </div>
          <div className="border-t bg-zinc-950 text-zinc-100">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <span className="flex items-center gap-2"><Terminal className="size-3.5" /> Output</span>
              {checkSummary?.score != null && <span className={checkSummary.passed ? "text-emerald-400" : "text-amber-400"}>{checkSummary.score}% checks passed</span>}
            </div>
            {result.error ? (
              <pre className="min-h-28 whitespace-pre-wrap p-4 text-sm text-red-300"><XCircle className="mr-2 inline size-4" />{result.error}</pre>
            ) : result.values && result.columns && result.columns.length > 0 ? (
              <SqlResult columns={result.columns} values={result.values} />
            ) : (
              <pre className="min-h-28 whitespace-pre-wrap p-4 text-sm text-zinc-200">{result.output || (hasExecuted ? "Program finished without output." : "Run your code to see the result here.")}</pre>
            )}
          </div>
        </Card>
      </div>
    </main>
  );
}

function SqlResult({ columns, values }: { columns: string[]; values: unknown[][] }) {
  return (
    <div className="max-h-64 overflow-auto p-3">
      {columns.length > 0 ? (
        <table className="w-full text-left text-xs">
          <thead>
            <tr>
              {columns.map((column) => <th key={column} className="border-b border-white/10 px-2 py-2 font-semibold text-zinc-400">{column}</th>)}
            </tr>
          </thead>
          <tbody>
            {values.map((row, index) => <tr key={index}>{row.map((value, cellIndex) => <td key={cellIndex} className="border-b border-white/5 px-2 py-2 text-zinc-200">{String(value ?? "NULL")}</td>)}</tr>)}
          </tbody>
        </table>
      ) : null}
      {values.length === 0 && <p className="pt-2 text-sm text-zinc-400">No rows returned.</p>}
    </div>
  );
}

function SqlSchemaPanel({ dataset }: { dataset: VirtualLab["datasetDefinition"] }) {
  const tables = Object.entries(dataset?.tables || {});

  return (
    <aside className="border-t border-white/10 bg-zinc-950/70 p-4 text-zinc-100 lg:border-l lg:border-t-0" aria-label="SQL database schema">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-300">
          <Database className="size-3.5 text-primary" /> Available tables
        </h2>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-zinc-400">{tables.length}</span>
      </div>
      <p className="mt-1 text-[11px] leading-4 text-zinc-500">Tables created during this session appear here. Reset starts a fresh database.</p>
      {tables.length === 0 ? (
        <p className="mt-4 text-xs leading-5 text-zinc-500">No tables were provided for this lab.</p>
      ) : (
        <div className="mt-4 space-y-3 lg:max-h-[470px] lg:overflow-y-auto lg:pr-1">
          {tables.map(([tableName, table]) => (
            <details key={tableName} className="group rounded-lg border border-white/10 bg-white/[0.03]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-3 text-sm font-semibold text-zinc-100 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2">
                  <Table2 className="size-3.5 text-primary" />
                  <code>{tableName}</code>
                </span>
                <ChevronDown className="size-4 text-zinc-500 transition-transform group-open:rotate-180" />
              </summary>
              <div className="border-t border-white/10 px-3 pb-3 pt-2">
                <div className="space-y-1.5">
                  {(table.columns || []).map((column) => (
                    <div key={column} className="rounded bg-black/20 px-2 py-1 font-mono text-[11px] text-zinc-400">
                      {column}
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-zinc-500">{table.rowCount ?? table.rows?.length ?? 0} rows</p>
              </div>
            </details>
          ))}
        </div>
      )}
    </aside>
  );
}
