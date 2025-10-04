import dotenv from "dotenv";
dotenv.config();

import WebSocket from "ws";

const WS_URL = `ws://localhost:${process.env.WS_PORT || 8080}/ws`;

function fail() {
	console.log(`-------------
|            |
|  ❌ FAILED |
|            |
-------------`);
}

function success() {
	console.log(`-------------
|            |
| ✅ Success |
|            |
-------------`);
}

async function testWebSocket() {
	const client1 = new WebSocket(WS_URL);
	const client2 = new WebSocket(WS_URL);

	let messagesClient1: string[] = [];
	let messagesClient2: string[] = [];

	client1.on("message", (data) => messagesClient1.push(data.toString()));
	client2.on("message", (data) => messagesClient2.push(data.toString()));

	await new Promise<void>((resolve) => client1.on("open", () => resolve()));
	await new Promise<void>((resolve) => client2.on("open", () => resolve()));

	const testMessage = JSON.stringify({
		type: "CLIENT_MESSAGE",
		sender: "integrationTest",
		body: "Hello from client1"
	});

	client1.send(testMessage);

	await new Promise((resolve) => setTimeout(resolve, 500));

	try {
		if (
			messagesClient1.some((msg) => msg.includes("Hello from client1")) &&
			messagesClient2.some((msg) => msg.includes("Hello from client1"))
		) {
			success();
		} else {
			fail();
		}
	} catch (err) {
		console.error(err);
		fail();
	} finally {
		client1.close();
		client2.close();
		process.exit(0);
	}
}

testWebSocket();
