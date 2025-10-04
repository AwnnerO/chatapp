import { type HttpRequest, type HttpResponse } from "uWebSockets.js";
interface SendJsonOptions {
    res: HttpResponse;
    data: unknown;
    status: string;
}
export declare function sendJson(options: SendJsonOptions): void;
export declare function readJsonBody(res: HttpResponse): Promise<any>;
export type uWSMiddleware = (res: HttpResponse, req: HttpRequest, extras?: any) => Promise<boolean>;
interface MiddlewareOptions {
    res: HttpResponse;
    req: HttpRequest;
    middlewares: uWSMiddleware[];
    extra?: any;
}
export declare function runMiddlewares(options: MiddlewareOptions): Promise<boolean>;
export {};
//# sourceMappingURL=http.utils.d.ts.map