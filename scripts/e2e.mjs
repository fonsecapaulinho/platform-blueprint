import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import net from "node:net";
import path from "node:path";

const port = 3102;
for (const testPort of [port, 3103]) {
  const probe = net.createServer();
  await new Promise((resolve, reject) => {
    probe.once("error", reject);
    probe.listen(testPort, "127.0.0.1", resolve);
  });
  await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()));
}
const env = {
  ...process.env,
  BLUEPRINT_E2E_SERVICE_URL: "http://127.0.0.1:3103",
  CYPRESS_BASE_URL: `http://127.0.0.1:${port}`,
};
const next = spawn(process.execPath, [path.resolve("node_modules/next/dist/bin/next"), "dev", "--webpack", "--port", String(port)], { env, stdio: "inherit" });
let serverExit;
next.on("exit", code => { serverExit = code ?? 1; });

try {
  let ready = false;
  for (let i = 0; i < 120; i++) {
    if (serverExit !== undefined) throw new Error(`E2E server exited with code ${serverExit}.`);
    try {
      const response = await fetch(`${env.CYPRESS_BASE_URL}/sign-in`);
      if (response.ok) { ready = true; break; }
    } catch {
      // The server may not yet be accepting connections.
    }
    await sleep(1000);
  }
  if (!ready) throw new Error("E2E server did not become ready.");
  const command = process.argv.includes("--open") ? "open" : "run";
  const cypress = spawn(process.execPath, [path.resolve("node_modules/cypress/bin/cypress"), command], { env, stdio: "inherit" });
  const code = await new Promise((resolve, reject) => {
    cypress.once("error", reject);
    cypress.once("exit", (exitCode, signal) => resolve(exitCode ?? (signal ? 1 : 0)));
  });
  process.exitCode = code;
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  next.kill();
}
