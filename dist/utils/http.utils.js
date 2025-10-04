import uWS, {} from "uWebSockets.js";
export function sendJson(options) {
    const { res, data, status } = options;
    try {
        const body = JSON.stringify(data);
        res.cork(() => {
            res.writeStatus(status);
            res.writeHeader("Content-Type", "application/json");
            res.tryEnd(body, body.length);
        });
    }
    catch (err) {
        console.error("[sendJson Error]: " + err);
    }
}
export async function readJsonBody(res) {
    return new Promise((resolve, reject) => {
        let buffer = null;
        let finished = false;
        const onAbort = () => {
            if (finished)
                return;
            finished = true;
            console.warn("[readJsonBody]: Request aborted");
            reject(new Error("Request aborted"));
        };
        const onData = (ab, isLast) => {
            if (finished)
                return;
            try {
                const chunk = Buffer.from(ab);
                buffer = buffer ? Buffer.concat([buffer, chunk]) : chunk;
                if (isLast) {
                    finished = true;
                    const text = buffer?.toString() ?? "";
                    try {
                        const json = JSON.parse(text);
                        resolve(json);
                    }
                    catch (err) {
                        if (err instanceof Error)
                            reject(err);
                        else
                            reject(new Error(String(err)));
                    }
                }
            }
            catch (err) {
                if (!finished) {
                    finished = true;
                    if (err instanceof Error)
                        reject(err);
                    else
                        reject(new Error(String(err)));
                }
            }
        };
        res.onAborted(onAbort);
        res.onData(onData);
    });
}
;
export async function runMiddlewares(options) {
    const { res, req, middlewares = [], extra } = options;
    for (const mw of middlewares) {
        const ok = await mw(res, req, extra);
        if (!ok)
            return false;
    }
    return true;
}
//# sourceMappingURL=http.utils.js.map