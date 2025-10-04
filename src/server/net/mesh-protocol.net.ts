export const MESSAGE_TYPE = Object.freeze({
	SELF_CONNECTED: "SELF_CONNECTED",
	CLIENT_CONNECTED: "CLIENT_CONNECTED",
	CLIENT_DISCONNECTED: "CLIENT_DISCONNECTED",
	CLIENT_MESSAGE: "CLIENT_MESSAGE",
	PING: "PING",
});

export interface BaseMessage {
	type: string;
	body?: any;
	sender?: string;
}

