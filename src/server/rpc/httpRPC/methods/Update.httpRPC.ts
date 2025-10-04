import type { HttpRequest, HttpResponse } from "uWebSockets.js";
import { readJsonBody, runMiddlewares, sendJson, type uWSMiddleware } from "../../../../utils/http.utils.js";
import HttpRpc from "./index.httpRPC.js";
import { AbortEvent } from "../../../../utils/http-events.utils.js";
import { dbQuery } from "../../../../utils/db.utils.js";

interface UpdateOptions {
	tableName: string;
	registerRoute?: boolean;
	preMiddlewares?: uWSMiddleware[];
	postMiddlewares?: uWSMiddleware[];
	idField?: string;
}

export default class Update {
	private tableName: string;
	private idField: string;

	constructor(options: UpdateOptions) {
		const { tableName, registerRoute = true, idField = "id" } = options;
		this.tableName = tableName;
		this.idField = idField;

		if (registerRoute) {
			this.registerHttpRoute(options);
		}
	}

	async updateOne(idValue: any, body: Record<string, any>) {
		const fieldsToUpdate = { ...body };
		delete fieldsToUpdate[this.idField];

		if (Object.keys(fieldsToUpdate).length === 0) {
			throw new Error("No fields provided to update");
		}

		const setClauses = Object.keys(fieldsToUpdate).map((key, i) => `${key} = $${i + 1}`);
		const values = Object.values(fieldsToUpdate);
		values.push(idValue);

		const query = `UPDATE ${this.tableName} SET ${setClauses.join(", ")} WHERE ${this.idField} = $${values.length} RETURNING *`;
		const result: any = await dbQuery(query, values);
		return result.rows[0] ?? null;
	}

	private registerHttpRoute(options: UpdateOptions) {
		const { preMiddlewares = [], postMiddlewares = [] } = options;
		const app = HttpRpc.getApp();
		const route = `/api/${this.tableName}/update`;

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

					const row = await this.updateOne(idValue, body);
					if (!row) {
						sendJson({ res, data: { error: "Record not found" }, status: "404 Not Found" });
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
