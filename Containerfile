# Use Red Hat UBI9 Node.js base image
FROM registry.redhat.io/ubi9/nodejs-18:latest AS builder

# Switch to root for package installation
USER root

# Install build dependencies
RUN dnf install -y \
    gcc \
    gcc-c++ \
    make \
    python3 \
    && dnf clean all

# Set working directory
WORKDIR /app

# Copy package files
COPY --chown=1001:0 package*.json ./

# Install dependencies as build user
USER 1001
RUN npm ci --production

# Copy application code
COPY --chown=1001:0 . .

# Build TypeScript
RUN npm run build

# Production stage
FROM registry.redhat.io/ubi9/nodejs-18:latest

# Switch to root for system package installation
USER root

# Install Chromium and required dependencies for Puppeteer
RUN dnf install -y \
    chromium \
    chromium-headless \
    nss \
    atk \
    at-spi2-atk \
    cups-libs \
    libdrm \
    libXcomposite \
    libXdamage \
    libXrandr \
    mesa-libgbm \
    pango \
    alsa-lib \
    liberation-fonts \
    fontconfig \
    gtk3 \
    xorg-x11-fonts-100dpi \
    xorg-x11-fonts-75dpi \
    xorg-x11-fonts-cyrillic \
    xorg-x11-fonts-Type1 \
    xorg-x11-fonts-misc \
    && dnf clean all \
    && rm -rf /var/cache/dnf

# Create app directory with proper permissions
WORKDIR /app

# Copy built application from builder stage
COPY --from=builder --chown=1001:0 /app/dist ./dist
COPY --from=builder --chown=1001:0 /app/node_modules ./node_modules
COPY --from=builder --chown=1001:0 /app/package*.json ./

# Create logs directory with proper permissions
RUN mkdir -p /app/logs && \
    chown -R 1001:0 /app/logs && \
    chmod -R 775 /app/logs

# Create scripts directory
RUN mkdir -p /app/scripts

# Create startup script
RUN echo '#!/bin/bash' > /app/scripts/start.sh && \
    echo '' >> /app/scripts/start.sh && \
    echo '# Function to handle shutdown' >> /app/scripts/start.sh && \
    echo 'shutdown() {' >> /app/scripts/start.sh && \
    echo '    echo "Received shutdown signal, stopping services..."' >> /app/scripts/start.sh && \
    echo '    if [ ! -z "$CHROME_PID" ]; then' >> /app/scripts/start.sh && \
    echo '        kill -TERM "$CHROME_PID" 2>/dev/null' >> /app/scripts/start.sh && \
    echo '    fi' >> /app/scripts/start.sh && \
    echo '    if [ ! -z "$MCP_PID" ]; then' >> /app/scripts/start.sh && \
    echo '        kill -TERM "$MCP_PID" 2>/dev/null' >> /app/scripts/start.sh && \
    echo '    fi' >> /app/scripts/start.sh && \
    echo '    exit 0' >> /app/scripts/start.sh && \
    echo '}' >> /app/scripts/start.sh && \
    echo '' >> /app/scripts/start.sh && \
    echo '# Set up signal handlers' >> /app/scripts/start.sh && \
    echo 'trap shutdown SIGTERM SIGINT' >> /app/scripts/start.sh && \
    echo '' >> /app/scripts/start.sh && \
    echo '# Start Chromium in the background with remote debugging enabled' >> /app/scripts/start.sh && \
    echo 'echo "Starting Chromium browser..."' >> /app/scripts/start.sh && \
    echo 'chromium-browser \' >> /app/scripts/start.sh && \
    echo '    --headless \' >> /app/scripts/start.sh && \
    echo '    --no-sandbox \' >> /app/scripts/start.sh && \
    echo '    --disable-setuid-sandbox \' >> /app/scripts/start.sh && \
    echo '    --disable-dev-shm-usage \' >> /app/scripts/start.sh && \
    echo '    --disable-gpu \' >> /app/scripts/start.sh && \
    echo '    --no-first-run \' >> /app/scripts/start.sh && \
    echo '    --no-default-browser-check \' >> /app/scripts/start.sh && \
    echo '    --disable-background-timer-throttling \' >> /app/scripts/start.sh && \
    echo '    --disable-backgrounding-occluded-windows \' >> /app/scripts/start.sh && \
    echo '    --disable-renderer-backgrounding \' >> /app/scripts/start.sh && \
    echo '    --disable-features=TranslateUI \' >> /app/scripts/start.sh && \
    echo '    --disable-ipc-flooding-protection \' >> /app/scripts/start.sh && \
    echo '    --disable-default-apps \' >> /app/scripts/start.sh && \
    echo '    --hide-scrollbars \' >> /app/scripts/start.sh && \
    echo '    --metrics-recording-only \' >> /app/scripts/start.sh && \
    echo '    --mute-audio \' >> /app/scripts/start.sh && \
    echo '    --remote-debugging-port=9222 \' >> /app/scripts/start.sh && \
    echo '    --remote-debugging-address=0.0.0.0 \' >> /app/scripts/start.sh && \
    echo '    --user-data-dir=/tmp/chrome-user-data \' >> /app/scripts/start.sh && \
    echo '    2>&1 | tee /app/logs/chromium.log &' >> /app/scripts/start.sh && \
    echo '' >> /app/scripts/start.sh && \
    echo 'CHROME_PID=$!' >> /app/scripts/start.sh && \
    echo 'echo "Chromium started with PID: $CHROME_PID"' >> /app/scripts/start.sh && \
    echo '' >> /app/scripts/start.sh && \
    echo '# Wait for Chrome to be ready' >> /app/scripts/start.sh && \
    echo 'echo "Waiting for Chrome to be ready..."' >> /app/scripts/start.sh && \
    echo 'for i in {1..30}; do' >> /app/scripts/start.sh && \
    echo '    if curl -s http://localhost:9222/json/version > /dev/null 2>&1; then' >> /app/scripts/start.sh && \
    echo '        echo "Chrome is ready!"' >> /app/scripts/start.sh && \
    echo '        break' >> /app/scripts/start.sh && \
    echo '    fi' >> /app/scripts/start.sh && \
    echo '    if [ $i -eq 30 ]; then' >> /app/scripts/start.sh && \
    echo '        echo "Chrome failed to start after 30 seconds"' >> /app/scripts/start.sh && \
    echo '        exit 1' >> /app/scripts/start.sh && \
    echo '    fi' >> /app/scripts/start.sh && \
    echo '    sleep 1' >> /app/scripts/start.sh && \
    echo 'done' >> /app/scripts/start.sh && \
    echo '' >> /app/scripts/start.sh && \
    echo '# Set environment variables for MCP server' >> /app/scripts/start.sh && \
    echo 'export MCP_TRANSPORT=http' >> /app/scripts/start.sh && \
    echo 'export MCP_PORT=8080' >> /app/scripts/start.sh && \
    echo 'export CHROME_MODE=local' >> /app/scripts/start.sh && \
    echo '' >> /app/scripts/start.sh && \
    echo '# Start the MCP server' >> /app/scripts/start.sh && \
    echo 'echo "Starting MCP server..."' >> /app/scripts/start.sh && \
    echo 'node /app/dist/index.js &' >> /app/scripts/start.sh && \
    echo '' >> /app/scripts/start.sh && \
    echo 'MCP_PID=$!' >> /app/scripts/start.sh && \
    echo 'echo "MCP server started with PID: $MCP_PID"' >> /app/scripts/start.sh && \
    echo '' >> /app/scripts/start.sh && \
    echo '# Wait for either process to exit' >> /app/scripts/start.sh && \
    echo 'wait -n $CHROME_PID $MCP_PID' >> /app/scripts/start.sh && \
    echo '' >> /app/scripts/start.sh && \
    echo '# If one process exits, kill the other' >> /app/scripts/start.sh && \
    echo 'shutdown' >> /app/scripts/start.sh

# Make script executable
RUN chmod +x /app/scripts/start.sh

# Create Chrome user data directory
RUN mkdir -p /tmp/chrome-user-data && \
    chown -R 1001:0 /tmp/chrome-user-data && \
    chmod -R 775 /tmp/chrome-user-data

# Switch to non-root user
USER 1001

# Expose ports
EXPOSE 8080 9222

# Set environment variables
ENV NODE_ENV=production \
    MCP_TRANSPORT=http \
    MCP_PORT=8080 \
    CHROME_MODE=local \
    PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

# Run the startup script
CMD ["/app/scripts/start.sh"]