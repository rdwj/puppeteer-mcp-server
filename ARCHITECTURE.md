# Architecture Documentation

## Overview

This document describes the architecture for deploying the Puppeteer MCP Server to OpenShift for cyber game traffic generation. The system simulates realistic human web browsing patterns to mask red team activities during cybersecurity exercises.

## Use Case

In cybersecurity training exercises, red team activities are easily detected when they're the only network traffic. This system generates realistic "noise" traffic by simulating multiple users browsing various websites with human-like behavior patterns.

## High-Level Architecture

```mermaid
graph TB
    subgraph "OpenShift Cluster"
        subgraph "Traffic Orchestrator"
            Agent[Traffic Orchestrator Agent<br/>- URL selection logic<br/>- Timing randomization<br/>- User persona simulation<br/>- Red team coordination]
        end

        Agent -->|MCP Protocol over HTTP| LB

        subgraph "MCP Browser Pool"
            LB[Kubernetes Service<br/>Load Balancer]

            subgraph "Pod 1"
                MCP1[MCP Server<br/>HTTP Transport]
                Chrome1[Chromium Browser<br/>Headless Mode]
                MCP1 -->|localhost:9222| Chrome1
            end

            subgraph "Pod 2"
                MCP2[MCP Server]
                Chrome2[Chromium]
                MCP2 -->|localhost:9222| Chrome2
            end

            subgraph "Pod N"
                MCPN[MCP Server]
                ChromeN[Chromium]
                MCPN -->|localhost:9222| ChromeN
            end

            LB --> MCP1
            LB --> MCP2
            LB --> MCPN
        end
    end

    style Agent fill:#e1f5fe
    style LB fill:#fff3e0
    style MCP1 fill:#f3e5f5
    style Chrome1 fill:#e8f5e9
```

## Component Architecture

### 1. MCP Server Component

```mermaid
graph TD
    subgraph "MCP Server Process"
        HTTP[HTTP Transport Layer<br/>Express + CORS]
        Tools[Tool Handler System]
        Browser[Browser Connection Manager]
        State[State Management]

        HTTP -->|Request Router| Tools
        Tools -->|Execute Commands| Browser
        Browser -->|Update State| State

        Tools --> |Tools| ToolList[- puppeteer_navigate<br/>- puppeteer_screenshot<br/>- puppeteer_click<br/>- puppeteer_fill<br/>- puppeteer_evaluate<br/>- puppeteer_rotate_user_agent]

        State --> |Manages| StateList[- Console logs<br/>- Screenshots<br/>- Session state<br/>- User agent profiles]
    end

    style HTTP fill:#e3f2fd
    style Tools fill:#fce4ec
    style Browser fill:#f3e5f5
    style State fill:#e8f5e9
```

### 2. Container Architecture

```mermaid
graph LR
    subgraph "Container - Red Hat UBI9"
        Base[Base Image: UBI9 Node.js]

        subgraph "Processes"
            Script[start.sh<br/>Process Manager]
            ChromeProc[Chromium Process<br/>Port: 9222]
            MCPProc[MCP Server Process<br/>Port: 8080]

            Script --> ChromeProc
            Script --> MCPProc
        end

        subgraph "Exposed Ports"
            P1[8080: MCP HTTP API]
            P2[9222: Chrome DevTools]
        end
    end

    style Base fill:#ffebee
    style Script fill:#e8eaf6
    style ChromeProc fill:#e0f2f1
    style MCPProc fill:#fff3e0
```

## Deployment Architecture

### OpenShift Resources

```mermaid
graph TD
    subgraph "Namespace: cyber-game-traffic"
        BC[BuildConfig<br/>Source: Git<br/>Strategy: Docker]
        IS[ImageStream<br/>mcp-puppeteer:latest]

        SS[StatefulSet<br/>Replicas: 10-100]
        SVC[Service<br/>Type: ClusterIP<br/>Port: 8080]
        ROUTE[Route - Optional<br/>TLS: Edge]
        HPA[HorizontalPodAutoscaler<br/>Min: 10, Max: 100<br/>CPU Target: 70%]

        BC -->|Builds| IS
        IS -->|Deploys| SS
        SS -->|Exposes| SVC
        SVC -->|Optional| ROUTE
        HPA -->|Scales| SS

        subgraph "Pod Template"
            Container[Container: mcp-browser<br/>Image: mcp-puppeteer:latest<br/>Resources:<br/>- Request: 1Gi RAM, 500m CPU<br/>- Limit: 2Gi RAM, 1 CPU]
        end

        SS --> Container
    end

    style BC fill:#e3f2fd
    style IS fill:#f3e5f5
    style SS fill:#e8f5e9
    style SVC fill:#fff3e0
    style HPA fill:#ffebee
```

## Data Flow

### 1. Traffic Generation Flow

```mermaid
sequenceDiagram
    participant O as Orchestrator
    participant LB as Load Balancer
    participant MCP as MCP Server
    participant P as Puppeteer
    participant C as Chromium
    participant W as Website

    O->>+LB: POST /mcp<br/>{method: "tools/call",<br/>name: "puppeteer_navigate",<br/>url: "https://example.com"}
    LB->>+MCP: Route to available pod
    MCP->>+P: Navigate command
    P->>+C: Chrome DevTools Protocol
    C->>+W: HTTP Request
    W-->>-C: HTML Response
    C-->>-P: Page loaded
    P-->>-MCP: Success result
    MCP-->>-LB: JSON Response
    LB-->>-O: Operation complete
```

### 2. Browser Lifecycle

```mermaid
stateDiagram-v2
    [*] --> ContainerStart
    ContainerStart --> LaunchChrome: start.sh
    LaunchChrome --> ChromeReady: Port 9222
    ContainerStart --> StartMCP: start.sh
    StartMCP --> MCPReady: Port 8080
    ChromeReady --> Connected: MCP connects
    MCPReady --> Connected: Chrome detected
    Connected --> Processing: Ready for requests
    Processing --> Processing: Handle MCP requests
    Processing --> Shutdown: SIGTERM
    Shutdown --> [*]: Graceful stop
```

## User Agent Masking Strategy

```mermaid
graph TD
    subgraph "User Agent Pool"
        Windows[Windows Agents<br/>60% - Chrome/Edge/Firefox]
        Mac[macOS Agents<br/>20% - Chrome/Safari/Firefox]
        Linux[Linux Agents<br/>5% - Chrome/Firefox]
        Mobile[Mobile Agents<br/>15% - iOS/Android]
    end

    subgraph "Persona Selection"
        Random[Random Persona<br/>Maximum diversity]
        Dev[Developer Persona<br/>Linux/Mac heavy]
        Office[Office Persona<br/>Windows heavy]
        Casual[Casual Persona<br/>Mixed platforms]
        MobileP[Mobile Persona<br/>Mobile only]
    end

    subgraph "Browser Fingerprinting"
        UA[User Agent String]
        VP[Viewport Dimensions]
        FP[Navigator Properties]
        WD[WebDriver Removal]
        HW[Hardware Specs]
    end

    Windows --> Random
    Mac --> Random
    Linux --> Dev
    Mobile --> MobileP

    Random --> UA
    Dev --> UA
    Office --> UA

    UA --> FP
    FP --> WD
    WD --> HW

    style Windows fill:#e3f2fd
    style Mac fill:#f3e5f5
    style Linux fill:#fff3e0
    style Mobile fill:#e8f5e9
```

## Security Considerations

### Network Security

```mermaid
graph LR
    subgraph "Security Layers"
        NP[Network Policy<br/>Restrict traffic]
        SCC[Security Context<br/>Non-root UID 1001]
        RBAC[RBAC<br/>Limited permissions]
        TLS[TLS Encryption<br/>Edge termination]
    end

    subgraph "Container Security"
        NoRoot[Non-root User]
        NoSandbox[Chrome --no-sandbox<br/>Required in container]
        Ephemeral[Ephemeral Storage<br/>No persistence]
    end

    NP --> SCC
    SCC --> RBAC
    RBAC --> TLS

    NoRoot --> NoSandbox
    NoSandbox --> Ephemeral

    style NP fill:#ffebee
    style SCC fill:#fce4ec
    style RBAC fill:#f3e5f5
    style TLS fill:#e8eaf6
```

## Scalability

### Horizontal Scaling Strategy

```mermaid
graph TD
    subgraph "Scaling Tiers"
        Light[Light Traffic<br/>10 pods<br/>10 concurrent users<br/>10 Gi RAM, 5 CPU]
        Medium[Medium Traffic<br/>50 pods<br/>50 concurrent users<br/>50-75 Gi RAM, 25-38 CPU]
        Heavy[Heavy Traffic<br/>100 pods<br/>100 concurrent users<br/>100-200 Gi RAM, 50-100 CPU]
    end

    subgraph "Auto-scaling"
        HPA2[HPA Controller]
        Metrics[Metrics Server<br/>CPU: 70% target<br/>Memory: 80% target]
        Scale[Scaling Decision<br/>Up: Fast 60s<br/>Down: Slow 300s]
    end

    Light -->|Load increases| Medium
    Medium -->|Load increases| Heavy

    Metrics --> HPA2
    HPA2 --> Scale
    Scale --> Light

    style Light fill:#e8f5e9
    style Medium fill:#fff3e0
    style Heavy fill:#ffebee
```

## Monitoring & Observability

```mermaid
graph TB
    subgraph "Monitoring Stack"
        subgraph "Metrics"
            Prometheus[Prometheus<br/>Resource metrics]
            Custom[Custom Metrics<br/>Request latency<br/>Success rate]
        end

        subgraph "Logging"
            App[Application Logs<br/>Winston]
            Browser[Browser Console<br/>Chrome logs]
            Container[Container Logs<br/>stdout/stderr]
        end

        subgraph "Health Checks"
            Liveness[/health<br/>Container alive]
            Readiness[/ready<br/>Ready for traffic]
            UserAgent[/user-agent<br/>Current profile]
        end
    end

    Prometheus --> Grafana[Grafana Dashboard]
    Custom --> Grafana
    App --> EFK[EFK Stack]
    Browser --> EFK
    Container --> EFK

    style Prometheus fill:#e3f2fd
    style App fill:#f3e5f5
    style Liveness fill:#e8f5e9
```

## Failure Handling

```mermaid
stateDiagram-v2
    [*] --> Running: Normal Operation

    Running --> PodFailure: Pod crashes
    PodFailure --> Restarting: Kubernetes restarts
    Restarting --> Running: Recovery

    Running --> BrowserCrash: Chrome crashes
    BrowserCrash --> BrowserRestart: MCP detects
    BrowserRestart --> Running: Reconnect

    Running --> NetworkTimeout: Request timeout
    NetworkTimeout --> RetryLogic: Orchestrator retry
    RetryLogic --> Running: Success
    RetryLogic --> CircuitBreaker: Multiple failures
    CircuitBreaker --> [*]: Stop attempts
```

## Future Enhancements

```mermaid
mindmap
  root((Future<br/>Enhancements))
    Session Persistence
      Redis Backend
      Cross-pod Sessions
      State Recovery
    Browser Pooling
      Pre-warmed Browsers
      Connection Pool
      Resource Optimization
    AI Integration
      LLM-driven Browsing
      Realistic Patterns
      Adaptive Behavior
    Geographic Distribution
      Multi-cluster
      Edge Locations
      CDN Integration
    Advanced Metrics
      ML-based Analysis
      Anomaly Detection
      Performance Insights
```

## Deployment Flow

```mermaid
graph LR
    subgraph "CI/CD Pipeline"
        Git[Git Push] --> Build[OpenShift Build]
        Build --> Test[Run Tests]
        Test --> Image[Container Image]
        Image --> Deploy[Deploy to Dev]
        Deploy --> Promote[Promote to Prod]
    end

    subgraph "GitOps with ArgoCD"
        Repo[Git Repository]
        Argo[ArgoCD]
        Cluster[OpenShift Cluster]

        Repo -->|Sync| Argo
        Argo -->|Deploy| Cluster
        Cluster -->|Status| Argo
    end

    style Git fill:#e8f5e9
    style Build fill:#e3f2fd
    style Argo fill:#f3e5f5
```

This architecture provides a robust, scalable solution for generating realistic web traffic to mask red team activities during cybersecurity exercises. The system leverages OpenShift's orchestration capabilities while maintaining realistic browser fingerprints through sophisticated user agent rotation and browser automation.