# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Building
```bash
npm run build    # Compile TypeScript to JavaScript and set executable permissions
npm run prepare  # Auto-runs build during npm install
npm run watch    # Watch mode for development (auto-recompile on changes)
```

### Installation and Running
```bash
# Install dependencies
npm install

# Run the server locally after building
node dist/index.js

# For global installation/distribution
npm link  # Creates global symlink for local testing
```

## Architecture Overview

### MCP Server Implementation
This is a Model Context Protocol (MCP) server that provides browser automation via Puppeteer. The server uses STDIO transport for communication and implements resource handlers for screenshots and console logs.

### Connection Management Strategy
The browser connection system (`src/browser/connection.ts`) has two modes:
1. **Standard Mode**: Launches a new Puppeteer browser instance
2. **Active Tab Mode**: Connects to an existing Chrome instance with remote debugging enabled (port 9222)

The connection logic maintains a single global browser instance to avoid resource leaks. When connecting to an existing browser, it automatically closes any Puppeteer-launched instances first.

### Tool Handler Pattern
All tool implementations follow a consistent pattern in `src/tools/handlers.ts`:
- Single entry point `handleToolCall` that dispatches to specific tool implementations
- Each tool returns a `CallToolResult` with content and error status
- Tools handle their own error states and provide user-friendly error messages with troubleshooting steps

### State Management
Global state (`BrowserState` in `src/types/global.ts`) tracks:
- Console logs from browser pages
- Screenshots stored as base64 encoded images
- Resources are exposed via MCP resource handlers with change notifications

### Logging System
Uses Winston with daily rotating file logs:
- Log files in `logs/` directory with 14-day retention
- Structured logging with different levels (debug, info, warn, error)
- Automatic compression of old logs

## Key Implementation Details

### Browser Configuration
- Docker mode uses specific Chrome flags for containerized environments (`--no-sandbox`, `--disable-gpu`)
- Default navigation timeout is 30 seconds
- User agent is explicitly set to avoid detection as automated browser

### Error Recovery
- Connection failures provide detailed instructions for Chrome remote debugging setup
- Navigation failures distinguish between network issues, authentication requirements, and timeouts
- Tool failures include specific troubleshooting suggestions

### Resource Notifications
The server implements MCP resource change notifications to alert clients when:
- New screenshots are captured
- Console logs are generated
This enables real-time updates in the client UI.

## TypeScript Configuration

- Target: ES2015 for module compatibility
- Module system: ES modules with `.js` extensions in imports
- Strict mode enabled for type safety
- Output directory: `dist/`

## Publishing Notes

The package is configured for npm publishing as `puppeteer-mcp-server` with:
- Binary entry point: `mcp-server-puppeteer`
- Files whitelist: only `dist` directory is published
- Executable permissions set during build via shx