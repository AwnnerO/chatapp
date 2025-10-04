import { type uWSMiddleware } from "../../../../utils/http.utils.js";
interface JoinRef {
    table: string;
    localKey: string;
    forgienKey: string;
    alias: string;
    column?: string;
}
interface GetAllOptions {
    tableName: string;
    preMiddlewares?: uWSMiddleware[];
    postMiddlewares?: uWSMiddleware[];
    joinRef?: JoinRef[] | null;
}
export default class GetAll {
    constructor(options: GetAllOptions);
}
export {};
//# sourceMappingURL=GetAll.httpRPC.d.ts.map