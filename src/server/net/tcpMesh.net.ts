import net from "net";
import uWS from "uWebSockets.js";
import crypto from "crypto";
import { MESSAGE_TYPE } from "./mesh-protocol.net.js";

const uuidv4 = () => crypto.randomUUID();

function broadcastToLocalClients(message: string, clients: Set<any>) {
	for (let ws of clients) {
		if (ws.getBufferedAmount() < 1024) {
			ws.send(message, false, true);
		} else {
			ws.getUserData().queuedMessages.push(message);
		}
	}
}

function broadcastToPeers(message: string, peers: Map<number, net.Socket>) {
	for (let [, socket] of peers) {
		if (socket.writable) {
			socket.write(message);
		}
	}
}

export default function TcpMesh(
	app: uWS.TemplatedApp,
	workerIndex: number,
	numOfCpu: number,
	BASE_PORT: number
) {
	const clients = new Set<any>();
	const peers = new Map<number, net.Socket>();
	const P2P_PORT = BASE_PORT + workerIndex;

	const server = net.createServer((socket) => {
		socket.on("data", (data) => broadcastToLocalClients(data.toString(), clients));
		socket.on("close", () => peers.delete(workerIndex));
	});
	server.listen(P2P_PORT);

	function connectToPeer(port: number, peerIndex: number) {
		const socket = net.createConnection({ port });
		socket.on("connect", () => peers.set(peerIndex, socket));
		socket.on("data", (data) => broadcastToLocalClients(data.toString(), clients));
		socket.on("error", () => setTimeout(() => connectToPeer(port, peerIndex), 1000));
		socket.on("close", () => peers.delete(peerIndex));
	}

	for (let i = 0; i < numOfCpu; i++) {
		if (i === workerIndex) continue;
		const port = BASE_PORT + i;
		connectToPeer(port, i);
	}

	app.ws("/ws", {
		compression: uWS.SHARED_DECOMPRESSOR,
		maxPayloadLength: 16 * 1024 * 1024,
		idleTimeout: 60,
		maxBackpressure: 1024 * 50,
		closeOnBackpressureLimit: false,

		open: (ws) => {
			const userData: any = ws.getUserData();
			userData.id = uuidv4();
			userData.username = `user-${Math.floor(Math.random() * 9999)}`;
			userData.queuedMessages = [];
			clients.add(ws);

			const selfMsg = { type: MESSAGE_TYPE.SELF_CONNECTED, body: { id: userData.id, name: userData.username } };
			ws.send(JSON.stringify(selfMsg), false, true);

			const joinMsg = { type: MESSAGE_TYPE.CLIENT_CONNECTED, body: { id: userData.id, name: userData.username } };
			const payload = JSON.stringify(joinMsg);
			broadcastToLocalClients(payload, clients);
			broadcastToPeers(payload, peers);
		},

		message: (ws, msg) => {
			const str = Buffer.from(msg).toString();
			const userData: any = ws.getUserData();
			const messagePayload = { type: MESSAGE_TYPE.CLIENT_MESSAGE, sender: userData.username, body: str };
			const payload = JSON.stringify(messagePayload);
			broadcastToLocalClients(payload, clients);
			broadcastToPeers(payload, peers);
		},

		drain: (ws) => {
			const userData: any = ws.getUserData();
			while (userData.queuedMessages.length && ws.getBufferedAmount() < 1024) {
				const msg = userData.queuedMessages.shift();
				const sent = ws.send(msg, false, true);
				if (!sent) {
					userData.queuedMessages.unshift(msg);
					break;
				}
			}
		},

		close: (ws) => {
			const userData: any = ws.getUserData();
			clients.delete(ws);
			const pubMsg = { type: MESSAGE_TYPE.CLIENT_DISCONNECTED, body: { id: userData.id, name: userData.username } };
			const payload = JSON.stringify(pubMsg);
			broadcastToLocalClients(payload, clients);
			broadcastToPeers(payload, peers);
		},
	});
}
