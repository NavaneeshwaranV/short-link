import fs from 'fs';
import path from 'path';
import { User, UrlItem, AnalyticsRecord } from './types.js';

interface DatabaseSchema {
  users: User[];
  urls: UrlItem[];
  analytics: AnalyticsRecord[];
}

const DB_FILE_PATH = path.join(process.cwd(), 'db.json');

class DatabaseEngine {
  private db: DatabaseSchema = { users: [], urls: [], analytics: [] };

  constructor() {
    this.init();
  }

  private init() {
    try {
      if (fs.existsSync(DB_FILE_PATH)) {
        const fileContent = fs.readFileSync(DB_FILE_PATH, 'utf-8');
        this.db = JSON.parse(fileContent);
        // Ensure collections exist
        if (!this.db.users) this.db.users = [];
        if (!this.db.urls) this.db.urls = [];
        if (!this.db.analytics) this.db.analytics = [];
      } else {
        this.save();
      }
    } catch (e) {
      console.error('Error initializing db.json, creating a new one...', e);
      this.save();
    }
  }

  private save() {
    try {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(this.db, null, 2), 'utf-8');
    } catch (e) {
      console.error('Error elements could not be written to db.json:', e);
    }
  }

  // --- Users CRUD ---
  public getUsers(): User[] {
    return this.db.users;
  }

  public getUserByEmail(email: string): User | undefined {
    return this.db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  public getUserById(id: string): User | undefined {
    return this.db.users.find(u => u.id === id);
  }

  public insertUser(user: User): User {
    this.db.users.push(user);
    this.save();
    return user;
  }

  // --- URLs CRUD ---
  public getUrls(): UrlItem[] {
    return this.db.urls;
  }

  public getUrlById(id: string): UrlItem | undefined {
    return this.db.urls.find(u => u.id === id);
  }

  public getUrlByShortCode(code: string): UrlItem | undefined {
    // Both custom alias or standard shortCode are treated as routing entry triggers
    return this.db.urls.find(u => u.shortCode === code || u.customAlias === code);
  }

  public getUrlsByUserId(userId: string): UrlItem[] {
    return this.db.urls.filter(u => u.userId === userId);
  }

  public insertUrl(url: UrlItem): UrlItem {
    this.db.urls.push(url);
    this.save();
    return url;
  }

  public updateUrl(id: string, updates: Partial<UrlItem>): UrlItem | undefined {
    const idx = this.db.urls.findIndex(u => u.id === id);
    if (idx === -1) return undefined;
    this.db.urls[idx] = { ...this.db.urls[idx], ...updates };
    this.save();
    return this.db.urls[idx];
  }

  public deleteUrl(id: string): boolean {
    const initialLen = this.db.urls.length;
    this.db.urls = this.db.urls.filter(u => u.id !== id);
    // Also cascade delete analytics
    this.db.analytics = this.db.analytics.filter(a => a.urlId !== id);
    this.save();
    return this.db.urls.length < initialLen;
  }

  // --- Analytics CRUD ---
  public getAnalytics(): AnalyticsRecord[] {
    return this.db.analytics;
  }

  public getAnalyticsByUrlId(urlId: string): AnalyticsRecord[] {
    return this.db.analytics.filter(a => a.urlId === urlId);
  }

  public insertAnalytics(record: AnalyticsRecord): AnalyticsRecord {
    this.db.analytics.push(record);
    this.save();
    return record;
  }
}

export const db = new DatabaseEngine();
