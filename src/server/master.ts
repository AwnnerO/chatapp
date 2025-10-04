import cluster from "cluster";
import os from "os";
import dotenv from "dotenv";

dotenv.config();

const numOfCpu = os.cpus().length;
const BASE_PORT = parseInt(process.env.TCP_BASE_PORT!, 10);
const WS_PORT = parseInt(process.env.WS_PORT!, 10) || 8080;
const HTTP_PORT = parseInt(process.env.HTTP_PORT!, 10) || 3000;

export function Master() {
	if (cluster.isPrimary) {
		console.log(`Master ${process.pid} running`);

		for (let i = 0; i < numOfCpu; i++) {
			cluster.fork({
				WORKER_INDEX: i.toString(),
				NUM_WORKERS: numOfCpu.toString(),
				BASE_PORT: BASE_PORT.toString(),
				WS_PORT: WS_PORT.toString(),
				HTTP_PORT: HTTP_PORT.toString(),
			});
		}

		cluster.on("exit", (worker) => {
			console.log(`Worker ${worker.process.pid} died. Restarting...`);
			cluster.fork();
		});
	} else {
		import("./net/workerRuntime.net.js");
	}
}

