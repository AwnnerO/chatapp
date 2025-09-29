import uWS, {} from "uWebSockets.js";
export function createHttpServer() {
    const app = uWS.App();
    const PORT = Number(process.env.PORT);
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