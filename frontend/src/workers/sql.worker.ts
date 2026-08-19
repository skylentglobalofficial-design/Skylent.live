import initSqlJs, { type Database } from "sql.js";

type TableDefinition = {
  columns?: string[];
  rows?: unknown[][];
  rowCount?: number;
};

type DatasetDefinition = { tables?: Record<string, TableDefinition> };
type WorkerMessage =
  | { type: "init"; dataset?: DatasetDefinition }
  | { type: "run"; query: string };

let database: Database | null = null;

function quoteIdentifier(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

function readSchema(): DatasetDefinition {
  if (!database) return { tables: {} };

  const tableResult = database.exec(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  );
  const tableNames = (tableResult[0]?.values || []).map((row) => String(row[0]));
  const tables: Record<string, TableDefinition> = {};

  for (const tableName of tableNames) {
    const columnsResult = database.exec(`PRAGMA table_info(${quoteIdentifier(tableName)})`);
    const columns = (columnsResult[0]?.values || []).map((row) => {
      const name = String(row[1] ?? "");
      const type = String(row[2] ?? "");
      return [name, type].filter(Boolean).join(" ");
    });
    const countResult = database.exec(`SELECT COUNT(*) FROM ${quoteIdentifier(tableName)}`);
    const rowCount = Number(countResult[0]?.values[0]?.[0] || 0);
    tables[tableName] = { columns, rowCount };
  }

  return { tables };
}

async function ensureDatabase(dataset?: DatasetDefinition) {
  if (database) return database;
  const SQL = await initSqlJs({ locateFile: () => "/runtimes/sql.js/sql-wasm.wasm" });
  database = new SQL.Database();
  for (const [name, table] of Object.entries(dataset?.tables || {})) {
    const columns = (table.columns || []).map(String).filter(Boolean);
    if (!columns.length) continue;
    database.run(`CREATE TABLE ${quoteIdentifier(name)} (${columns.join(", ")})`);
    const placeholders = columns.map(() => "?").join(", ");
    const statement = database.prepare(
      `INSERT INTO ${quoteIdentifier(name)} VALUES (${placeholders})`,
    );
    for (const row of table.rows || []) statement.run(row as Parameters<typeof statement.run>[0]);
    statement.free();
  }
  return database;
}

self.onmessage = async (event: MessageEvent<WorkerMessage>) => {
  try {
    if (event.data.type === "init") {
      await ensureDatabase(event.data.dataset);
      self.postMessage({ type: "ready" });
      return;
    }
    const db = await ensureDatabase();
    const result = db.exec(event.data.query);
    const first = result[0];
    self.postMessage({
      type: "result",
      columns: first?.columns || [],
      values: first?.values || [],
      message: first ? `${first.values.length} row(s)` : "Query executed successfully",
      schema: readSchema(),
    });
  } catch (error) {
    self.postMessage({
      type: "error",
      error: error instanceof Error ? error.message : String(error),
    });
  }
};

self.postMessage({ type: "loading" });
