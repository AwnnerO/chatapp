export class AbortEvent {
	private listeners: (() => void)[] = [];
	private _aborted = false;
	private throwOnTrigger: boolean;

	constructor(throwOnTrigger = false) {
		this.throwOnTrigger = throwOnTrigger;
	}

	on(listener: () => void) {
		if (this._aborted) {
			listener();
		} else {
			this.listeners.push(listener);
		}
	}

	trigger() {
		if (this._aborted) return;
		this._aborted = true;

		for (const listener of this.listeners) listener();

		if (this.throwOnTrigger) {
			throw new Error("Request aborted");
		}
	}

	get aborted() {
		return this._aborted;
	}
}
