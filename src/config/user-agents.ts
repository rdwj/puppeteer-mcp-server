/**
 * User Agent Management for Traffic Generation
 *
 * Strategy:
 * - Rotate through real, current user agents
 * - Match typical enterprise/corporate distribution
 * - Include mobile agents for realism
 * - Update quarterly to stay current
 */

export interface UserAgentProfile {
  name: string;
  userAgent: string;
  viewport: {
    width: number;
    height: number;
  };
  deviceType: 'desktop' | 'mobile' | 'tablet';
  probability: number; // Weight for selection
}

// Current user agents (Q1 2024 - update quarterly)
export const USER_AGENT_PROFILES: UserAgentProfile[] = [
  // Windows Desktop Browsers (60% of traffic)
  {
    name: 'Windows 11 - Chrome Latest',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    viewport: { width: 1920, height: 1080 },
    deviceType: 'desktop',
    probability: 15
  },
  {
    name: 'Windows 11 - Chrome Previous',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: { width: 1920, height: 1080 },
    deviceType: 'desktop',
    probability: 12
  },
  {
    name: 'Windows 10 - Chrome',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    viewport: { width: 1366, height: 768 },
    deviceType: 'desktop',
    probability: 10
  },
  {
    name: 'Windows 11 - Edge',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36 Edg/121.0.0.0',
    viewport: { width: 1920, height: 1080 },
    deviceType: 'desktop',
    probability: 8
  },
  {
    name: 'Windows 10 - Edge',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0',
    viewport: { width: 1536, height: 864 },
    deviceType: 'desktop',
    probability: 7
  },
  {
    name: 'Windows - Firefox',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:122.0) Gecko/20100101 Firefox/122.0',
    viewport: { width: 1920, height: 1080 },
    deviceType: 'desktop',
    probability: 5
  },
  {
    name: 'Windows - Firefox ESR',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:115.0) Gecko/20100101 Firefox/115.0',
    viewport: { width: 1280, height: 720 },
    deviceType: 'desktop',
    probability: 3
  },

  // macOS Desktop Browsers (20% of traffic)
  {
    name: 'macOS Sonoma - Chrome',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    viewport: { width: 1440, height: 900 },
    deviceType: 'desktop',
    probability: 6
  },
  {
    name: 'macOS Sonoma - Safari',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_2_1) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15',
    viewport: { width: 1440, height: 900 },
    deviceType: 'desktop',
    probability: 5
  },
  {
    name: 'macOS Ventura - Chrome',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: { width: 1680, height: 1050 },
    deviceType: 'desktop',
    probability: 4
  },
  {
    name: 'macOS - Firefox',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14.2) Gecko/20100101 Firefox/122.0',
    viewport: { width: 1440, height: 900 },
    deviceType: 'desktop',
    probability: 3
  },
  {
    name: 'macOS M1 - Chrome',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    viewport: { width: 1512, height: 982 },
    deviceType: 'desktop',
    probability: 2
  },

  // Linux Desktop (5% of traffic)
  {
    name: 'Ubuntu - Chrome',
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    viewport: { width: 1920, height: 1080 },
    deviceType: 'desktop',
    probability: 3
  },
  {
    name: 'Ubuntu - Firefox',
    userAgent: 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:122.0) Gecko/20100101 Firefox/122.0',
    viewport: { width: 1920, height: 1080 },
    deviceType: 'desktop',
    probability: 2
  },

  // Mobile Devices (15% of traffic)
  {
    name: 'iPhone 15 Pro - Safari',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
    viewport: { width: 393, height: 852 },
    deviceType: 'mobile',
    probability: 3
  },
  {
    name: 'iPhone 14 - Safari',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
    viewport: { width: 390, height: 844 },
    deviceType: 'mobile',
    probability: 2
  },
  {
    name: 'Samsung Galaxy S23 - Chrome',
    userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Mobile Safari/537.36',
    viewport: { width: 412, height: 915 },
    deviceType: 'mobile',
    probability: 2
  },
  {
    name: 'Pixel 8 Pro - Chrome',
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Mobile Safari/537.36',
    viewport: { width: 412, height: 915 },
    deviceType: 'mobile',
    probability: 2
  },
  {
    name: 'iPad Pro - Safari',
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
    viewport: { width: 1024, height: 1366 },
    deviceType: 'tablet',
    probability: 2
  },
  {
    name: 'Android Tablet - Chrome',
    userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    viewport: { width: 753, height: 1205 },
    deviceType: 'tablet',
    probability: 2
  },
  {
    name: 'iPhone - Chrome',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/121.0.0.0 Mobile/15E148 Safari/604.1',
    viewport: { width: 375, height: 667 },
    deviceType: 'mobile',
    probability: 2
  }
];

/**
 * Get a random user agent profile based on probability weights
 */
export function getRandomUserAgentProfile(): UserAgentProfile {
  const totalWeight = USER_AGENT_PROFILES.reduce((sum, profile) => sum + profile.probability, 0);
  let random = Math.random() * totalWeight;

  for (const profile of USER_AGENT_PROFILES) {
    random -= profile.probability;
    if (random <= 0) {
      return profile;
    }
  }

  // Fallback (should never reach here)
  return USER_AGENT_PROFILES[0];
}

/**
 * Get user agent profile by device type
 */
export function getUserAgentByDeviceType(deviceType: 'desktop' | 'mobile' | 'tablet'): UserAgentProfile {
  const filtered = USER_AGENT_PROFILES.filter(p => p.deviceType === deviceType);
  if (filtered.length === 0) {
    return USER_AGENT_PROFILES[0];
  }

  const totalWeight = filtered.reduce((sum, profile) => sum + profile.probability, 0);
  let random = Math.random() * totalWeight;

  for (const profile of filtered) {
    random -= profile.probability;
    if (random <= 0) {
      return profile;
    }
  }

  return filtered[0];
}

/**
 * Get a user agent that matches a specific persona
 */
export function getUserAgentForPersona(persona: 'developer' | 'office' | 'casual' | 'mobile'): UserAgentProfile {
  switch (persona) {
    case 'developer':
      // Developers often use Linux or Mac, latest browsers
      const devProfiles = USER_AGENT_PROFILES.filter(p =>
        p.name.includes('Ubuntu') ||
        p.name.includes('macOS') ||
        p.name.includes('Firefox')
      );
      return devProfiles[Math.floor(Math.random() * devProfiles.length)];

    case 'office':
      // Office workers typically use Windows with Chrome or Edge
      const officeProfiles = USER_AGENT_PROFILES.filter(p =>
        p.name.includes('Windows') &&
        (p.name.includes('Chrome') || p.name.includes('Edge'))
      );
      return officeProfiles[Math.floor(Math.random() * officeProfiles.length)];

    case 'mobile':
      // Mobile users
      return getUserAgentByDeviceType('mobile');

    case 'casual':
    default:
      // Mix of everything
      return getRandomUserAgentProfile();
  }
}

/**
 * Browser fingerprint additions for extra realism
 */
export const BROWSER_FEATURES = {
  // Common browser languages (weighted by prevalence)
  languages: [
    ['en-US', 'en'],
    ['en-GB', 'en'],
    ['es-ES', 'es'],
    ['fr-FR', 'fr'],
    ['de-DE', 'de'],
    ['pt-BR', 'pt'],
    ['zh-CN', 'zh'],
    ['ja-JP', 'ja'],
    ['ko-KR', 'ko'],
    ['ru-RU', 'ru']
  ],

  // Common timezones
  timezones: [
    'America/New_York',
    'America/Chicago',
    'America/Denver',
    'America/Los_Angeles',
    'Europe/London',
    'Europe/Paris',
    'Europe/Berlin',
    'Asia/Tokyo',
    'Asia/Shanghai',
    'Australia/Sydney'
  ],

  // Screen resolutions (matching viewport)
  screenResolutions: [
    { width: 1920, height: 1080 },
    { width: 1366, height: 768 },
    { width: 1536, height: 864 },
    { width: 1440, height: 900 },
    { width: 1680, height: 1050 }
  ],

  // WebGL vendor/renderer combinations
  webglVendors: [
    { vendor: 'Intel Inc.', renderer: 'Intel Iris OpenGL Engine' },
    { vendor: 'NVIDIA Corporation', renderer: 'NVIDIA GeForce GTX 1660 Ti/PCIe/SSE2' },
    { vendor: 'ATI Technologies Inc.', renderer: 'AMD Radeon Pro 5500M OpenGL Engine' },
    { vendor: 'Google Inc. (NVIDIA)', renderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0)' }
  ]
};

/**
 * Get random browser features for additional fingerprint diversity
 */
export function getRandomBrowserFeatures() {
  return {
    languages: BROWSER_FEATURES.languages[Math.floor(Math.random() * BROWSER_FEATURES.languages.length)],
    timezone: BROWSER_FEATURES.timezones[Math.floor(Math.random() * BROWSER_FEATURES.timezones.length)],
    webgl: BROWSER_FEATURES.webglVendors[Math.floor(Math.random() * BROWSER_FEATURES.webglVendors.length)]
  };
}