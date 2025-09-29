import uWS, { type HttpRequest, type HttpResponse } from "uWebSockets.js";

interface SendJsonOptions {
	res: HttpResponse;
	data: unknown;
	status: string;
}

export function sendJson(options: SendJsonOptions): void {
	const { res, data, status } = options;
	try {
		const body = JSON.stringify(data);
		res.cork(() => {
			res.writeStatus(status);
			res.writeHeader("Content-Type", "application/json");
			res.tryEnd(body, body.length);
		});
	} catch (err) {
		console.error("[sendJson Error]: " + err);
	}
}

export async function readJsonBody(res: HttpResponse) {
	return new Promise((resolve, reject) => {
		let buffer: Buffer | null = null;

		res.onAborted(() => {
			reject(console.log("[readJsonBody]: Request aborted", res));
		});

		res.onData((ab: ArrayBuffer, isLast: boolean) => {
			const chunk = Buffer.from(ab);
			buffer = buffer ? Buffer.concat([buffer, chunk]) : chunk;

			if (isLast) {
				try {
					const json = JSON.parse(buffer?.toString() || "{}");
					resolve(json);
				} catch (err) {
					reject(err);
				}
			}
		})
	});
};

export type uWSMiddleware = (res: HttpResponse, req: HttpRequest, extras?: any) => Promise<boolean>;

interface MiddlewareOptions {
	res: HttpResponse;
	req: HttpRequest;
	middlewares: uWSMiddleware[];
	extra?: any;
}

export async function runMiddlewares(options: MiddlewareOptions): Promise<boolean> {
	const { res, req, middlewares = [], extra } = options;

	for (const mw of middlewares) {
		const ok = await mw(res, req, extra);
		if (!ok) return false;
	}

	return true;
}



