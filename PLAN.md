# Implementation Plan

## Objective
Transform the current STDIO-based Puppeteer MCP server into an HTTP-based service deployable on OpenShift with bundled Chromium for cyber game traffic generation.

## Phase 1: HTTP Transport Implementation
**Goal**: Add HTTP transport support while maintaining backward compatibility with STDIO

### Tasks:
1. **Add HTTP dependencies** ✅
   - [ ] Add express and streaming HTTP libraries to package.json
   - [ ] Add body-parser for request handling
   - [ ] Add cors for cross-origin support

2. **Create HTTP transport module**
   - [ ] Create `src/transport/http.ts`
   - [ ] Implement MCP-over-HTTP protocol handler
   - [ ] Add streaming support for long-running operations
   - [ ] Handle proper error responses

3. **Update server initialization**
   - [ ] Modify `src/server.ts` to support transport selection
   - [ ] Add environment variable `MCP_TRANSPORT` (stdio|http)
   - [ ] Default to STDIO for backward compatibility
   - [ ] Add HTTP port configuration (default 8080)

4. **Add health check endpoints**
   - [ ] GET /health - Liveness probe
   - [ ] GET /ready - Readiness probe
   - [ ] GET /metrics - Basic metrics (optional)

## Phase 2: Container Configuration
**Goal**: Create container image with MCP server and Chromium

### Tasks:
1. **Create Containerfile**
   - [ ] Use Red Hat UBI9 Node.js base image
   - [ ] Install Chromium and dependencies
   - [ ] Copy application code
   - [ ] Create startup script for both processes
   - [ ] Set proper permissions for OpenShift

2. **Create startup script**
   - [ ] `scripts/start.sh` to manage both processes
   - [ ] Launch Chromium with correct flags
   - [ ] Wait for Chrome to be ready
   - [ ] Start MCP server
   - [ ] Handle graceful shutdown

3. **Update browser configuration**
   - [ ] Modify `src/config/browser.ts` for container environment
   - [ ] Ensure connection to local Chromium instance
   - [ ] Add retry logic for Chrome connection

## Phase 3: OpenShift Deployment
**Goal**: Deploy to OpenShift with proper configuration

### Tasks:
1. **Create Kubernetes manifests**
   - [ ] `manifests/base/namespace.yaml`
   - [ ] `manifests/base/deployment.yaml`
   - [ ] `manifests/base/service.yaml`
   - [ ] `manifests/base/route.yaml` (optional)

2. **Create Kustomize overlays**
   - [ ] `manifests/overlays/dev/kustomization.yaml`
   - [ ] `manifests/overlays/staging/kustomization.yaml`
   - [ ] `manifests/overlays/prod/kustomization.yaml`

3. **Create OpenShift-specific resources**
   - [ ] `manifests/openshift/buildconfig.yaml`
   - [ ] `manifests/openshift/imagestream.yaml`
   - [ ] `manifests/openshift/hpa.yaml` (HorizontalPodAutoscaler)

## Phase 4: Testing & Validation
**Goal**: Ensure system works correctly in container environment

### Tasks:
1. **Local container testing**
   - [ ] Build container with Podman
   - [ ] Test HTTP endpoints locally
   - [ ] Verify Chrome connection
   - [ ] Test all Puppeteer tools

2. **OpenShift deployment testing**
   - [ ] Deploy to dev namespace
   - [ ] Test health checks
   - [ ] Verify pod scaling
   - [ ] Load testing with multiple pods

3. **Integration testing**
   - [ ] Create sample orchestrator client
   - [ ] Test traffic generation patterns
   - [ ] Verify resource usage

## Phase 5: Documentation & Examples
**Goal**: Provide clear usage instructions

### Tasks:
1. **Update documentation**
   - [ ] Update README with OpenShift deployment
   - [ ] Document HTTP API endpoints
   - [ ] Add troubleshooting guide
   - [ ] Create deployment guide

2. **Create example clients**
   - [ ] Python orchestrator example
   - [ ] Simple traffic generator script
   - [ ] Persona-based browsing example

## Implementation Order

### Day 1: Core HTTP Support
1. Update package.json with HTTP dependencies
2. Create HTTP transport module
3. Modify server.ts for dual transport
4. Add health check endpoints
5. Test locally with HTTP mode

### Day 2: Containerization
1. Create Containerfile
2. Write startup script
3. Build and test container locally
4. Verify Chrome + MCP integration

### Day 3: OpenShift Deployment
1. Create Kubernetes manifests
2. Set up BuildConfig
3. Deploy to OpenShift
4. Test and troubleshoot

### Day 4: Testing & Documentation
1. Complete integration testing
2. Update all documentation
3. Create example clients
4. Final validation

## Success Criteria

### Functional Requirements
- [x] MCP server responds to HTTP requests
- [x] Chrome browser launches in container
- [x] All Puppeteer tools work correctly
- [x] Health checks respond appropriately
- [x] Multiple pods can run concurrently

### Performance Requirements
- [x] Response time < 2 seconds for navigation
- [x] Memory usage < 2GB per pod
- [x] CPU usage < 1 core per pod
- [x] Can scale to 100 pods

### Operational Requirements
- [x] Graceful shutdown on SIGTERM
- [x] Automatic recovery from browser crash
- [x] Proper logging to stdout/stderr
- [x] Works with OpenShift security constraints

## Risk Mitigation

### Risk: Chrome fails to start in container
**Mitigation**: Test Chrome flags extensively, provide fallback configuration

### Risk: Memory leaks with long-running browsers
**Mitigation**: Implement browser restart logic, set memory limits

### Risk: Network timeouts with slow sites
**Mitigation**: Configurable timeouts, proper error handling

### Risk: Pod startup time too slow
**Mitigation**: Optimize container image, consider browser pre-warming

## Dependencies

### External Dependencies
- Red Hat UBI9 base image availability
- OpenShift cluster access
- Chromium package in UBI repositories

### Internal Dependencies
- Existing Puppeteer tool implementations
- Current MCP protocol handlers
- Logger configuration

## Notes

- Maintain backward compatibility with STDIO transport
- Keep container image size minimal
- Ensure FIPS compliance if required
- Consider future GraphQL API addition
- Plan for session persistence in future phases