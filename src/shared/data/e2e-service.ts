import { ServiceError, serviceErrorCodes } from "./mock-transport";

export function e2eService<T extends object>(name: string, original: T, endpoint: string): T {
  const url = new URL(endpoint);
  if (process.env.NODE_ENV !== "development" || url.protocol !== "http:" ||
      url.hostname !== "127.0.0.1" || url.port !== "3103" || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) {
    throw new Error("The E2E mock service requires a loopback HTTP endpoint in development.");
  }
  return new Proxy(original, {
    get(target, key) {
      if (typeof key !== "string" || !(key in target)) throw new Error(`Unknown E2E service method: ${String(key)}`);
      return async (...args: unknown[]) => {
        const response = await fetch(url, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ service: name, method: key, args }),
          cache: "no-store",
        });
        const result: unknown = await response.json();
        if (typeof result !== "object" || result === null || !("ok" in result)) {
          throw new Error("Invalid E2E service response.");
        }
        if (result.ok === true && "value" in result) return result.value;
        if (result.ok === false && "code" in result && "message" in result &&
            typeof result.code === "string" && typeof result.message === "string") {
          const code = serviceErrorCodes.find(value => value === result.code);
          if (code) throw new ServiceError(code, result.message);
        }
        throw new Error(`E2E service failed: ${response.status}`);
      };
    },
  });
}
