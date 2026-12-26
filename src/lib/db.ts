import dns from "node:dns";
import { Pool } from "pg";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not defined");
}

const connectionUrl = new URL(process.env.DATABASE_URL);
const endpoint = connectionUrl.hostname.split(".")[0];

let poolPromise: Promise<Pool> | undefined;

function getPool(): Promise<Pool> {
  if (!poolPromise) {
    poolPromise = dns.promises.resolve4(connectionUrl.hostname).then((addresses) => {
      if (!addresses.length) {
        throw new Error(`No IPv4 address found for ${connectionUrl.hostname}`);
      }

      return new Pool({
        host: addresses[0],
        port: Number(connectionUrl.port || 5432),
        database: connectionUrl.pathname.replace(/^\//, ""),
        user: decodeURIComponent(connectionUrl.username),
        password: decodeURIComponent(connectionUrl.password),
        // Netlify migration requires verified TLS against the original DNS name even
        // when the socket uses a resolved IPv4 address. Preserve the existing
        // Vercel behavior until its separate migration/security review.
        ssl:
          process.env.TRUSTED_IP_PROVIDER === "netlify" && process.env.VERCEL !== "1"
            ? { rejectUnauthorized: true, servername: connectionUrl.hostname }
            : { rejectUnauthorized: false },
        options: `endpoint=${endpoint}`,
        max: 5,
        idleTimeoutMillis: 20000,
        connectionTimeoutMillis: 30000,
      });
    });
  }

  return poolPromise;
}

export const query = async <
  T extends Record<string, unknown> = Record<string, unknown>
>(
  text: string,
  params: unknown[] = []
) => {
  const pool = await getPool();
  return pool.query<T>(text, params);
};

/**
 * Execute multiple database operations in one transaction.
 * All operations commit together or roll back together.
 */
export async function withTransaction<T>(
  callback: (client: import("pg").PoolClient) => Promise<T>
): Promise<T> {
  const pool = await getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await callback(client);

    await client.query("COMMIT");

    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Transaction rollback failed:", rollbackError);
    }

    throw error;
  } finally {
    client.release();
  }
}
