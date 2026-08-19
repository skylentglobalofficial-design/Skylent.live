import { loadPyodide, type PyodideInterface } from "pyodide";

type RunMessage = { type: "run"; code: string };
type WorkerMessage = RunMessage | { type: "init" };

let pyodide: PyodideInterface | null = null;

async function ensureRuntime() {
  if (pyodide) return pyodide;
  pyodide = await loadPyodide({ indexURL: "/runtimes/pyodide/" });
  return pyodide;
}

async function executeLearnerCode(runtime: PyodideInterface, code: string) {
  // Keep learner variables isolated from the runtime, while capturing output
  // inside Python. This is more reliable than depending on Pyodide's JS stream
  // callbacks, which can be empty in some browser/runtime combinations.
  runtime.globals.set("__skylent_learner_code", code);
  await runtime.runPythonAsync(`
import contextlib
import io
import json
import traceback

__skylent_stdout = io.StringIO()
__skylent_stderr = io.StringIO()
try:
    with contextlib.redirect_stdout(__skylent_stdout), contextlib.redirect_stderr(__skylent_stderr):
        exec(__skylent_learner_code, {})
    __skylent_result = json.dumps({
        "output": __skylent_stdout.getvalue(),
        "error": __skylent_stderr.getvalue(),
    })
except BaseException:
    __skylent_result = json.dumps({
        "output": __skylent_stdout.getvalue(),
        "error": traceback.format_exc(),
    })
`);

  const raw = runtime.globals.get("__skylent_result");
  const serialized = String(raw);
  (raw as { destroy?: () => void } | null)?.destroy?.();
  return JSON.parse(serialized) as { output?: string; error?: string };
}

self.onmessage = async (event: MessageEvent<WorkerMessage>) => {
  try {
    const runtime = await ensureRuntime();
    if (event.data.type === "init") {
      self.postMessage({ type: "ready" });
      return;
    }

    const result = await executeLearnerCode(runtime, event.data.code);
    self.postMessage({
      type: "result",
      output: String(result.output || "").trimEnd(),
      error: result.error ? String(result.error).trimEnd() : null,
    });
  } catch (error) {
    self.postMessage({
      type: "error",
      error: error instanceof Error ? error.message : String(error),
    });
  }
};

self.postMessage({ type: "loading" });
