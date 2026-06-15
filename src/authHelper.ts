import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'smartlink_ultra_secure_secret_hash_value_12345';

// Native password hashing using PBKDF2/SHA256
export function hashPassword(password: string): string {
  const salt = 'smartlinksalt_';
  const iterations = 1000;
  const keylen = 64;
  const digest = 'sha256';
  return crypto.pbkdf2Sync(password, salt, iterations, keylen, digest).toString('hex');
}

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

// Custom simple JWT implementation using Node's native 'crypto'
// Bypasses extra NPM package dependency compile errors.
export function signToken(payload: object): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const base64Header = Buffer.from(JSON.stringify(header)).toString('base64url');
  
  const enrichedPayload = {
    ...payload,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 24 * 60 * 60, // 24 hours
  };
  const base64Payload = Buffer.from(JSON.stringify(enrichedPayload)).toString('base64url');
  
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${base64Header}.${base64Payload}`)
    .digest('base64url');
    
  return `${base64Header}.${base64Payload}.${signature}`;
}

export function verifyToken(token: string): any {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    
    const [header, payload, signature] = parts;
    
    const expectedSignature = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${header}.${payload}`)
      .digest('base64url');
      
    if (signature !== expectedSignature) return null;
    
    const decodedPayload = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    
    // Check expiry
    if (decodedPayload.exp && decodedPayload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    
    return decodedPayload;
  } catch (e) {
    return null;
  }
}
