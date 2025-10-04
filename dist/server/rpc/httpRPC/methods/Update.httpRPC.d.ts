import { type uWSMiddleware } from "../../../../utils/http.utils.js";
interface UpdateOptions {
    tableName: string;
    preMiddlewares?: uWSMiddleware[];
    postMiddlewares?: uWSMiddleware[];
    idField?: string;
}
export default class Update {
    constructor(options: UpdateOptions);
}
export {};
//# sourceMappingURL=Update.httpRPC.d.ts.map