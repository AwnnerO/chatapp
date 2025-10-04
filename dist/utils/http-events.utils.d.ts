export declare class AbortEvent {
    private listeners;
    private _aborted;
    private throwOnTrigger;
    constructor(throwOnTrigger?: boolean);
    on(listener: () => void): void;
    trigger(): void;
    get aborted(): boolean;
}
//# sourceMappingURL=http-events.utils.d.ts.map