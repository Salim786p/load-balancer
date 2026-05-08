/**
 * rateLimiter.js
 * Simple in-memory rate limiter.
 * Limits each IP to a max number of requests per time window.
 */

const MAX_REQUESTS = 5;        // Max requests allowed per IP
const WINDOW_MS = 10 * 1000;  // Time window: 10 seconds

class RateLimiter {
  constructor() {
    // { "192.168.1.1": { count: 3, windowStart: timestamp } }
    this.records = {};
  }

  // Returns true if the IP is allowed, false if rate-limited
  isAllowed(ip) {
    const now = Date.now();
    const record = this.records[ip];

    if (!record) {
      // First request from this IP
      this.records[ip] = { count: 1, windowStart: now };
      return true;
    }

    const elapsed = now - record.windowStart;

    if (elapsed > WINDOW_MS) {
      // Window expired — reset the counter
      this.records[ip] = { count: 1, windowStart: now };
      return true;
    }

    if (record.count < MAX_REQUESTS) {
      // Within window and under limit
      record.count++;
      return true;
    }

    // Rate limit exceeded
    return false;
  }

  // Get current rate limit info for an IP
  getInfo(ip) {
    const record = this.records[ip];
    if (!record) return { count: 0, remaining: MAX_REQUESTS };
    const elapsed = Date.now() - record.windowStart;
    if (elapsed > WINDOW_MS) return { count: 0, remaining: MAX_REQUESTS };
    return {
      count: record.count,
      remaining: Math.max(0, MAX_REQUESTS - record.count),
      resetsInMs: WINDOW_MS - elapsed
    };
  }
}

module.exports = RateLimiter;