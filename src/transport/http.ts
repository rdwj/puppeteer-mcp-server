import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
  JSONRPCRequest,
  JSONRPCResponse,
  JSONRPCError,
  ErrorCode
} from '@modelcontextprotocol/sdk/types.js';
import { logger } from '../config/logger.js';

export class HttpServerTransport {
  private app: Express;
  private server: any;
  private port: number;
  private isReady: boolean = false;
  private mcpServer?: Server;

  constructor(port: number = 8080) {
    this.port = port;
    this.app = express();
    this.setupMiddleware();
    this.setupRoutes();
  }

  private setupMiddleware() {
    this.app.use(cors());
    this.app.use(express.json({ limit: '50mb' }));
    this.app.use((req, res, next) => {
      logger.debug(`${req.method} ${req.path}`, {
        body: req.body,
        headers: req.headers
      });
      next();
    });
  }

  private setupRoutes() {
    // Health check endpoints
    this.app.get('/health', (req: Request, res: Response) => {
      res.json({
        status: 'healthy',
        timestamp: new Date().toISOString()
      });
    });

    this.app.get('/ready', (req: Request, res: Response) => {
      if (this.isReady) {
        res.json({
          status: 'ready',
          transport: 'http',
          timestamp: new Date().toISOString()
        });
      } else {
        res.status(503).json({
          status: 'not ready',
          timestamp: new Date().toISOString()
        });
      }
    });

    // Metrics endpoint (basic)
    this.app.get('/metrics', (req: Request, res: Response) => {
      res.json({
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        timestamp: new Date().toISOString()
      });
    });

    // MCP endpoint
    this.app.post('/mcp', async (req: Request, res: Response) => {
      if (!this.mcpServer) {
        res.status(503).json({
          jsonrpc: '2.0',
          error: {
            code: ErrorCode.InternalError,
            message: 'MCP server not initialized'
          },
          id: req.body.id
        });
        return;
      }

      try {
        const request = req.body as JSONRPCRequest;

        // Process the request through MCP server
        const response = await this.processRequest(request);

        res.json(response);
      } catch (error) {
        logger.error('Error processing MCP request:', error);
        res.status(500).json({
          jsonrpc: '2.0',
          error: {
            code: ErrorCode.InternalError,
            message: error instanceof Error ? error.message : 'Unknown error'
          },
          id: req.body.id
        });
      }
    });

    // User agent monitoring endpoint
    this.app.get('/user-agent', async (req: Request, res: Response) => {
      const { getCurrentUserAgentProfile } = await import('../browser/connection.js');
      const profile = getCurrentUserAgentProfile();

      res.json({
        current: profile ? {
          name: profile.name,
          userAgent: profile.userAgent,
          deviceType: profile.deviceType,
          viewport: profile.viewport
        } : null,
        persona: process.env.TRAFFIC_PERSONA || 'casual'
      });
    });

    // Root endpoint for basic info
    this.app.get('/', (req: Request, res: Response) => {
      res.json({
        name: 'Puppeteer MCP Server',
        version: '0.7.2',
        transport: 'http',
        endpoints: {
          mcp: '/mcp',
          health: '/health',
          ready: '/ready',
          metrics: '/metrics',
          userAgent: '/user-agent'
        }
      });
    });
  }

  private async processRequest(request: JSONRPCRequest): Promise<JSONRPCResponse> {
    return new Promise((resolve) => {
      // Create a mock response handler
      const handleResponse = (response: JSONRPCResponse) => {
        resolve(response);
      };

      // Process the request
      // This will be connected to the actual MCP server handlers
      this.handleMCPRequest(request, handleResponse);
    });
  }

  private handleMCPRequest(request: JSONRPCRequest, callback: (response: JSONRPCResponse) => void) {
    // This method will be overridden when connecting to MCP server
    // For now, return a method not found error
    callback({
      jsonrpc: '2.0',
      id: request.id!,
      result: {}
    } as any);
  }

  async start(): Promise<void> {
    return new Promise((resolve) => {
      this.server = this.app.listen(this.port, () => {
        logger.info(`HTTP transport listening on port ${this.port}`);
        this.isReady = true;
        resolve();
      });
    });
  }

  async stop(): Promise<void> {
    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => {
          logger.info('HTTP transport stopped');
          this.isReady = false;
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  setMCPServer(server: Server) {
    this.mcpServer = server;
  }

  // Connect method to integrate with MCP SDK
  async connect(server: Server): Promise<void> {
    this.setMCPServer(server);

    // Override the handleMCPRequest to use actual server
    this.handleMCPRequest = async (request: JSONRPCRequest, callback: (response: JSONRPCResponse) => void) => {
      try {
        // The server should handle the request based on registered handlers
        const handlers = (server as any).handlers;
        const handler = handlers.get(request.method);

        if (handler) {
          const result = await handler(request.params);
          callback({
            jsonrpc: '2.0',
            result,
            id: request.id!
          });
        } else {
          callback({
            jsonrpc: '2.0',
            id: request.id!,
            result: {}
          } as any);
        }
      } catch (error) {
        logger.error(`Error handling request ${request.method}:`, error);
        callback({
          jsonrpc: '2.0',
          id: request.id!,
          result: {}
        } as any);
      }
    };

    await this.start();
  }
}