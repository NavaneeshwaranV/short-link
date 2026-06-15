import express from 'express';
import path from 'path';
import os from 'os';
import { createServer as createViteServer } from 'vite';
import QRCode from 'qrcode';
import { db } from './src/db.js';
import { hashPassword, verifyPassword, signToken, verifyToken } from './src/authHelper.js';
import { User, UrlItem, AnalyticsRecord } from './src/types.js';

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static assets
const clientPath = path.join(process.cwd(), 'dist');

// Initialize Vite middleware early
async function setupViteMiddleware() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(clientPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(clientPath, 'index.html'));
    });
  }
}

// Middleware: Authenticate Request
function authenticateToken(req: any, res: any, next: any) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    req.user = null;
    return next();
  }

  const payload = verifyToken(token);
  if (!payload) {
    return res.status(403).json({ error: 'Session expired or invalid token' });
  }

  req.user = payload;
  next();
}

// Helper: Custom short code generator
function generateShortCode(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Sample test countries/cities list for local IP testing
const TEST_GEOGRAPHIES = [
  { country: 'India', city: 'Karur' },
  { country: 'United States', city: 'New York' },
  { country: 'United Kingdom', city: 'London' },
  { country: 'Germany', city: 'Munich' },
  { country: 'Japan', city: 'Tokyo' },
  { country: 'Canada', city: 'Toronto' },
  { country: 'Australia', city: 'Sydney' },
  { country: 'France', city: 'Paris' }
];

// Simple UA parse logic
function parseUserAgent(uaString: string | undefined) {
  if (!uaString) return { browser: 'Chrome', device: 'Desktop' };
  
  let browser = 'Chrome';
  if (uaString.includes('Firefox')) browser = 'Firefox';
  else if (uaString.includes('Safari') && !uaString.includes('Chrome')) browser = 'Safari';
  else if (uaString.includes('Edge') || uaString.includes('Edg')) browser = 'Edge';
  else if (uaString.includes('MSIE') || uaString.includes('Trident')) browser = 'Internet Explorer';
  
  let device = 'Desktop';
  if (/Mobi|Android|iPhone|iPad/i.test(uaString)) {
    device = 'Mobile';
  } else if (/Tablet/i.test(uaString)) {
    device = 'Tablet';
  }
  
  return { browser, device };
}

// API: Auth Register
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const existing = db.getUserByEmail(email);
  if (existing) {
    return res.status(400).json({ error: 'Email already registered' });
  }

  const pHash = hashPassword(password);
  const newUser: User = {
    id: `u_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    name,
    email,
    passwordHash: pHash,
    createdAt: new Date().toISOString()
  };

  db.insertUser(newUser);

  const token = signToken({ id: newUser.id, name: newUser.name, email: newUser.email });
  res.json({
    user: { id: newUser.id, name: newUser.name, email: newUser.email },
    token
  });
});

// API: Auth Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = db.getUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(400).json({ error: 'Invalid email or password' });
  }

  const token = signToken({ id: user.id, name: user.name, email: user.email });
  res.json({
    user: { id: user.id, name: user.name, email: user.email },
    token
  });
});

// API: Get Info of Logged-In User
app.get('/api/auth/me', authenticateToken, (req: any, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  res.json({ user: req.user });
});

// API: URL Create (Authenticated or Anonymous)
app.post('/api/url/create', authenticateToken, async (req: any, res) => {
  let { originalUrl, customAlias, expiryDays } = req.body;
  
  if (!originalUrl) {
    return res.status(400).json({ error: 'Original URL is required' });
  }

  // Normalize url
  if (!/^https?:\/\//i.test(originalUrl)) {
    originalUrl = `https://${originalUrl}`;
  }

  const userId = req.user ? req.user.id : null;

  // Code selection
  let shortCode = '';
  if (customAlias) {
    const cleanAlias = customAlias.trim().replace(/[^a-zA-Z0-9-_]/g, '');
    if (!cleanAlias) {
      return res.status(400).json({ error: 'Custom alias contains invalid characters' });
    }
    
    // Check clash
    const existing = db.getUrlByShortCode(cleanAlias);
    if (existing) {
      return res.status(400).json({ error: 'Custom alias already taken' });
    }
    shortCode = cleanAlias;
  } else {
    // Generate new unique shortcode
    let collision = true;
    while (collision) {
      shortCode = generateShortCode();
      collision = !!db.getUrlByShortCode(shortCode);
    }
  }

  // Calculate Expiry
  let expiryDate: string | null = null;
  if (expiryDays && expiryDays !== 'never') {
    const days = parseInt(expiryDays, 10);
    if (!isNaN(days)) {
      const expDate = new Date();
      expDate.setDate(expDate.getDate() + days);
      expiryDate = expDate.toISOString();
    }
  }

  // Setup short link URL for QR Code
  const baseUrl = process.env.APP_URL || `http://localhost:${PORT}`;
  const shortLink = `${baseUrl}/${shortCode}`;

  // QR Code base64
  let qrCodeDataUrl = '';
  try {
    qrCodeDataUrl = await QRCode.toDataURL(shortLink, {
      margin: 1,
      width: 256,
      color: {
        dark: '#1e293b', // Deep slate
        light: '#ffffff'
      }
    });
  } catch (err) {
    console.error('QR Code error:', err);
  }

  const newUrl: UrlItem = {
    id: `url_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    userId,
    originalUrl,
    shortCode,
    customAlias: customAlias || undefined,
    qrCode: qrCodeDataUrl,
    clickCount: 0,
    expiryDate,
    createdAt: new Date().toISOString()
  };

  db.insertUrl(newUrl);
  res.json(newUrl);
});

// API: Bulk Shorten (supports CSV paste style)
app.post('/api/url/bulk', authenticateToken, async (req: any, res) => {
  const { urls, expiryDays } = req.body; // array of{ originalUrl, customAlias }
  if (!urls || !Array.isArray(urls)) {
    return res.status(400).json({ error: 'Urls array is required for bulk processing' });
  }

  const userId = req.user ? req.user.id : null;
  const createdItems: UrlItem[] = [];
  const baseUrl = process.env.APP_URL || `http://localhost:${PORT}`;

  for (const item of urls.slice(0, 50)) { // limit to 50 at a time for safety
    let originalUrl = item.originalUrl || item.url;
    if (!originalUrl) continue;

    if (!/^https?:\/\//i.test(originalUrl)) {
      originalUrl = `https://${originalUrl}`;
    }

    let customAlias = item.customAlias || item.alias;
    let shortCode = '';

    if (customAlias) {
      const cleanAlias = customAlias.trim().replace(/[^a-zA-Z0-9-_]/g, '');
      const existing = db.getUrlByShortCode(cleanAlias);
      if (existing || !cleanAlias) {
        // If clashing fallback to generated
        let collision = true;
        while (collision) {
          shortCode = generateShortCode();
          collision = !!db.getUrlByShortCode(shortCode);
        }
      } else {
        shortCode = cleanAlias;
      }
    } else {
      let collision = true;
      while (collision) {
        shortCode = generateShortCode();
        collision = !!db.getUrlByShortCode(shortCode);
      }
    }

    let expiryDate: string | null = null;
    if (expiryDays && expiryDays !== 'never') {
      const days = parseInt(expiryDays, 10);
      if (!isNaN(days)) {
        const expDate = new Date();
        expDate.setDate(expDate.getDate() + days);
        expiryDate = expDate.toISOString();
      }
    }

    const shortLink = `${baseUrl}/${shortCode}`;
    let qrCodeDataUrl = '';
    try {
      qrCodeDataUrl = await QRCode.toDataURL(shortLink, {
        margin: 1,
        width: 256,
        color: { dark: '#1e293b', light: '#ffffff' }
      });
    } catch (err) {}

    const newUrl: UrlItem = {
      id: `url_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      userId,
      originalUrl,
      shortCode,
      customAlias: customAlias || undefined,
      qrCode: qrCodeDataUrl,
      clickCount: 0,
      expiryDate,
      createdAt: new Date().toISOString()
    };

    db.insertUrl(newUrl);
    createdItems.push(newUrl);
  }

  res.json({ success: true, count: createdItems.length, items: createdItems });
});

// API: Get URLs (for current authenticated user or anonymous list using ids passed)
app.get('/api/url/all', authenticateToken, (req: any, res) => {
  if (req.user) {
    // Return all authenticated urls
    const list = db.getUrlsByUserId(req.user.id);
    return res.json(list);
  } else {
    // If not authenticated, let client provide visitor local ids to query
    const idsString = req.query.ids;
    if (idsString) {
      const ids = (idsString as string).split(',');
      const list = db.getUrls().filter(u => ids.includes(u.id));
      return res.json(list);
    }
    return res.json([]);
  }
});

// API: Delete URL
app.delete('/api/url/:id', authenticateToken, (req: any, res) => {
  const { id } = req.params;
  const item = db.getUrlById(id);
  if (!item) {
    return res.status(404).json({ error: 'URL not found' });
  }

  // Rule: owner can delete. If link is anonymous, let anyone delete if requested, or limit to current session.
  if (item.userId && (!req.user || req.user.id !== item.userId)) {
    return res.status(403).json({ error: 'You do not have permission to delete this URL' });
  }

  db.deleteUrl(id);
  res.json({ success: true, message: 'URL deleted successfully' });
});

// API: Get Analytics Summary
app.get('/api/analytics/:urlId', authenticateToken, (req: any, res) => {
  const { urlId } = req.params;
  const item = db.getUrlById(urlId);
  if (!item) {
    return res.status(404).json({ error: 'URL not found' });
  }

  // Security check: only link owner can query analytics (if assigned)
  if (item.userId && (!req.user || req.user.id !== item.userId)) {
    return res.status(403).json({ error: 'Unauthorized to view this analytics report' });
  }

  const clicks = db.getAnalyticsByUrlId(urlId);

  // Return formatted structures ready for visual graphics
  // Let's compute statistics dynamically:
  const browsersRecord: Record<string, number> = {};
  const devicesRecord: Record<string, number> = {};
  const countriesRecord: Record<string, number> = {};
  const citiesRecord: Record<string, number> = {};
  const timelineRecord: Record<string, number> = {}; // Format: YYYY-MM-DD

  clicks.forEach(c => {
    // Browser count
    browsersRecord[c.browser] = (browsersRecord[c.browser] || 0) + 1;
    // Device count
    devicesRecord[c.device] = (devicesRecord[c.device] || 0) + 1;
    // Country
    countriesRecord[c.country] = (countriesRecord[c.country] || 0) + 1;
    // City
    citiesRecord[`${c.city}, ${c.country}`] = (citiesRecord[`${c.city}, ${c.country}`] || 0) + 1;
    // Timeline
    const dateStr = c.visitedAt.substring(0, 10);
    timelineRecord[dateStr] = (timelineRecord[dateStr] || 0) + 1;
  });

  const browsers = Object.entries(browsersRecord).map(([name, value]) => ({ name, value }));
  const devices = Object.entries(devicesRecord).map(([name, value]) => ({ name, value }));
  const countries = Object.entries(countriesRecord).map(([name, value]) => ({ name, value }));
  const cities = Object.entries(citiesRecord).map(([name, value]) => ({ name, value }));
  
  // Timeline sorted chronologically
  const timeline = Object.entries(timelineRecord)
    .map(([date, clicks]) => ({ date, clicks }))
    .sort((a, b) => a.date.localeCompare(b.date));

  res.json({
    url: {
      id: item.id,
      originalUrl: item.originalUrl,
      shortCode: item.shortCode,
      customAlias: item.customAlias,
      clickCount: item.clickCount,
      expiryDate: item.expiryDate,
      createdAt: item.createdAt,
    },
    totalClicks: clicks.length,
    analytics: {
      browsers,
      devices,
      countries,
      cities,
      timeline,
      raw: clicks.slice(-100) // latest 100 raw entries
    }
  });
});

// REDIRECT API: Catch shortened codes and forward
app.get('/:shortCode', (req, res, next) => {
  const { shortCode } = req.params;
  
  // Skip Vite special routes and standard asset calls or APIs
  if (shortCode === 'api' || shortCode.includes('.') || shortCode === 'assets' || shortCode.startsWith('@')) {
    return next();
  }

  const urlItem = db.getUrlByShortCode(shortCode);
  if (!urlItem) {
    // Render a nice 404 page
    res.setHeader('Content-Type', 'text/html');
    return res.status(404).send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Link Not Found - SmartLink</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <script src="https://cdn.tailwindcss.com"></script>
        </head>
        <body class="bg-gray-50 flex items-center justify-center min-h-screen font-sans">
          <div class="max-w-md w-full bg-white p-8 rounded-2xl shadow-sm text-center border border-gray-100">
            <div class="text-blue-500 w-16 h-16 mx-auto mb-4 bg-blue-50 rounded-full flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-8 h-8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
              </svg>
            </div>
            <h1 class="text-2xl font-bold text-gray-900 mb-2">Short Link Not Found</h1>
            <p class="text-gray-600 mb-6 font-light">The short link URL code <strong>"${shortCode}"</strong> does not exist or has been deleted from our database.</p>
            <a href="/" class="inline-block bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2.5 rounded-xl transition duration-200">
              Create a Short Link
            </a>
          </div>
        </body>
      </html>
    `);
  }

  // Expiry check
  if (urlItem.expiryDate) {
    const expired = new Date(urlItem.expiryDate) < new Date();
    if (expired) {
      res.setHeader('Content-Type', 'text/html');
      return res.status(410).send(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Link Expired - SmartLink</title>
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <script src="https://cdn.tailwindcss.com"></script>
          </head>
          <body class="bg-gray-50 flex items-center justify-center min-h-screen font-sans">
            <div class="max-w-md w-full bg-white p-8 rounded-2xl shadow-sm text-center border border-gray-100">
              <div class="text-red-500 w-16 h-16 mx-auto mb-4 bg-red-50 rounded-full flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-8 h-8">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h1 class="text-2xl font-bold text-gray-900 mb-2">Link Expired</h1>
              <p class="text-gray-600 mb-6 font-light">This short URL reached its configured expiration date on <span class="font-medium">${new Date(urlItem.expiryDate).toLocaleString()}</span>.</p>
              <a href="/" class="inline-block bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2.5 rounded-xl transition duration-200">
                Generate a New Link
              </a>
            </div>
          </body>
        </html>
      `);
    }
  }

  // Track click & record analytics
  const clientIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
  const rawUa = req.headers['user-agent'];
  const { browser, device } = parseUserAgent(rawUa);

  // Dynamic Test Geography fallback if IP is local/internal, or fallback
  let geo = TEST_GEOGRAPHIES[Math.floor(Math.random() * TEST_GEOGRAPHIES.length)];
  
  // Real lookup simulation (can also extend geoip, but to prevent network fails or heavy db parsing, this is highly responsive)
  const newRecord: AnalyticsRecord = {
    id: `click_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    urlId: urlItem.id,
    ipAddress: clientIp,
    country: geo.country,
    city: geo.city,
    browser,
    device,
    visitedAt: new Date().toISOString()
  };

  db.insertAnalytics(newRecord);

  // Update total clickCount
  db.updateUrl(urlItem.id, { clickCount: urlItem.clickCount + 1 });

  // Redirect to user target URL
  res.redirect(302, urlItem.originalUrl);
});

// Start the server
async function startServer() {
  // Setup Vite middleware first (before API routes)
  await setupViteMiddleware();

  app.listen(PORT, "0.0.0.0", () => {
    // Get local IP
    const interfaces = os.networkInterfaces();
    let localIP = 'localhost';
    for (const name of Object.keys(interfaces)) {
      const iface = interfaces[name];
      if (iface) {
        for (const addr of iface) {
          if (addr.family === 'IPv4' && !addr.internal) {
            localIP = addr.address;
            break;
          }
        }
      }
    }

    console.log('\n🚀 SmartLink server is running!\n');
    console.log(`  📱 Local:     http://localhost:${PORT}`);
    console.log(`  🌐 Network:   http://${localIP}:${PORT}`);
    console.log('\n');
  });
}

startServer();
