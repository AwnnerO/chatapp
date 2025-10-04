import uWS, { type HttpRequest, type HttpResponse, type TemplatedApp, type us_listen_socket } from "uWebSockets.js";
import { connectToDB } from "../db/pool.js";
import HttpRpc from "../rpc/httpRPC/methods/index.httpRPC.js";
import UsersEntity from "../rpc/httpRPC/entities/users.entity.js";

export async function createHttpServer() {
	try {
		await connectToDB();
		console.log("Database connected, starting HTTP server...");
	} catch (err) {
		console.error("Failed to connect to DB, shutting down.");
		process.exit(1);
	}
	const app: TemplatedApp = uWS.App();

	const startTime = Date.now();
	app.get("/health", (res: HttpResponse, req: HttpRequest) => {
		const uptimeSeconds = Math.floor((Date.now() - startTime) / 1000);
		const requestStart = Date.now();
		res.cork(() => {
			const responseTime = Date.now() - requestStart;
			res.writeStatus("200 OK")
				.writeHeader("Content-Type", "application/json")
				.end(JSON.stringify({
					status: "ok",
					uptime: `${uptimeSeconds}s`,
					responseTimeMs: responseTime
				}, null, 2));
		});
	});

	new HttpRpc(app);

	UsersEntity();

	const PORT = Number(process.env.PORT) || 2001;

	app.listen(PORT, (token: us_listen_socket): void => {
		if (token) {
			console.log(`Listening on PORT:${PORT}`);
		}
		else {
			console.error(`Failed to listen to PORT:${PORT}`);
		}
	});

}
