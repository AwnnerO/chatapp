export class AbortEvent {
    listeners = [];
    _aborted = false;
    throwOnTrigger;
    constructor(throwOnTrigger = false) {
        this.throwOnTrigger = throwOnTrigger;
    }
    on(listener) {
        if (this._aborted) {
            listener();
        }
        else {
            this.listeners.push(listener);
        }
    }
    trigger() {
        if (this._aborted)
            return;
        this._aborted = true;
        for (const listener of this.listeners)
            listener();
        if (this.throwOnTrigger) {
            throw new Error("Request aborted");
        }
    }
    get aborted() {
        return this._aborted;
    }
}
//# sourceMappingURL=http-events.utils.js.map