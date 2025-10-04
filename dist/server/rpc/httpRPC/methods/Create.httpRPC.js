import { readJsonBody, runMiddlewares, sendJson } from "../../../../utils/http.utils.js";
import HttpRpc from "./index.httpRPC.js";
import { pool } from "../../../db/pool.js";
import { AbortEvent } from "../../../../utils/http-events.utils.js";
export default class Create {
    constructor(options) {
        const { tableName, preMiddlewares = [], postMiddlewares = [], identifier = null } = options;
        const app = HttpRpc.getApp();
        const route = `/api/${tableName}/create`;
        if (HttpRpc.isRouteRegistered(route)) {
            console.warn(`[HTTP RPC WARNING]: Route ${route} is already registered.`);
            return;
        }
        app.post(route, (res, req) => {
            const abort = new AbortEvent(true);
            abort.on(() => {
                console.warn(`Request aborted for ${route}`);
            });
            res.onAborted(() => {
                abort.trigger();
                return;
            });
            void (async function () {
                try {
                    const body = await readJsonBody(res);
                    if (!body || Object.keys(body).length === 0) {
                        sendJson({ res, data: { error: { code: "INVALID_JSON", message: "Invalid JSON" } }, status: "400 Bad Request" });
                        return;
                    }
                    const preMW = await runMiddlewares({ res, req, middlewares: preMiddlewares });
                    if (!preMW)
                        return;
                    const client = await pool.connect();
                    try {
                        await client.query("BEGIN");
                        let newIdentifier = null;
                        if (identifier) {
                            const { rows } = await client.query(`UPDATE counters SET value = value + 1 WHERE name = $1 RETURNING value`, [identifier]);
                            newIdentifier = rows[0]?.value ?? null;
                        }
                        const keys = Object.keys(body);
                        const values = Object.values(body);
                        if (newIdentifier !== null) {
                            keys.push("identifier");
                            values.push(newIdentifier);
                        }
                        const columns = keys.join(", ");
                        const placeholders = keys.map((_, i) => `$${i + 1}`).join(", ");
                        const result = await client.query(`INSERT INTO ${tableName} (${columns}) VALUES (${placeholders}) RETURNING *`, values);
                        await client.query("COMMIT");
                        const row = await result.rows[0];
                        const postMW = await runMiddlewares({ res, req, middlewares: postMiddlewares });
                        if (!postMW)
                            return;
                        sendJson({ res, data: row, status: "201 Created" });
                    }
                    catch (err) {
                        await client.query("ROLLBACK");
                        sendJson({ res, data: { error: { code: "DB_ERROR", message: "Database error during insert" } }, status: "500 Internal Server Error" });
                        console.error(`[HTTP RPC ERROR]: Error during insert: ${err}`);
                        return;
                    }
                    finally {
                        client.release();
                    }
                }
                catch (err) {
                    sendJson({ res, data: { error: { code: "DB_ERROR", message: "Database error during insert" } }, status: "500 Internal Server Error" });
                    console.error(`[HTTP RPC ERROR]: Create Error at ${route}: ${err}`);
                    return;
                }
            })();
        });
    }
}
//# sourceMappingURL=Create.httpRPC.js.map