/**
 * server.js
 * Express API server — exposes the load balancer via HTTP endpoints.
 */

const express = require('express');
const {
  LoadBalancer,
  simulateTraffic,
  generateRandomIP,
  healthChecker,
  metrics,
  ring,
  nodes
} = require('./loadBalancer');

const RateLimiter = require('./rateLimiter');

const app = express();
const PORT = 3000;
const rateLimiter = new RateLimiter();

app.use(express.json());

// ─────────────────────────────────────────────
// MIDDLEWARE — Rate Limiter (applied to /route)
// ─────────────────────────────────────────────
function rateLimitMiddleware(req, res, next) {
  const ip = req.body?.ip || req.query.ip || req.ip;

  if (!rateLimiter.isAllowed(ip)) {
    const info = rateLimiter.getInfo(ip);
    return res.status(429).json({
      error: "Rate limit exceeded",
      ip,
      resetsInMs: info.resetsInMs,
      message: `Max 5 requests per 10 seconds per IP`
    });
  }
  next();
}

// ─────────────────────────────────────────────
// ROUTES
// ─────────────────────────────────────────────

/**
 * POST /route
 * Route a specific IP (or auto-generate one) to a node.
 */
app.post('/route', rateLimitMiddleware, (req, res) => {
  const ip = req.body?.ip || generateRandomIP();

  // Basic IP format validation
  const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
  if (!ipPattern.test(ip)) {
    return res.status(400).json({ error: "Invalid IP address format" });
  }

  const node = LoadBalancer(ip);

  if (!node) {
    return res.status(503).json({
      error: "Service Unavailable",
      message: "All nodes are currently unhealthy"
    });
  }

  return res.json({
    success: true,
    ip,
    routedTo: node,
    timestamp: new Date().toISOString()
  });
});

/**
 * POST /simulate
 * Simulate N random requests through the load balancer.
 * Body: { "count": 10 }
 */
app.post('/simulate', (req, res) => {
  const count = parseInt(req.body?.count) || 10;

  if (count < 1 || count > 100) {
    return res.status(400).json({ error: "Count must be between 1 and 100" });
  }

  const results = simulateTraffic(count);
  return res.json({ success: true, requestCount: count, results });
});

/**
 * GET /metrics
 * Returns request stats per node, health status, and recent logs.
 */
app.get('/metrics', (req, res) => {
  const healthStatus = healthChecker.getAllStatus();
  const summary = metrics.getSummary(healthStatus);
  return res.json(summary);
});

/**
 * GET /health
 * Returns health status of all nodes.
 */
app.get('/health', (req, res) => {
  return res.json({
    nodes: healthChecker.getAllStatus(),
    healthyNodes: healthChecker.getHealthyNodes()
  });
});

/**
 * PUT /health/:node
 * Toggle a node's health status.
 * Body: { "healthy": false }
 */
app.put('/health/:node', (req, res) => {
  const { node } = req.params;
  const { healthy } = req.body;

  if (typeof healthy !== 'boolean') {
    return res.status(400).json({ error: '"healthy" must be true or false' });
  }

  const result = healthChecker.setHealth(node, healthy);

  if (result.error) {
    return res.status(404).json(result);
  }

  return res.json({
    success: true,
    message: `${node} is now ${healthy ? 'HEALTHY' : 'UNHEALTHY'}`,
    node,
    healthy
  });
});

/**
 * GET /nodes
 * Returns all registered nodes and their ring positions.
 */
app.get('/nodes', (req, res) => {
  return res.json({
    nodes,
    healthyNodes: healthChecker.getHealthyNodes(),
    ringSize: ring.ring.length
  });
});

// ─────────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n Load Balancer running at http://localhost:${PORT}`);
  console.log(`   Nodes: ${nodes.join(', ')}`);
  console.log(`   Algorithm: Consistent Hashing (weighted)\n`);
  console.log('Endpoints:');
  console.log('  POST /route       → Route an IP to a node');
  console.log('  POST /simulate    → Simulate N random requests');
  console.log('  GET  /metrics     → View request stats dashboard');
  console.log('  GET  /health      → View node health status');
  console.log('  PUT  /health/:node → Toggle node health');
  console.log('  GET  /nodes       → List all nodes\n');
});