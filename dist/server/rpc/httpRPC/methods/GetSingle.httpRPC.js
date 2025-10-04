import { readJsonBody, runMiddlewares, sendJson } from "../../../../utils/http.utils.js";
import HttpRpc from "./index.httpRPC.js";
import { pool } from "../../../db/pool.js";
import { AbortEvent } from "../../../../utils/http-events.utils.js";
export default class GetSingle {
    constructor(options) {
        const { tableName, preMiddlewares = [], postMiddlewares = [], idField = "id" } = options;
        const app = HttpRpc.getApp();
        const route = `/api/${tableName}/getSingle`;
        if (HttpRpc.isRouteRegistered(route)) {
            console.warn(`[HTTP RPC WARNING]: Route ${route} is already registered.`);
            return;
        }
        app.post(`/api/${tableName}/getSingle`, async (res, req) => {
            const abort = new AbortEvent(true);
            abort.on(() => {
                console.warn(`[HTTP RPC WARNING]: Request aborted for ${route}`);
            });
            res.onAborted(() => {
                abort.trigger();
                return;
            });
            void (async function () {
                try {
                    const body = await readJsonBody(res);
                    if (!(idField in body)) {
                        sendJson({
                            res,
                            data: { error: { code: "MISSING_FIELD", message: `Missing field '${idField}'` } },
                            status: "400 Bad Request"
                        });
                        return;
                    }
                    const value = body[idField];
                    const preMW = await runMiddlewares({ res, req, middlewares: preMiddlewares });
                    if (!preMW)
                        return;
                    try {
                        const result = await pool.query(`Select * From ${tableName} Where ${idField} = $1`, [value]);
                        if (result.rowCount === 0) {
                            sendJson({ res, data: { error: { code: "NOT_FOUND", message: "Not Found" } }, status: "404 Not Found" });
                            return;
                        }
                        const postMW = await runMiddlewares({ res, req, middlewares: postMiddlewares });
                        if (!postMW)
                            return;
                        sendJson({ res, data: result.rows[0], status: "200 OK" });
                    }
                    catch (err) {
                        const message = err instanceof Error ? err.message : String(err);
                        console.error(`[HTTP RPC ERROR] GetSingle failed: ${err}`);
                        sendJson({
                            res, data: { error: { code: "DB_ERROR", message: "Database error during getSingle" }, detail: message },
                            status: "500 Internal Server Error"
                        });
                        return;
                    }
                }
                catch (err) {
                    const message = err instanceof Error ? err.message : String(err);
                    console.error(`[HTTP RPC ERROR] GetSingle failed: ${err}`);
                    sendJson({
                        res, data: { error: { code: "DB_ERROR", message: "Database error during getSingle" }, detail: message },
                        status: "500 Internal Server Error"
                    });
                    return;
                }
            })();
        });
    }
}
//# sourceMappingURL=GetSingle.httpRPC.js.map