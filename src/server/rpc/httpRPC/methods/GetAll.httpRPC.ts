import type { HttpRequest, HttpResponse } from "uWebSockets.js";
import { runMiddlewares, sendJson, type uWSMiddleware } from "../../../../utils/http.utils.js";
import HttpRpc from "./index.httpRPC.js";
import { AbortEvent } from "../../../../utils/http-events.utils.js";
import { dbQuery } from "../../../../utils/db.utils.js";

interface JoinRef {
	table: string;
	localKey: string;
	forgienKey: string;
	alias: string;
	column?: string;
}

interface GetAllOptions {
	tableName: string;
	registerRoute?: boolean;
	preMiddlewares?: uWSMiddleware[];
	postMiddlewares?: uWSMiddleware[];
	joinRef?: JoinRef[] | null;
}

export default class GetAll {
	private tableName: string;
	private joinRef: JoinRef[] | null;
	constructor(options: GetAllOptions) {
		const { tableName, joinRef = null, registerRoute = true } = options;
		this.tableName = tableName;
		this.joinRef = joinRef;

		if (registerRoute) {
			this.registerHttpRoute(options);
		}
	}


	async fetchAll() {
		let query = '';
		if (Array.isArray(this.joinRef) && this.joinRef.length > 0) {
			const selectedFields = [`${this.tableName}.*`];
			const joinClauses: string[] = [];

			this.joinRef.forEach(({ table, localKey, forgienKey, alias, column }) => {
				const joinedColumn = column ?? "name";
				selectedFields.push(`${table}.${joinedColumn} as ${alias}`);
				joinClauses.push(
					`LEFT JOIN ${table} ON ${this.tableName}.${localKey} = ${table}.${forgienKey}`
				);
			});

			query = `SELECT ${selectedFields.join(', ')} 
             FROM ${this.tableName} ${joinClauses.join('\n')}`;
		} else {
			query = `SELECT * FROM ${this.tableName}`;
		}

		const rows = await dbQuery(query);
		return rows;
	}


	private registerHttpRoute(options: GetAllOptions) {
		const { preMiddlewares = [], postMiddlewares = [] } = options;
		const app = HttpRpc.getApp();
		const route = `/api/${this.tableName}/getAll`;

		if (HttpRpc.isRouteRegistered(route)) return;

		app.post(route, async (res: HttpResponse, req: HttpRequest) => {
			const abort = new AbortEvent(true);
			abort.on(() => console.warn(`[HTTP RPC WARNING]: Request aborted for ${route}`));
			res.onAborted(() => abort.trigger());

			const headers = { authorization: req.getHeader("authorization") };

			void (async () => {
				const preMW = await runMiddlewares({ res, middlewares: preMiddlewares, extra: { headers } });
				if (!preMW) return;

				try {
					const rows = await this.fetchAll();

					if (rows.length === 0) {
						sendJson({ res, data: { error: { code: "NOT_FOUND", message: "Not found" } }, status: "404 Not Found" });
						return;
					}

					const postMW = await runMiddlewares({ res, middlewares: postMiddlewares, extra: { headers, row: rows[0] } });
					if (!postMW) return;

					sendJson({ res, data: rows, status: "200 OK" });
				} catch (err) {
					const message = err instanceof Error ? err.message : String(err);
					console.error(`[HTTP RPC ERROR] GetAll failed: ${err}`);
					sendJson({
						res,
						data: { error: { code: "DB_ERROR", message: "Database error during getAll" }, detail: message },
						status: "500 Internal Server Error"
					});
				}
			})();
		});
	}
}
