import assert from "assert";
import type { HttpRequest } from "uWebSockets.js";
import { runMiddlewares } from "../../src/utils/http.utils.js";

interface MockHttpResponse {
	writeStatus(status: string): this;
	end(body?: string): this;
	lastStatus?: string;
	lastBody?: string;
}

const mockRes: MockHttpResponse = {
	writeStatus(status) {
		this.lastStatus = status;
		return this;
	},
	end(body) {
		this.lastBody = body;
		return this;
	},
	lastStatus: "",
	lastBody: "",
};

const mockReq: Partial<HttpRequest> = {
	getHeader: (name: string) => "mock-header",
};

const mwPass = async (res: MockHttpResponse, req: HttpRequest) => true;

const mwFail = async (res: MockHttpResponse, req: HttpRequest) => {
	res.writeStatus("401 Unauthorized").end("Denied");
	return false;
};

(async () => {
	let result = await runMiddlewares({ res: mockRes as any, req: mockReq as HttpRequest, middlewares: [mwPass, mwPass] });
	assert.strictEqual(result, true);
	console.log("Test 1 passed ✅");

	mockRes.lastStatus = "";
	mockRes.lastBody = "";
	result = await runMiddlewares({ res: mockRes as any, req: mockReq as HttpRequest, middlewares: [mwPass, mwFail, mwPass] });
	assert.strictEqual(result, false);
	assert.strictEqual(mockRes.lastStatus, "401 Unauthorized");
	assert.strictEqual(mockRes.lastBody, "Denied");
	console.log("Test 2 passed ✅");

	mockRes.lastStatus = "";
	mockRes.lastBody = "";
	result = await runMiddlewares({ res: mockRes as any, req: mockReq as HttpRequest, middlewares: [mwFail, mwPass] });
	assert.strictEqual(result, false);
	assert.strictEqual(mockRes.lastStatus, "401 Unauthorized");
	assert.strictEqual(mockRes.lastBody, "Denied");
	console.log("Test 3 passed ✅");
})();
