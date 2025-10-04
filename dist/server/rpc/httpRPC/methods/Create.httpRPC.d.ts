import { type uWSMiddleware } from "../../../../utils/http.utils.js";
interface CreateOptions {
    tableName: string;
    preMiddlewares?: uWSMiddleware[];
    postMiddlewares?: uWSMiddleware[];
    identifier?: string | null;
}
export default class Create {
    constructor(options: CreateOptions);
}
export {};
//# sourceMappingURL=Create.httpRPC.d.ts.map