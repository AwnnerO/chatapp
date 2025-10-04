import { readJsonBody, runMiddlewares, sendJson } from "../../../../utils/http.utils.js";
import HttpRpc from "./index.httpRPC.js";
import { pool } from "../../../db/pool.js";
import { AbortEvent } from "../../../../utils/http-events.utils.js";
export default class Update {
    constructor(options) {
        const { tableName, preMiddlewares = [], postMiddlewares = [], idField = "id" } = options;
        const app = HttpRpc.getApp();
        const route = `/api/${tableName}/update`;
        if (HttpRpc.isRouteRegistered(route)) {
            console.warn(`[HTTP RPC WARNING]: Route ${route} is already registered.`);
            return;
        }
        app.post(route, (res, req) => {
            const abort = new AbortEvent(true);
            abort.on(() => {
                console.warn(`[HTTP RPC WARNING]: Request aborted for ${route}`);
            });
            res.onAborted(() => {
                abort.trigger();
                return;
            });
            void (async function () {
                const body = await readJsonBody(res);
                if (!body || Object.keys(body).length === 0) {
                    sendJson({ res, data: { error: { code: "INVALID_JSON", message: "Invalid JSON" } }, status: "400 Bad Request" });
                    return;
                }
                const preMW = await runMiddlewares({ res, req, middlewares: preMiddlewares });
                if (!preMW)
                    return;
                const idValue = body[idField];
                if (!idValue) {
                    sendJson({
                        res,
                        data: { error: { code: "MISSING_FIELD", message: `Missing field '${idField}'` } },
                        status: "400 Bad Request"
                    });
                    return;
                }
                const fieldsToUpdate = { ...body };
                delete fieldsToUpdate[idField];
                if (Object.keys(fieldsToUpdate).length === 0) {
                    sendJson({ res, data: { error: { code: "INVALID_JSON", message: "Invalid JSON" } }, status: "400 Bad Request" });
                    return;
                }
                const setClauses = Object.keys(fieldsToUpdate).map((key, i) => `${key} =$${i + 1}`);
                const values = Object.values(fieldsToUpdate);
                const query = `Update ${tableName} SET ${setClauses.join(", ")}, updated_at = CURRENT_TIMESTAMPTZ WHERE ${idField} = $${values.length + 1} RETURNING *`;
                values.push(idValue);
                try {
                    const result = await pool.query(query, values);
                    if (result.rows.length === 0) {
                    }
                    const updatedRow = result.rows[0];
                    const postMW = await runMiddlewares({ res, req, middlewares: postMiddlewares });
                    if (!postMW)
                        return;
                    if (!updatedRow) {
                        sendJson({ res, data: { error: { code: "NOT_FOUND", message: "Record not found" } }, status: "404 Not Found" });
                        return;
                    }
                    sendJson({ res, data: updatedRow, status: "200 OK" });
                }
                catch (err) {
                    sendJson({ res, data: { error: { code: "DB_ERROR", message: "Database error during update" } }, status: "500 Internal Server Error" });
                    console.error(`[HTTP RPC ERROR]: Update Error at ${route}: ${err}`);
                    return;
                }
            })();
        });
    }
}
//# sourceMappingURL=Update.httpRPC.js.map