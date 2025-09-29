import fs from "fs";
import path from "path";
import { pool } from "../src/server/db/pool.js";

async function runMigrations() {
	const files = fs.readdirSync(path.resolve('./src/migrations'))
		.filter((f) => f.endsWith('.sql')).sort();

	for (const file of files) {
		const sql = fs.readFileSync(path.resolve("./src/migrations", file), "utf8");
		console.log(`Running migrations ${file}`);
		await pool.query(sql);
	}
	console.log("All migrations completed");
	process.exit(0);
}

runMigrations();
