import dotenv from "dotenv";
dotenv.config();

import uWS from "uWebSockets.js";
import HttpRpc from "../../src/server/rpc/httpRPC/methods/index.httpRPC.js";
import GetAll from "../../src/server/rpc/httpRPC/methods/GetAll.httpRPC.js";
import GetSingle from "../../src/server/rpc/httpRPC/methods/GetSingle.httpRPC.js";
import Update from "../../src/server/rpc/httpRPC/methods/Update.httpRPC.js";
import Create from "../../src/server/rpc/httpRPC/methods/Create.httpRPC.js";
import Delete from "../../src/server/rpc/httpRPC/methods/Delete.httpRPC.js";

import { runMigrations } from "./migrations/mock-migtration.integrationTest.js"

const app = uWS.App();

import pg from "pg";
const { Pool } = pg;

const pool = new Pool({
	user: process.env.MOCK_DB_USER,
	password: process.env.MOCK_DB_PASSWORD,
	host: process.env.MOCK_DB_HOST,
	port: Number(process.env.MOCK_DB_PORT),
	database: process.env.MOCK_DB_NAME,
});

async function connectToDB(): Promise<void> {
	try {
		const connect = await pool.connect();
		console.log("Connected to database successfully.");
	} catch (err) {
		console.error("[DATABASE ERROR]: failed to connect to database.");
		console.error(err);
	}
}

export { pool };
await connectToDB();
await runMigrations();

new HttpRpc(app);
new GetAll({ tableName: "users" });
new GetSingle({ tableName: "users", idField: "username" });
new Create({ tableName: "users" });
new Update({ tableName: "users", idField: "username" });
new Delete({ tableName: "users", idField: "username" });

function fail() {
	console.log(
		`-------------
|            |
|  ❌ FAILED |
|	     |
-------------`
	);
}
function success() {
	console.log(`-------------
|            |
| ✅ Success |
|	     |
-------------`
	)
}


void (async function() {
	try {
		// CREATE
		const createRes = await fetch("http://localhost:5050/api/users/create", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				username: "test",
				email: "test_integration@gmail.com",
				password_hash: "test123"
			}),
		});
		if (!createRes.ok) throw new Error("CREATE request failed");
		await createRes.json();
		success();
	} catch {
		fail();
	}

	try {
		// UPDATE
		const updateRes = await fetch("http://localhost:5050/api/users/update", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				username: "test",
				email: "updated_test@gmail.com",
			}),
		});
		if (!updateRes.ok) throw new Error("UPDATE request failed");
		await updateRes.json();
		success();
	} catch {
		fail();
	}

	try {
		// GET SINGLE
		const getSingleRes = await fetch("http://localhost:5050/api/users/getSingle", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				username: "test",
			}),
		});
		const getSingleDataRaw = await getSingleRes.json();
		const getSingleData: Record<string, any> = Object.assign({}, getSingleDataRaw);

		// Now it’s safe to access
		console.log(`Get Single: \n Name: ${getSingleData.username} \n email: ${getSingleData.email}`);
		success();

	} catch {
		fail();
	}
	// DELETE 
	try {
		const deleteRes = await fetch("http://localhost:5050/api/users/delete", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				username: "test"
			})
		});
		if (!deleteRes.ok) throw new Error("Delete request failed");
		await deleteRes.json();
		success();
	} catch {
		fail();
	}
	try {
		// GET ALL
		const getAllRes = await fetch("http://localhost:5050/api/users/getAll", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
		});
		if (!getAllRes.ok) throw new Error("GET ALL request failed");
		const getAllData = await getAllRes.json();
		if (!Array.isArray(getAllData) || getAllData.length === 0) throw new Error("GET ALL returned empty array");
		success();
	} catch {
		fail();
	}
	process.exit(0);
})();

const PORT = 5050;
app.listen(PORT, (token) => {
	if (token) {
		console.log("Server running on port:" + PORT);
	}
	else {
		console.error("Failed to connect to server");
	}
});

