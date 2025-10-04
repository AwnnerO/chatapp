import { isVerified } from "../../../middlewares/auth.js";
import Create from "../methods/Create.httpRPC.js";
import GetSingle from "../methods/GetSingle.httpRPC.js";

export default function UsersEntity() {
	new GetSingle({ tableName: "users", idField: "username", preMiddlewares: [isVerified] });
	new Create({ tableName: "users" });
}
