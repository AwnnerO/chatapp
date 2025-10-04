import uWS, { type TemplatedApp } from "uWebSockets.js";

export default class HttpRpc {
	private static app: TemplatedApp;
	private static registered: Set<string>;

	constructor(app: TemplatedApp) {
		HttpRpc.app = app;
		HttpRpc.registered = new Set<string>;
	}

	static getApp(): TemplatedApp {
		return HttpRpc.app;
	}

	static isRouteRegistered(routeId: string): boolean {
		if (HttpRpc.registered.has(routeId)) {
			console.warn(`[RPC WARNING]: Route:${routeId} is registered.`);
			return true;
		}
		HttpRpc.registered.add(routeId);
		return false;
	}
}
