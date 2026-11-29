import type { Request } from 'express';

export interface ClientInfo {
  ipAddress: string;
  userAgent: string;
}

export function getClientInfo(req: Request): ClientInfo {
  const forwarded = req.headers['x-forwarded-for'];
  let ipAddress = '127.0.0.1';

  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    ipAddress = forwarded.split(',')[0].trim();
  } else if (Array.isArray(forwarded) && forwarded[0]) {
    ipAddress = forwarded[0].trim();
  } else if (req.socket?.remoteAddress) {
    ipAddress = req.socket.remoteAddress;
  } else if (req.ip) {
    ipAddress = req.ip;
  }

  // Normalize IPv6 loopback
  if (ipAddress === '::1' || ipAddress === '::ffff:127.0.0.1') {
    ipAddress = '127.0.0.1';
  }

  const userAgent = (req.headers['user-agent'] as string) || 'Unknown';

  return { ipAddress, userAgent };
}
