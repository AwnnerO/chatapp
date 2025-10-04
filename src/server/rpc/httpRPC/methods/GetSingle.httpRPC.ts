import type { HttpRequest, HttpResponse } from "uWebSockets.js";
import { readJsonBody, runMiddlewares, sendJson, type uWSMiddleware } from "../../../../utils/http.utils.js";
import HttpRpc from "./index.httpRPC.js";
import { AbortEvent } from "../../../../utils/http-events.utils.js";
import { dbQuery } from "../../../../utils/db.utils.js";

interface GetSingleOptions {
	tableName: string;
	registerRoute?: boolean;
	preMiddlewares?: uWSMiddleware[];
	postMiddlewares?: uWSMiddleware[];
	idField?: string;
}

export default class GetSingle {
	private tableName: string;
	private idField: string;

	constructor(options: GetSingleOptions) {
		const { tableName, registerRoute = true, idField = "id" } = options;
		this.tableName = tableName;
		this.idField = idField;

		if (registerRoute) {
			this.registerHttpRoute(options);
		}
	}

	async fetchOne(value: any) {
		const query = `SELECT * FROM ${this.tableName} WHERE ${this.idField} = $1`;
		const rows: any[] = await dbQuery(query, [value]);
		return rows[0] ?? null;
	}

	private registerHttpRoute(options: GetSingleOptions) {
		const { preMiddlewares = [], postMiddlewares = [] } = options;
		const app = HttpRpc.getApp();
		const route = `/api/${this.tableName}/getSingle`;

		if (HttpRpc.isRouteRegistered(route)) return;

		app.post(route, (res: HttpResponse, req: HttpRequest) => {
			const abort = new AbortEvent(true);
			abort.on(() => console.warn(`[HTTP RPC WARNING]: Request aborted for ${route}`));
			res.onAborted(() => abort.trigger());

			const headers = { authorization: req.getHeader("authorization") };

			void (async () => {
				try {
					const body: any = await readJsonBody(res);
					if (!(this.idField in body)) {
						sendJson({ res, data: { error: `Missing field '${this.idField}'` }, status: "400 Bad Request" });
						return;
					}

					const preMW = await runMiddlewares({ res, middlewares: preMiddlewares, extra: { headers, body } });
					if (!preMW) return;

					const row = await this.fetchOne(body[this.idField]);
					if (!row) {
						sendJson({ res, data: { error: "Not Found" }, status: "404 Not Found" });
						return;
					}

					const postMW = await runMiddlewares({ res, middlewares: postMiddlewares, extra: { headers, body, row } });
					if (!postMW) return;

					sendJson({ res, data: row, status: "200 OK" });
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
