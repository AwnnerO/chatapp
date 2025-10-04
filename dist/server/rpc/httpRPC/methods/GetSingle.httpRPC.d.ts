import { type uWSMiddleware } from "../../../../utils/http.utils.js";
interface GetSingleOptions {
    tableName: string;
    preMiddlewares?: uWSMiddleware[];
    postMiddlewares?: uWSMiddleware[];
    idField?: string;
}
export default class GetSingle {
    constructor(options: GetSingleOptions);
}
export {};
//# sourceMappingURL=GetSingle.httpRPC.d.ts.map