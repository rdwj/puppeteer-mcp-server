import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { logger } from "./config/logger.js";
import { TOOLS } from "./tools/definitions.js";
import { handleToolCall } from "./tools/handlers.js";
import { setupResourceHandlers } from "./resources/handlers.js";
import { BrowserState } from "./types/global.js";
import { closeBrowser } from "./browser/connection.js";
import { HttpServerTransport } from "./transport/http.js";

// Initialize global state
const state: BrowserState = {
  consoleLogs: [],
  screenshots: new Map(),
};

// Create and configure server
const server = new Server(
  {
    name: "example-servers/puppeteer",
    version: "0.1.0",
  },
  {
    capabilities: {
      resources: {},
      tools: {},
    },
  }
);

// Setup resource handlers
setupResourceHandlers(server, state);

// Setup tool handlers
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: TOOLS,
}));

server.setRequestHandler(CallToolRequestSchema, async (request) =>
  handleToolCall(request.params.name, request.params.arguments ?? {}, state, server)
);

// Handle server shutdown gracefully
const shutdown = async () => {
  logger.info("Puppeteer MCP Server shutting down...");
  await closeBrowser();
  await server.close();
  process.exit(0);
};

// Handle various shutdown signals
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
process.stdin.on("close", shutdown);

// Start the server
export async function runServer() {
  try {
    // Determine transport based on environment variable
    const transportType = process.env.MCP_TRANSPORT || 'stdio';
    logger.info(`Starting MCP server with ${transportType} transport`);

    let transport;

    if (transportType === 'http') {
      // Use HTTP transport
      const port = parseInt(process.env.MCP_PORT || '8080', 10);
      const httpTransport = new HttpServerTransport(port);
      await httpTransport.connect(server);
      logger.info(`HTTP transport listening on port ${port}`);
    } else {
      // Default to STDIO transport for backward compatibility
      transport = new StdioServerTransport();
      logger.info('Using STDIO transport');
      await server.connect(transport);
    }
    logger.info(`MCP server started successfully with ${transportType} transport`);

    // Keep the process alive for HTTP transport
    if (transportType === 'http') {
      // Prevent the process from exiting
      process.stdin.resume();
    }
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}