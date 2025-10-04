import type { HttpRequest, HttpResponse } from "uWebSockets.js";
import { readJsonBody, runMiddlewares, sendJson, type uWSMiddleware } from "../../../../utils/http.utils.js";
import HttpRpc from "./index.httpRPC.js";
import { AbortEvent } from "../../../../utils/http-events.utils.js";
import { dbQuery } from "../../../../utils/db.utils.js";

interface CreateOptions {
	tableName: string;
	registerRoute?: boolean;
	preMiddlewares?: uWSMiddleware[];
	postMiddlewares?: uWSMiddleware[];
	identifier?: string | null;
}

export default class Create {
	private tableName: string;
	private identifier: string | null;

	constructor(options: CreateOptions) {
		const { tableName, registerRoute = true, identifier = null } = options;
		this.tableName = tableName;
		this.identifier = identifier;

		if (registerRoute) {
			this.registerHttpRoute(options);
		}
	}

	async insertOne(body: Record<string, any>) {
		let newIdentifier: number | null = null;

		if (this.identifier) {
			const result: any = await dbQuery(
				`UPDATE counters SET value = value + 1 WHERE name = $1 RETURNING value`,
				[this.identifier]
			);
			newIdentifier = result.rows[0]?.value ?? null;
		}

		const keys = Object.keys(body);
		const values = Object.values(body);

		if (newIdentifier !== null) {
			keys.push("identifier");
			values.push(newIdentifier);
		}

		const columns = keys.join(", ");
		const placeholders = keys.map((_, i) => `$${i + 1}`).join(", ");

		const result: any = await dbQuery(
			`INSERT INTO ${this.tableName} (${columns}) VALUES (${placeholders}) RETURNING *`,
			values
		);

		return result.rows[0];
	}

	private registerHttpRoute(options: CreateOptions) {
		const { preMiddlewares = [], postMiddlewares = [] } = options;
		const app = HttpRpc.getApp();
		const route = `/api/${this.tableName}/create`;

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

					const preMW = await runMiddlewares({ res, middlewares: preMiddlewares, extra: { headers, body } });
					if (!preMW) return;

					const row = await this.insertOne(body);

					const postMW = await runMiddlewares({ res, middlewares: postMiddlewares, extra: { headers, body, row } });
					if (!postMW) return;

					sendJson({ res, data: row, status: "201 Created" });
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
