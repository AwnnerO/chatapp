import type { HttpRequest, HttpResponse } from "uWebSockets.js";
import HttpRpc from "./index.httpRPC.js";
import { AbortEvent } from "../../../../utils/http-events.utils.js";
import { sendJson, readJsonBody, type uWSMiddleware, runMiddlewares } from "../../../../utils/http.utils.js";
import { dbQuery } from "../../../../utils/db.utils.js";

interface DeleteOptions {
	tableName: string;
	registerRoute?: boolean;
	preMiddlewares?: uWSMiddleware[];
	postMiddlewares?: uWSMiddleware[];
	idField?: string;
}

export default class Delete {
	private tableName: string;
	private idField: string;

	constructor(options: DeleteOptions) {
		const { tableName, registerRoute = true, idField = "id" } = options;
		this.tableName = tableName;
		this.idField = idField;

		if (registerRoute) {
			this.registerHttpRoute(options);
		}
	}

	async deleteOne(idValue: any) {
		const query = `DELETE FROM ${this.tableName} WHERE ${this.idField} = $1 RETURNING *`;
		const result: any = await dbQuery(query, [idValue]);
		return result.rows[0] ?? null;
	}

	private registerHttpRoute(options: DeleteOptions) {
		const { preMiddlewares = [], postMiddlewares = [] } = options;
		const app = HttpRpc.getApp();
		const route = `/api/${this.tableName}/delete`;

		if (HttpRpc.isRouteRegistered(route)) return;

		app.post(route, (res: HttpResponse, req: HttpRequest) => {
			const abort = new AbortEvent(true);
			abort.on(() => console.warn(`[HTTP RPC WARNING]: Request aborted for ${route}`));
			res.onAborted(() => abort.trigger());

			const headers = { authorization: req.getHeader("authorization") };

			void (async () => {
				try {
					const body: any = await readJsonBody(res);
					if (!body || Object.keys(body).length === 0) {
						sendJson({ res, data: { error: "Invalid JSON body" }, status: "400 Bad Request" });
						return;
					}

					const idValue = body[this.idField];
					if (!idValue) {
						sendJson({ res, data: { error: `Missing field '${this.idField}'` }, status: "400 Bad Request" });
						return;
					}

					const preMW = await runMiddlewares({ res, middlewares: preMiddlewares, extra: { headers, body } });
					if (!preMW) return;

					const deleted = await this.deleteOne(idValue);
					if (!deleted) {
						sendJson({ res, data: { error: "Record not found" }, status: "404 Not Found" });
						return;
					}

					const postMW = await runMiddlewares({ res, middlewares: postMiddlewares, extra: { headers, body, row: deleted } });
					if (!postMW) return;

					sendJson({ res, data: deleted, status: "200 OK" });
				} catch (err) {
					sendJson({
						res,
						data: { error: "DB_ERROR", detail: (err as Error).message },
						status: "500 Internal Server Error"
					});
				}
			})();
		});
	}
}
