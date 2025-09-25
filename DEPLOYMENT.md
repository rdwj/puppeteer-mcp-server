# OpenShift Deployment Guide

## Overview

This guide provides instructions for deploying the Puppeteer MCP Server to Red Hat OpenShift for cyber game traffic generation.

## Prerequisites

- OpenShift CLI (`oc`) installed and configured
- Access to an OpenShift cluster
- Logged into OpenShift: `oc login <cluster-url>`
- Appropriate permissions to create namespaces and deploy applications

## Architecture

The deployment consists of:
- **MCP Server + Chromium**: Single container with both components
- **HTTP Transport**: RESTful API on port 8080
- **Health Checks**: Liveness and readiness probes
- **Auto-scaling**: HPA for production environments

## Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/merajmehrabi/puppeteer-mcp-server.git
cd puppeteer-mcp-server
```

### 2. Deploy to OpenShift

Use the provided deployment script:

```bash
# Deploy to development
./scripts/deploy-openshift.sh dev

# Deploy to production
./scripts/deploy-openshift.sh prod
```

### 3. Manual Deployment

If you prefer manual deployment:

```bash
# Create namespace
oc create namespace cyber-game-traffic

# Build the container image
oc apply -f manifests/openshift/imagestream.yaml
oc apply -f manifests/openshift/buildconfig.yaml
oc start-build mcp-puppeteer --follow

# Deploy the application
oc apply -k manifests/overlays/prod

# Apply HPA for auto-scaling (production only)
oc apply -f manifests/openshift/hpa.yaml
```

## Testing the Deployment

### 1. Port Forwarding

```bash
oc port-forward svc/mcp-browser-service 8080:8080
```

### 2. Health Check

```bash
curl http://localhost:8080/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-20T10:30:00.000Z"
}
```

### 3. List Available Tools

```bash
curl -X POST http://localhost:8080/mcp \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","method":"tools/list","id":1}'
```

### 4. Navigate to a URL

```bash
curl -X POST http://localhost:8080/mcp \
  -H 'Content-Type: application/json' \
  -d '{
    "jsonrpc": "2.0",
    "method": "tools/call",
    "params": {
      "name": "puppeteer_navigate",
      "arguments": {
        "url": "https://example.com"
      }
    },
    "id": 2
  }'
```

## Environment Configuration

### Development (3 pods, reduced resources)

- Namespace: `cyber-game-traffic-dev`
- Replicas: 3
- Memory: 512Mi request
- CPU: 250m request
- Log Level: debug

### Production (50 pods, full resources)

- Namespace: `cyber-game-traffic`
- Replicas: 50 (auto-scales to 100)
- Memory: 1.5Gi request, 3Gi limit
- CPU: 500m request, 1 limit
- Log Level: info
- HPA enabled

## Building Locally with Podman

For local testing before OpenShift deployment:

```bash
# Build the image
podman build --platform linux/amd64 -t mcp-puppeteer:latest -f Containerfile . --no-cache

# Run locally
podman run -d \
  -p 8080:8080 \
  -p 9222:9222 \
  --name mcp-puppeteer \
  mcp-puppeteer:latest

# Test
curl http://localhost:8080/health
```

## Monitoring

### View Logs

```bash
# View logs from all pods
oc logs -l app=mcp-browser -n cyber-game-traffic

# Follow logs from a specific pod
oc logs -f <pod-name> -n cyber-game-traffic
```

### Check Pod Status

```bash
oc get pods -n cyber-game-traffic
oc describe pod <pod-name> -n cyber-game-traffic
```

### Monitor Resource Usage

```bash
oc adm top pods -n cyber-game-traffic
```

## Troubleshooting

### Pod Fails to Start

1. Check logs: `oc logs <pod-name>`
2. Describe pod: `oc describe pod <pod-name>`
3. Common issues:
   - Insufficient resources: Increase memory/CPU limits
   - Chrome crash: Check Chromium logs in pod

### Chrome Connection Issues

If Chrome fails to connect:
1. Verify Chrome is running: Check `/app/logs/chromium.log` in the pod
2. Test Chrome directly: `curl http://localhost:9222/json/version` from within pod
3. Increase startup timeout in readiness probe

### Build Failures

If the build fails:
1. Check build logs: `oc logs -f bc/mcp-puppeteer`
2. Verify Containerfile syntax
3. Ensure base image is accessible

## Security Considerations

- Runs as non-root user (UID 1001)
- Chrome runs with `--no-sandbox` (required in containers)
- Network policies can be applied to restrict traffic
- Secrets should be mounted via OpenShift Secrets

## Scaling

### Manual Scaling

```bash
oc scale deployment mcp-browser-pool --replicas=20
```

### Auto-scaling Configuration

The HPA is configured to:
- Scale between 10-100 pods
- Target 70% CPU utilization
- Target 80% memory utilization
- Scale up quickly (60s window)
- Scale down slowly (300s window)

## Integration with Traffic Orchestrator

To integrate with your traffic orchestration system:

1. Get the service URL:
```bash
oc get route mcp-browser-route -o jsonpath='{.spec.host}'
```

2. Configure your orchestrator to send requests to:
```
http://<route-url>/mcp
```

3. Use the MCP protocol over HTTP to control browsers

## Cleanup

To remove the deployment:

```bash
# Remove application
oc delete -k manifests/overlays/prod

# Remove build resources
oc delete buildconfig mcp-puppeteer
oc delete imagestream mcp-puppeteer

# Remove namespace (careful!)
oc delete namespace cyber-game-traffic
```

## Support

For issues or questions:
- Check logs: `oc logs -l app=mcp-browser`
- Review pod events: `oc get events`
- File issues: https://github.com/merajmehrabi/puppeteer-mcp-server/issues