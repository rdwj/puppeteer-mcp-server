import puppeteer, { Browser, Page } from "puppeteer";
import { logger } from "../config/logger.js";
import { dockerConfig, npxConfig, DEFAULT_NAVIGATION_TIMEOUT } from "../config/browser.js";
import { ActiveTab } from "../types/global.js";
import { getRandomUserAgentProfile, getUserAgentForPersona, getRandomBrowserFeatures, UserAgentProfile } from "../config/user-agents.js";

// Global browser instance and current profile
let browser: Browser | undefined;
let page: Page | undefined;
let currentUserAgentProfile: UserAgentProfile | undefined;

// Get current user agent profile for monitoring
export function getCurrentUserAgentProfile(): UserAgentProfile | undefined {
  return currentUserAgentProfile;
}

export async function ensureBrowser(): Promise<Page> {
  if (!browser) {
    logger.info('Launching browser with config:', process.env.DOCKER_CONTAINER ? 'docker' : 'npx');

    // Select a user agent profile for this browser instance
    const persona = process.env.TRAFFIC_PERSONA || 'casual';
    currentUserAgentProfile = persona === 'random'
      ? getRandomUserAgentProfile()
      : getUserAgentForPersona(persona as any);

    logger.info('Selected user agent profile:', {
      name: currentUserAgentProfile.name,
      deviceType: currentUserAgentProfile.deviceType,
      viewport: currentUserAgentProfile.viewport
    });

    // Launch browser with selected user agent
    const launchConfig = process.env.DOCKER_CONTAINER ? dockerConfig : npxConfig;

    // Remove any hardcoded user agent from args and add the selected one
    const filteredArgs = (launchConfig.args || []).filter(arg => !arg.startsWith('--user-agent='));

    browser = await puppeteer.launch({
      ...launchConfig,
      args: [
        ...filteredArgs,
        `--user-agent=${currentUserAgentProfile.userAgent}`,
        `--window-size=${currentUserAgentProfile.viewport.width},${currentUserAgentProfile.viewport.height}`
      ]
    });

    const pages = await browser.pages();
    page = pages[0];

    // Set viewport to match the user agent profile
    await page.setViewport({
      width: currentUserAgentProfile.viewport.width,
      height: currentUserAgentProfile.viewport.height,
      deviceScaleFactor: currentUserAgentProfile.deviceType === 'mobile' ? 2 : 1,
      isMobile: currentUserAgentProfile.deviceType === 'mobile',
      hasTouch: currentUserAgentProfile.deviceType === 'mobile' || currentUserAgentProfile.deviceType === 'tablet'
    });

    // Set default navigation timeout
    await page.setDefaultNavigationTimeout(DEFAULT_NAVIGATION_TIMEOUT);

    // Enable JavaScript
    await page.setJavaScriptEnabled(true);

    // Apply additional browser fingerprinting features
    await applyBrowserFingerprint(page);

    logger.info('Browser launched successfully with user agent masking');
  }
  return page!;
}

/**
 * Apply additional browser fingerprinting to make the browser appear more authentic
 */
async function applyBrowserFingerprint(page: Page): Promise<void> {
  const features = getRandomBrowserFeatures();

  // Override navigator properties to match the user agent
  await page.evaluateOnNewDocument((features, profile) => {
    // Override languages
    Object.defineProperty(navigator, 'languages', {
      get: () => features.languages
    });

    // Override platform based on user agent
    if (profile?.name.includes('Windows')) {
      Object.defineProperty(navigator, 'platform', {
        get: () => 'Win32'
      });
    } else if (profile?.name.includes('macOS')) {
      Object.defineProperty(navigator, 'platform', {
        get: () => 'MacIntel'
      });
    } else if (profile?.name.includes('Linux') || profile?.name.includes('Ubuntu')) {
      Object.defineProperty(navigator, 'platform', {
        get: () => 'Linux x86_64'
      });
    }

    // Override hardware concurrency (CPU cores)
    Object.defineProperty(navigator, 'hardwareConcurrency', {
      get: () => 4 + Math.floor(Math.random() * 5) // 4-8 cores
    });

    // Override device memory
    Object.defineProperty(navigator, 'deviceMemory', {
      get: () => Math.pow(2, Math.floor(Math.random() * 4) + 2) // 4, 8, 16, or 32 GB
    });

    // Remove webdriver flag
    Object.defineProperty(navigator, 'webdriver', {
      get: () => undefined
    });

    // Override plugins to appear more real
    if (profile?.deviceType === 'desktop') {
      Object.defineProperty(navigator, 'plugins', {
        get: () => {
          return {
            length: 3,
            0: { name: 'Chrome PDF Plugin' },
            1: { name: 'Chrome PDF Viewer' },
            2: { name: 'Native Client' }
          };
        }
      });
    }
  }, features, currentUserAgentProfile);

  // Set timezone
  await page.evaluateOnNewDocument((timezone) => {
    // Override timezone
    const originalDateTimeFormat = Intl.DateTimeFormat;
    (Intl as any).DateTimeFormat = function(locales?: any, options?: any) {
      options = { ...options, timeZone: timezone };
      return new originalDateTimeFormat(locales, options);
    };
  }, features.timezone);

  // Add some randomness to behavior
  await page.setDefaultTimeout(DEFAULT_NAVIGATION_TIMEOUT + Math.floor(Math.random() * 5000));
}

export async function getDebuggerWebSocketUrl(port: number = 9222): Promise<string> {
  try {
    const response = await fetch(`http://localhost:${port}/json/version`);
    if (!response.ok) {
      throw new Error(`Failed to fetch debugger info: ${response.statusText}`);
    }
    const data = await response.json();
    if (!data.webSocketDebuggerUrl) {
      throw new Error("No WebSocket debugger URL found. Is Chrome running with --remote-debugging-port?");
    }
    return data.webSocketDebuggerUrl;
  } catch (error) {
    throw new Error(`Failed to connect to Chrome debugging port ${port}: ${(error as Error).message}`);
  }
}

export async function connectToExistingBrowser(
  wsEndpoint: string,
  targetUrl?: string,
  onConsoleMessage?: (logEntry: string) => void
): Promise<Page> {
  logger.info('Connecting to existing browser', { wsEndpoint, targetUrl });
  try {
    // If we have an existing Puppeteer-launched browser, close it
    if (browser && !browser.isConnected()) {
      logger.debug('Closing existing browser connection');
      await browser.close();
      browser = undefined;
      page = undefined;
      currentUserAgentProfile = undefined;
    }

    // Connect to the browser instance with null viewport to maintain browser's viewport
    logger.debug('Establishing connection to browser');
    browser = await puppeteer.connect({
      browserWSEndpoint: wsEndpoint,
      defaultViewport: null
    });
    logger.info('Successfully connected to browser');

    // Get all pages and find non-extension pages
    const pages = await browser.pages();
    const activeTabs: ActiveTab[] = [];

    for (const p of pages) {
      const url = await p.url();
      if (!url.startsWith('chrome-extension://')) {
        const title = await p.title();
        logger.info('Found active webpage:', { url, title });
        activeTabs.push({ page: p, url, title });
      }
    }

    if (activeTabs.length === 0) {
      throw new Error("No active non-extension pages found in the browser");
    }

    // Select appropriate page
    if (targetUrl) {
      // Find the page with matching URL
      const targetTab = activeTabs.find(tab => tab.url === targetUrl);
      page = targetTab ? targetTab.page : activeTabs[0].page;
    } else {
      // Use the first active non-extension page
      page = activeTabs[0].page;
    }

    // Select a random user agent for this session
    currentUserAgentProfile = getRandomUserAgentProfile();

    // Configure page settings with the selected user agent
    await page.setExtraHTTPHeaders({
      'User-Agent': currentUserAgentProfile.userAgent
    });

    logger.info('Applied user agent to existing browser:', {
      name: currentUserAgentProfile.name,
      deviceType: currentUserAgentProfile.deviceType
    });

    // Set up console message handling
    if (onConsoleMessage) {
      page.on("console", (msg) => {
        const logEntry = `[${msg.type()}] ${msg.text()}`;
        onConsoleMessage(logEntry);
      });
    }

    return page;
  } catch (error) {
    throw error;
  }
}

/**
 * Rotate to a new user agent profile (useful for long-running sessions)
 */
export async function rotateUserAgent(): Promise<void> {
  if (!page) {
    logger.warn('Cannot rotate user agent: no active page');
    return;
  }

  // Select a new profile
  const oldProfile = currentUserAgentProfile;
  currentUserAgentProfile = getRandomUserAgentProfile();

  logger.info('Rotating user agent', {
    from: oldProfile?.name,
    to: currentUserAgentProfile.name
  });

  // Apply the new user agent
  await page.setExtraHTTPHeaders({
    'User-Agent': currentUserAgentProfile.userAgent
  });

  // Update viewport if significantly different
  if (oldProfile?.deviceType !== currentUserAgentProfile.deviceType) {
    await page.setViewport({
      width: currentUserAgentProfile.viewport.width,
      height: currentUserAgentProfile.viewport.height,
      deviceScaleFactor: currentUserAgentProfile.deviceType === 'mobile' ? 2 : 1,
      isMobile: currentUserAgentProfile.deviceType === 'mobile',
      hasTouch: currentUserAgentProfile.deviceType === 'mobile' || currentUserAgentProfile.deviceType === 'tablet'
    });
  }
}

export async function closeBrowser(): Promise<void> {
  if (browser) {
    await browser.close();
    browser = undefined;
    page = undefined;
    currentUserAgentProfile = undefined;
  }
}

export function getCurrentPage(): Page | undefined {
  return page;
}