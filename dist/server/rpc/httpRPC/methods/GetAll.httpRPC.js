import { runMiddlewares, sendJson } from "../../../../utils/http.utils.js";
import HttpRpc from "./index.httpRPC.js";
import { pool } from "../../../db/pool.js";
import { AbortEvent } from "../../../../utils/http-events.utils.js";
export default class GetAll {
    constructor(options) {
        const { tableName, preMiddlewares = [], postMiddlewares = [], joinRef = null } = options;
        const app = HttpRpc.getApp();
        const route = `/api/${tableName}/getAll`;
        if (HttpRpc.isRouteRegistered(route)) {
            console.warn(`[HTTP RPC WARNING]: Route ${route} is already registered.`);
            return;
        }
        app.post(route, async (res, req) => {
            const abort = new AbortEvent(true);
            abort.on(() => {
                console.warn(`[HTTP RPC WARNING]: Request aborted for ${route}.`);
            });
            res.onAborted(() => {
                abort.trigger();
                return;
            });
            void async function () {
                const preMW = await runMiddlewares({ res, req, middlewares: preMiddlewares });
                if (!preMW)
                    return;
                try {
                    let query = '';
                    if (Array.isArray(joinRef) && joinRef.length > 0) {
                        const selectedFields = [`${tableName}.*`];
                        const joinClauses = [];
                        joinRef.forEach(({ table, localKey, forgienKey, alias, column }) => {
                            const joinedColumn = column ?? "name";
                            selectedFields.push(`${table}.${joinedColumn} as ${alias}`);
                            joinClauses.push(`LEFT JOIN ${table} ON ${tableName}.${localKey} = ${table}.${forgienKey}`);
                        });
                        query = `SELECT ${selectedFields.join(', ')} FROM ${tableName} ${joinClauses.join('\n')}`;
                    }
                    else {
                        query = `SELECT * FROM ${tableName}`;
                    }
                    ;
                    const result = await pool.query(query);
                    if (result.rows.length === 0) {
                        sendJson({ res, data: { error: { code: "NOT_FOUND", message: "Not found" } }, status: "404 Not Found" });
                        return;
                    }
                    const postMW = await runMiddlewares({ res, req, middlewares: postMiddlewares });
                    if (!postMW)
                        return;
                    sendJson({ res, data: result.rows, status: "200 OK" });
                }
                catch (err) {
                    const message = err instanceof Error ? err.message : String(err);
                    console.error(`[HTTP RPC ERROR] GetAll failed: ${err}`);
                    sendJson({
                        res, data: { error: { code: "DB_ERROR", message: "Database error during getAll" }, detail: message },
                        status: "500 Internal Server Error"
                    });
                }
            }();
        });
    }
}
//# sourceMappingURL=GetAll.httpRPC.js.map