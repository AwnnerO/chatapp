import uWS, {} from "uWebSockets.js";
export default class HttpRpc {
    static app;
    static registered;
    constructor(app) {
        HttpRpc.app = app;
        HttpRpc.registered = new Set;
    }
    static getApp() {
        return HttpRpc.app;
    }
    static isRouteRegistered(routeId) {
        if (HttpRpc.registered.has(routeId)) {
            console.warn(`[RPC WARNING]: Route:${routeId} is registered.`);
            return true;
        }
        HttpRpc.registered.add(routeId);
        return false;
    }
}
//# sourceMappingURL=index.httpRPC.js.map