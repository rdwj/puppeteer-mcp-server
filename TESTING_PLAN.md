# Testing & Orchestration Plan

## Overview

This document outlines the testing program for the Puppeteer MCP Server deployment, including a local orchestrator that can manage traffic generation and monitor the cyber game exercise.

## Architecture

```mermaid
graph TB
    subgraph "Local Control Center"
        subgraph "Orchestrator"
            Controller[Traffic Controller<br/>Python Script]
            Patterns[Traffic Patterns<br/>YAML Configs]
            Scheduler[Job Scheduler<br/>APScheduler]
        end

        subgraph "Monitoring"
            Dashboard[Streamlit Dashboard<br/>Real-time Monitoring]
            Metrics[Metrics Collector<br/>Prometheus Client]
            Logs[Log Aggregator<br/>WebSocket Stream]
        end

        Controller --> Dashboard
        Metrics --> Dashboard
        Logs --> Dashboard
    end

    subgraph "OpenShift Cluster"
        Route[OpenShift Route<br/>mcp-browser.apps.cluster]
        Service[MCP Browser Service<br/>Load Balancer]
        Pods[Browser Pods<br/>10-100 instances]

        Route --> Service
        Service --> Pods
    end

    Controller -->|HTTP/REST| Route
    Pods -->|Metrics| Metrics
    Pods -->|Logs| Logs

    style Controller fill:#e3f2fd
    style Dashboard fill:#f3e5f5
    style Route fill:#fff3e0
```

## Testing Program Components

### 1. Traffic Orchestrator

A Python-based controller that manages traffic generation patterns:

**Features:**
- Multiple traffic personas (office worker, developer, casual browser)
- Configurable URL lists per persona
- Randomized timing with human-like patterns
- Red team activity injection points
- Coordinated multi-pod control

**Key Capabilities:**
- Start/stop traffic generation
- Adjust traffic intensity
- Switch personas dynamically
- Inject red team traffic at specific times
- Monitor success/failure rates

### 2. Traffic Pattern Configurations

YAML-based pattern definitions for different scenarios:

```yaml
# patterns/office_worker.yaml
persona: office
schedule:
  start_time: "08:00"
  end_time: "17:00"
  peak_hours: [9, 11, 14, 16]

urls:
  frequent:
    - https://outlook.office365.com
    - https://teams.microsoft.com
    - https://sharepoint.com

  occasional:
    - https://news.google.com
    - https://linkedin.com

  rare:
    - https://youtube.com

behavior:
  avg_session_duration: 300  # seconds
  avg_pages_per_session: 10
  scroll_probability: 0.7
  click_probability: 0.3
  form_fill_probability: 0.1
```

### 3. Monitoring Dashboard

Real-time Streamlit dashboard for exercise monitoring:

**Displays:**
- Active browser count
- Traffic generation rate
- Success/failure metrics
- User agent distribution
- Current personas per pod
- Red team activity windows
- Error logs and alerts

**Controls:**
- Start/stop all traffic
- Adjust traffic intensity
- Trigger red team windows
- Rotate user agents
- Export metrics

### 4. Testing Scenarios

#### Scenario A: Baseline Noise Generation
- 50 pods generating normal traffic
- Mixed personas (office, casual, developer)
- No red team activity
- Measure: Baseline metrics, resource usage

#### Scenario B: Red Team Injection
- 45 pods normal traffic
- 5 pods reserved for red team
- Timed injection windows
- Measure: Detection difficulty

#### Scenario C: Peak Load Simulation
- Scale to 100 pods
- Maximum traffic generation
- Stress test infrastructure
- Measure: System limits, failures

#### Scenario D: Persona Rotation
- Start with office traffic
- Transition to evening casual traffic
- Weekend patterns
- Measure: Behavioral realism

## Implementation Plan

### Phase 1: Core Orchestrator (Week 1)

**Files to create:**
```
orchestrator/
├── requirements.txt
├── config.yaml
├── orchestrator.py
├── patterns/
│   ├── office_worker.yaml
│   ├── developer.yaml
│   ├── casual_browser.yaml
│   └── mobile_user.yaml
├── personas/
│   └── url_lists.json
└── utils/
    ├── mcp_client.py
    ├── scheduler.py
    └── metrics.py
```

**Key Components:**
- MCP client wrapper for HTTP communication
- Pattern loader and executor
- Basic scheduling system
- Simple CLI interface

### Phase 2: Monitoring Dashboard (Week 2)

**Files to create:**
```
dashboard/
├── requirements.txt
├── app.py
├── pages/
│   ├── overview.py
│   ├── traffic.py
│   ├── pods.py
│   └── redteam.py
├── components/
│   ├── metrics_charts.py
│   ├── pod_table.py
│   └── control_panel.py
└── static/
    └── style.css
```

**Features:**
- Real-time metrics visualization
- Pod status table
- Traffic control panel
- Red team activity timeline
- Alert system

### Phase 3: Advanced Features (Week 3)

**Additions:**
- Machine learning traffic patterns
- Automated anomaly detection
- Blue team detection simulator
- Performance optimization
- Report generation

## Local Development Setup

### Prerequisites

```bash
# Python environment
python3 -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows

# Install dependencies
pip install -r requirements.txt
```

### Configuration

```yaml
# config.yaml
openshift:
  cluster: https://api.cluster.example.com
  route: mcp-browser.apps.cluster.example.com
  namespace: cyber-game-traffic

orchestrator:
  max_concurrent_requests: 50
  default_timeout: 30
  retry_attempts: 3

monitoring:
  dashboard_port: 8501
  metrics_port: 9090
  log_level: INFO

traffic:
  min_delay: 5  # seconds
  max_delay: 30
  burst_probability: 0.1
```

### Running the Test

```bash
# Start the orchestrator
python orchestrator.py start --config config.yaml

# In another terminal, start the dashboard
streamlit run dashboard/app.py

# Access dashboard at http://localhost:8501
```

## Testing Workflow

```mermaid
sequenceDiagram
    participant Op as Operator
    participant Orch as Orchestrator
    participant Dash as Dashboard
    participant MCP as MCP Servers
    participant Browser as Browsers

    Op->>Orch: Start traffic generation
    Orch->>Orch: Load patterns
    Orch->>MCP: Initialize browsers
    MCP->>Browser: Launch Chrome

    loop Traffic Generation
        Orch->>MCP: Navigate to URL
        MCP->>Browser: Load page
        Browser-->>MCP: Page loaded
        MCP-->>Orch: Success/Failure
        Orch->>Dash: Update metrics
        Dash->>Op: Display status
    end

    Op->>Orch: Inject red team
    Orch->>MCP: Red team traffic
    Note over Browser: Red team activity mixed with normal traffic

    Op->>Dash: View detection rate
    Dash->>Op: Show statistics
```

## Metrics Collection

### Key Performance Indicators (KPIs)

1. **Traffic Generation Metrics**
   - Requests per second
   - Success rate
   - Average response time
   - Error distribution

2. **Resource Utilization**
   - CPU usage per pod
   - Memory consumption
   - Network bandwidth
   - Browser crash rate

3. **Realism Metrics**
   - User agent diversity
   - Timing pattern variance
   - Geographic distribution
   - Session duration distribution

4. **Red Team Effectiveness**
   - Detection rate by blue team
   - Traffic blend quality
   - Timing correlation
   - Behavioral anomalies

### Data Collection Points

```python
metrics = {
    "timestamp": datetime.now(),
    "active_pods": 50,
    "total_requests": 15000,
    "success_rate": 0.98,
    "avg_response_time": 1.2,
    "user_agents": {
        "Chrome/121": 15,
        "Edge/121": 10,
        "Firefox/122": 8,
        "Safari/17": 7,
        "Mobile": 10
    },
    "personas": {
        "office": 20,
        "developer": 10,
        "casual": 15,
        "mobile": 5
    },
    "errors": {
        "timeout": 12,
        "connection": 3,
        "navigation": 5
    }
}
```

## Red Team Integration

### Injection Strategy

1. **Time-based Windows**
   - Scheduled injection periods
   - Random insertion within windows
   - Gradual ramp-up/down

2. **Traffic Blending**
   - Mix red team with normal traffic
   - Maintain persona consistency
   - Avoid pattern anomalies

3. **Coordination Protocol**
   ```python
   async def inject_red_team_activity():
       # Reserve pods for red team
       red_team_pods = reserve_pods(count=5)

       # Load red team URLs
       targets = load_red_team_targets()

       # Execute with normal timing
       for target in targets:
           pod = random.choice(red_team_pods)
           await execute_with_noise(pod, target)
           await random_delay()
   ```

## Success Criteria

### Phase 1: Basic Functionality
- [ ] Orchestrator can control 50+ pods
- [ ] Traffic patterns execute correctly
- [ ] Basic metrics collection works
- [ ] Dashboard displays real-time data

### Phase 2: Advanced Features
- [ ] Red team injection undetectable
- [ ] User agent rotation works
- [ ] Personas behave realistically
- [ ] Resource usage acceptable

### Phase 3: Production Ready
- [ ] 100 pod scalability achieved
- [ ] Blue team detection < 10%
- [ ] System stability > 99%
- [ ] Full monitoring coverage

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Network congestion | Rate limiting, backoff strategies |
| Pod failures | Automatic recovery, health checks |
| Detection by blue team | Improved randomization, ML patterns |
| Resource exhaustion | Auto-scaling, resource limits |
| Orchestrator failure | High availability setup, state persistence |

## Next Steps

1. **Immediate Actions**
   - Create orchestrator skeleton
   - Set up development environment
   - Test MCP HTTP endpoints

2. **Short Term (1-2 weeks)**
   - Complete basic orchestrator
   - Create monitoring dashboard
   - Run initial tests

3. **Medium Term (3-4 weeks)**
   - Add advanced features
   - Integrate with red team tools
   - Performance optimization

4. **Long Term (1-2 months)**
   - ML-based traffic patterns
   - Blue team simulation
   - Production deployment

This testing program provides comprehensive control and monitoring for the cyber game traffic generation system, ensuring effective red team activity masking.