import type { Server } from "node:http";

import { createContainer } from "./createContainer.js";

const { config, logger, httpApp } = createContainer();

const server = httpApp.listen(config.app.port, () => {
  logger.info(
    {
      port: config.app.port,
      environment: config.app.env,
      runtimeMode: config.app.runtimeMode
    },
    "server_started"
  );
});

function shutdown(signal: NodeJS.Signals, runningServer: Server): void {
  logger.info({ signal }, "server_stopping");
  runningServer.close((error) => {
    if (error) {
      logger.error({ err: error }, "server_stop_failed");
      process.exitCode = 1;
    }
  });
}

process.on("SIGINT", (signal) => {
  shutdown(signal, server);
});

process.on("SIGTERM", (signal) => {
  shutdown(signal, server);
});
