import { spawn } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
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
const nextEnvPath = path.resolve("next-env.d.ts");
const originalNextEnv = await readFile(nextEnvPath, "utf8");
const generatedNextEnv = originalNextEnv.replace(
  /import ["']\.\/\.next(?:-e2e)?\/(?:dev\/)?types\/(routes|root-params)\.d\.ts["'];/g,
  'import "./.next-e2e/dev/types/$1.d.ts";',
);
const next = spawn(process.execPath, [path.resolve("node_modules/next/dist/bin/next"), "dev", "--webpack", "--port", String(port)], { env, stdio: "inherit" });
let serverExit;
const nextExited = new Promise((resolve, reject) => {
  next.once("error", reject);
  next.once("exit", code => { serverExit = code ?? 1; resolve(); });
});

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
  const warmup = await fetch(`${env.CYPRESS_BASE_URL}/dashboard`, { redirect: "manual" });
  if (warmup.status !== 307 && warmup.status !== 308) {
    throw new Error(`E2E dashboard warmup returned HTTP ${warmup.status}, expected a session redirect.`);
  }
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
  await nextExited;
  const currentNextEnv = await readFile(nextEnvPath, "utf8");
  if (currentNextEnv === generatedNextEnv && currentNextEnv !== originalNextEnv) {
    await writeFile(nextEnvPath, originalNextEnv);
  } else if (currentNextEnv !== originalNextEnv) {
    console.error("next-env.d.ts changed independently; it was not overwritten.");
    process.exitCode = 1;
  }
}
