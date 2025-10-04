import type { HttpRequest, HttpResponse } from "uWebSockets.js";
import { sendJson, type uWSMiddleware } from "../../utils/http.utils.js";


export const isVerified: uWSMiddleware = async ({ res, extra }) => {
	const adminHeader = extra.headers.authorization;

	if (!adminHeader || adminHeader !== "Bearer admin") {
		sendJson({ res, data: "User is NOT verified", status: "403 Forbidden" });
		return false;
	}
	return true;
};
