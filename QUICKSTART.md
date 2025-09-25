# Quick Start Guide - Traffic Testing Program

## Overview

This guide will help you quickly set up and run the traffic orchestrator and monitoring dashboard to test your Puppeteer MCP Server deployment.

## Prerequisites

- Python 3.8+
- Node.js 18+ (for MCP server)
- OpenShift CLI (`oc`) - for production
- Podman or Docker - for local testing

## Installation

### 1. Install MCP Server Dependencies

```bash
npm install
npm run build
```

### 2. Install Orchestrator Dependencies

```bash
cd orchestrator
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Install Dashboard Dependencies

```bash
cd ../dashboard
pip install -r requirements.txt
```

## Local Testing Setup

### Step 1: Start Local MCP Servers

Open 3 terminals and start test instances:

```bash
# Terminal 1 - MCP Server on port 8080
MCP_TRANSPORT=http MCP_PORT=8080 TRAFFIC_PERSONA=office node dist/index.js

# Terminal 2 - MCP Server on port 8081
MCP_TRANSPORT=http MCP_PORT=8081 TRAFFIC_PERSONA=developer node dist/index.js

# Terminal 3 - MCP Server on port 8082
MCP_TRANSPORT=http MCP_PORT=8082 TRAFFIC_PERSONA=casual node dist/index.js
```

### Step 2: Start the Orchestrator

```bash
cd orchestrator
python orchestrator.py start --config config.yaml --duration 600
```

This will run traffic generation for 10 minutes.

### Step 3: Launch Monitoring Dashboard

```bash
cd dashboard
streamlit run app.py
```

Open browser to http://localhost:8501

## Production Testing (OpenShift)

### Step 1: Deploy to OpenShift

```bash
./scripts/deploy-openshift.sh prod
```

### Step 2: Update Configuration

Edit `orchestrator/config.yaml`:

```yaml
local_mode: false
openshift:
  route: mcp-browser.apps.your-cluster.com
  token: ${OPENSHIFT_TOKEN}
```

### Step 3: Set OpenShift Token

```bash
export OPENSHIFT_TOKEN=$(oc whoami -t)
```

### Step 4: Run Orchestrator

```bash
python orchestrator.py start --config config.yaml
```

## Testing Scenarios

### Scenario 1: Basic Traffic Generation

```bash
# Generate normal traffic for 5 minutes
python orchestrator.py start --duration 300
```

### Scenario 2: Red Team Injection

```bash
# Inject red team activity for 5 minutes
python orchestrator.py redteam --duration 300
```

### Scenario 3: Load Testing

```bash
# Edit config.yaml to increase pods
# orchestrator.num_pods: 100

python orchestrator.py start --duration 600
```

## Using the Dashboard

### Main Features

1. **Real-time Metrics**
   - Requests per second
   - Success rate
   - Active pods
   - Error tracking

2. **Control Panel** (Sidebar)
   - Start/stop traffic
   - Inject red team activity
   - Adjust persona distribution
   - Set refresh rate

3. **Visualizations**
   - Traffic rate timeline
   - User agent distribution
   - Pod status table
   - Red team activity timeline

### Interpreting Results

- **Success Rate > 95%**: System healthy
- **RPS > 40**: Good traffic generation
- **Active Pods**: Should match configuration
- **User Agent Distribution**: Should show variety

## Command Reference

### Orchestrator Commands

```bash
# Start traffic generation
python orchestrator.py start [--config FILE] [--duration SECONDS]

# Inject red team activity
python orchestrator.py redteam [--config FILE] [--duration SECONDS]

# Monitor only (no control)
python orchestrator.py monitor [--config FILE]
```

### Testing Individual MCP Tools

```bash
# Test navigation
curl -X POST http://localhost:8080/mcp \
  -H 'Content-Type: application/json' \
  -d '{
    "jsonrpc": "2.0",
    "method": "tools/call",
    "params": {
      "name": "puppeteer_navigate",
      "arguments": {"url": "https://example.com"}
    },
    "id": 1
  }'

# Test user agent rotation
curl -X POST http://localhost:8080/mcp \
  -H 'Content-Type: application/json' \
  -d '{
    "jsonrpc": "2.0",
    "method": "tools/call",
    "params": {
      "name": "puppeteer_rotate_user_agent",
      "arguments": {}
    },
    "id": 2
  }'
```

## Troubleshooting

### Issue: Orchestrator can't connect to pods

**Solution**: Check that MCP servers are running with HTTP transport:
```bash
curl http://localhost:8080/ready
```

### Issue: Dashboard shows no metrics

**Solution**: Ensure Prometheus metrics are exposed:
```bash
curl http://localhost:9090/metrics
```

### Issue: High error rate

**Solution**: Check MCP server logs:
```bash
# Local
tail -f logs/mcp-puppeteer-*.log

# OpenShift
oc logs -f deployment/mcp-browser-pool
```

### Issue: User agents not rotating

**Solution**: Check persona configuration:
```bash
curl http://localhost:8080/user-agent
```

## Best Practices

1. **Start Small**: Test with 3-5 local pods first
2. **Monitor Resources**: Watch CPU/memory usage
3. **Gradual Scaling**: Increase pods gradually
4. **Time Windows**: Schedule red team during expected activity
5. **Persona Balance**: Mix personas realistically
6. **Error Monitoring**: Set alerts for > 5% error rate

## Example Test Run

```bash
# 1. Start everything
./start-local-test.sh

# 2. Run 10-minute test with red team injection
python orchestrator.py start --duration 600 &
sleep 300
python orchestrator.py redteam --duration 60

# 3. Collect results
python export_metrics.py > test_results.json

# 4. Stop everything
./stop-local-test.sh
```

## Metrics Export

To export metrics for analysis:

```python
# export_metrics.py
import requests
import json

metrics = requests.get('http://localhost:9090/metrics').text
with open('metrics.json', 'w') as f:
    json.dump({'raw': metrics}, f)

print("Metrics exported to metrics.json")
```

## Next Steps

1. **Customize Patterns**: Edit YAML files in `orchestrator/patterns/`
2. **Add URLs**: Update URL lists for your target environment
3. **Tune Timing**: Adjust delays for realistic behavior
4. **Scale Testing**: Gradually increase to 100 pods
5. **Analyze Results**: Use exported metrics to improve detection avoidance

## Support

For issues or questions:
- Check logs in `logs/` directory
- Review pod status in dashboard
- Examine OpenShift events: `oc get events`

Happy testing! 🚀