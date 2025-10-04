import { pool } from "../server/db/pool.js";

export async function dbQuery<T = any>(sql: string, params: any[] = []): Promise<T[]> {
	const start = Date.now();
	console.log(`THE QUERY!!!!::::: ${sql}, PARAMS: ${params}`)
	try {
		const result = await pool.query(sql, params);
		return result.rows;
	} catch (err) {
		console.error(`[DB ERROR]: ${sql}`, params, err);
		return [];
	} finally {
		const ms = Date.now() - start;
		if (ms > 100) {
			console.warn(`[DB WARNING]: Slow query (${ms}ms) -> ${sql}`);
		}
	}
}
