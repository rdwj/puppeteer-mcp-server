# User Agent Masking Strategy

## Overview

This document describes the user agent rotation and browser fingerprinting strategy implemented to avoid detection by blue team monitoring systems during cyber games.

## Problem Statement

Blue teams can easily detect and filter automated traffic by looking for:
- Static user agent strings
- Puppeteer/Selenium fingerprints
- Consistent browser characteristics
- WebDriver flags
- Unrealistic browser configurations

## Solution: Dynamic User Agent Rotation

### 1. Realistic User Agent Distribution

We maintain a weighted pool of 22 current user agent profiles that match real-world browser usage:

- **60% Windows Desktop** (Chrome, Edge, Firefox)
- **20% macOS Desktop** (Chrome, Safari, Firefox)
- **5% Linux Desktop** (Chrome, Firefox)
- **15% Mobile/Tablet** (iOS Safari, Android Chrome)

Each profile includes:
- User agent string
- Matching viewport dimensions
- Device type classification
- Probability weight for selection

### 2. Browser Fingerprint Masking

Beyond user agent strings, we mask multiple browser fingerprints:

```javascript
// Key fingerprints we mask:
- navigator.webdriver (removed)
- navigator.platform (matches OS)
- navigator.languages (randomized)
- navigator.hardwareConcurrency (4-8 cores)
- navigator.deviceMemory (4-32 GB)
- navigator.plugins (realistic plugin list)
- Timezone (randomized from common zones)
- WebGL vendor/renderer
- Screen resolution
```

### 3. Dynamic Rotation

Each pod can rotate its user agent:
- On startup (random or persona-based)
- Via API call (`puppeteer_rotate_user_agent` tool)
- Automatically after X requests (configurable)

## Persona-Based Selection

Pods can be configured with traffic personas via `TRAFFIC_PERSONA` environment variable:

### Available Personas

1. **`random`** (default)
   - Randomly selects from all profiles
   - Maximum diversity
   - Best for general noise generation

2. **`developer`**
   - Prefers Linux/Mac systems
   - Latest browser versions
   - Firefox overrepresented
   - Simulates technical users

3. **`office`**
   - Windows-heavy (90%)
   - Chrome and Edge browsers
   - Standard corporate resolutions
   - Simulates enterprise users

4. **`casual`**
   - Mix of all platforms
   - Include older browser versions
   - More mobile traffic
   - Simulates home users

5. **`mobile`**
   - Only mobile/tablet agents
   - iOS and Android mix
   - Various screen sizes
   - Simulates mobile users

## Detection Avoidance Techniques

### 1. Per-Pod Variation
- Each pod gets a unique user agent on startup
- 50-100 pods = 50-100 different "users"
- Natural distribution follows real-world statistics

### 2. Viewport Matching
- Viewport dimensions match user agent device
- Mobile agents get touch events enabled
- Device scale factor set appropriately

### 3. Behavioral Randomization
- Random delays added to timeouts
- CPU cores vary between 4-8
- Memory reports vary (4, 8, 16, 32 GB)
- Language preferences randomized

### 4. WebDriver Detection Bypass
```javascript
// Remove automation indicators
delete navigator.webdriver
delete window.cdc_adoQpoasnfa76pfcZLmcfl_Array
delete document.$cdc_asdjflasutopfhvcZLmcfl_
```

## Monitoring & Verification

### Check Current User Agent
```bash
curl http://localhost:8080/user-agent
```

Response:
```json
{
  "current": {
    "name": "Windows 11 - Chrome Latest",
    "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)...",
    "deviceType": "desktop",
    "viewport": { "width": 1920, "height": 1080 }
  },
  "persona": "random"
}
```

### Rotate User Agent via MCP
```json
{
  "method": "tools/call",
  "params": {
    "name": "puppeteer_rotate_user_agent",
    "arguments": {}
  }
}
```

## Deployment Configuration

### Random Distribution (Production)
```yaml
env:
- name: TRAFFIC_PERSONA
  value: "random"
```

### Specific Persona (Testing)
```yaml
env:
- name: TRAFFIC_PERSONA
  value: "office"  # Simulate corporate traffic
```

### Mixed Deployment
Deploy different pod groups with different personas:
- 30 pods with `office` persona
- 20 pods with `casual` persona
- 10 pods with `mobile` persona
- 40 pods with `random` persona

## Update Schedule

User agent profiles should be updated quarterly to match current browser versions:
- Q1 2024: Current version
- Next update: Q2 2024

Update process:
1. Check browser usage statistics (StatCounter, etc.)
2. Update version numbers in `src/config/user-agents.ts`
3. Adjust probability weights based on market share
4. Test fingerprint detection on browserleaks.com

## Blue Team Countermeasures

Even with these measures, blue teams might detect us by:
- Traffic patterns (timing, destinations)
- Network characteristics (TTL, packet sizes)
- Behavioral analysis (no mouse movements)
- JavaScript execution patterns

Additional countermeasures to consider:
- Add random mouse movements
- Vary network timing
- Implement realistic scrolling
- Add random link clicking
- Simulate form interactions

## Testing Detection

To verify your user agent masking:

1. **Manual Testing**:
   - Navigate to https://browserleaks.com/javascript
   - Check for WebDriver detection
   - Verify fingerprint diversity

2. **Automated Testing**:
   ```bash
   # Check 10 different pods
   for i in {1..10}; do
     POD=$(oc get pods -l app=mcp-browser -o jsonpath='{.items['$i'].metadata.name}')
     oc exec $POD -- curl http://localhost:8080/user-agent
   done
   ```

3. **Blue Team Simulation**:
   - Set up user agent logging
   - Look for patterns in the logs
   - Verify distribution matches expectations

## Conclusion

This multi-layered approach makes it significantly harder for blue teams to filter out red team traffic:
- Each pod appears as a unique user
- Browser fingerprints match real browsers
- Distribution follows real-world patterns
- Rotation prevents static detection

The system generates noise traffic that is virtually indistinguishable from legitimate users, effectively masking red team operations during cyber exercises.