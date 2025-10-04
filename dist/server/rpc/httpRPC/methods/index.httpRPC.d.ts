import { type TemplatedApp } from "uWebSockets.js";
export default class HttpRpc {
    private static app;
    private static registered;
    constructor(app: TemplatedApp);
    static getApp(): TemplatedApp;
    static isRouteRegistered(routeId: string): boolean;
}
//# sourceMappingURL=index.httpRPC.d.ts.map