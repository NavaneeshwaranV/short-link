export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface UrlItem {
  id: string;
  userId: string | null; // null for anonymous shortener
  originalUrl: string;
  shortCode: string;
  customAlias?: string;
  qrCode?: string; // QR code data URL
  clickCount: number;
  expiryDate?: string | null; // ISO string or null
  createdAt: string;
}

export interface AnalyticsRecord {
  id: string;
  urlId: string;
  ipAddress: string;
  country: string;
  city: string;
  browser: string;
  device: string;
  visitedAt: string;
}

export interface AuthState {
  user: {
    id: string;
    name: string;
    email: string;
  } | null;
  token: string | null;
}
