import pg from "pg";
import dotenv from "dotenv";
dotenv.config();
const { Pool } = pg;
const pool = new Pool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
});
async function connectToDB() {
    try {
        const connect = await pool.connect();
        console.log("Connected to database successfully.");
    }
    catch (err) {
        console.error("[DATABASE ERROR]: failed to connect to database.");
        console.error(err);
    }
}
export { pool, connectToDB };
//# sourceMappingURL=pool.js.map