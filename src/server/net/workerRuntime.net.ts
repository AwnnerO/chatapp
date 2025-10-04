import dotenv from "dotenv";
import uWS from "uWebSockets.js";
import TcpMesh from "./tcpMesh.net.js";

dotenv.config();

const workerIndex = parseInt(process.env.WORKER_INDEX!, 10);
const numOfCpu = parseInt(process.env.NUM_WORKERS!, 10);
const BASE_PORT = parseInt(process.env.BASE_PORT!, 10);
const WS_PORT = parseInt(process.env.WS_PORT!, 10);

const app = uWS.App();

TcpMesh(app, workerIndex, numOfCpu, BASE_PORT);

app.listen(WS_PORT, (token) => {
	if (token) {
		console.log(`Worker ${process.pid} WebSocket listening on ws://localhost:${WS_PORT}`);
	} else {
		console.error("Failed to bind WebSocket port");
	}
});

