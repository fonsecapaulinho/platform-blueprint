import { defineConfig } from "cypress";
import { pathToFileURL } from "node:url";
import path from "node:path";

export default defineConfig({
  allowCypressEnv: false,
  defaultCommandTimeout: 15000,
  e2e: {
    baseUrl: process.env.CYPRESS_BASE_URL ?? "http://localhost:3000",
    specPattern: "cypress/e2e/**/*.cy.ts",
    async setupNodeEvents(on) {
      if (process.env.BLUEPRINT_E2E_SERVICE_URL) {
        const serverPath = pathToFileURL(path.resolve("cypress/mock-server.mjs")).href;
        const { startMockServer } = await import(serverPath);
        const server = await startMockServer();
        on("task", {
          resetMock: () => server.reset(),
          failMock: (method: string) => server.failNext(method),
          getMockFeedback: (id: string) => server.getFeedback(id),
        });
      }
    },
  },
});
