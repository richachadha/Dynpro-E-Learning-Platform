import type { PoolClient, QueryResult } from "pg";

export async function withClient<T>(
  client: PoolClient,
  fn: (c: PoolClient) => Promise<T>
): Promise<T> {
  return fn(client);
}

export async function inTransaction<T>(client: PoolClient, fn: () => Promise<T>): Promise<T> {
  await client.query("BEGIN");
  try {
    const result = await fn();
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  }
}

export type DbRow = Record<string, unknown>;
export type DbQueryResult<Row extends DbRow> = QueryResult<Row>;

