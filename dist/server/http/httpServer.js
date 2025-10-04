import uWS, {} from "uWebSockets.js";
import { connectToDB } from "../db/pool.js";
import HttpRpc from "../rpc/httpRPC/methods/index.httpRPC.js";
import GetAll from "../rpc/httpRPC/methods/GetAll.httpRPC.js";
export async function createHttpServer() {
    try {
        await connectToDB();
        console.log("Database connected, starting HTTP server...");
    }
    catch (err) {
        console.error("Failed to connect to DB, shutting down.");
        process.exit(1);
    }
    const app = uWS.App();
    const startTime = Date.now();
    app.get("/health", (res, req) => {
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
    const PORT = Number(process.env.PORT) || 2001;
    app.listen(PORT, (token) => {
        if (token) {
            console.log(`Listening on PORT:${PORT}`);
        }
        else {
            console.error(`Failed to listen to PORT:${PORT}`);
        }
    });
}
//# sourceMappingURL=httpServer.js.map