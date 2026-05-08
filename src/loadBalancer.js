/**
 * loadBalancer.js
 * Core load balancer — integrates consistent hashing, health checks,
 * weighted routing, metrics, and the originally provided helper functions.
 */

const { ConsistentHashRing } = require('./consistentHash');
const HealthChecker = require('./healthCheck');
const Metrics = require('./metrics');

// Random IP generator
function generateRandomIP() {
  return Array.from({ length: 4 }, () => Math.floor(Math.random() * 256)).join(".");
}

// Identify which node received the request (logging)
function identifyNode(ip, selectedNode) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] Incoming IP: ${ip} → Routed to: ${selectedNode}`);
}

// LOAD BALANCER SETUP

// Default nodes with weights (higher weight = more ring slots = more traffic)
const defaultNodes = [
  { name: "Node-A", weight: 3 }, // ~50% traffic
  { name: "Node-B", weight: 2 }, // ~33% traffic
  { name: "Node-C", weight: 1 }, // ~17% traffic
];

const nodes = defaultNodes.map(n => n.name); // ["Node-A", "Node-B", "Node-C"]

// Initialize modules
const ring = new ConsistentHashRing();
const healthChecker = new HealthChecker(nodes);
const metrics = new Metrics();

// Build the ring with weighted nodes
defaultNodes.forEach(({ name, weight }) => {
  ring.addNode(name, weight);
  metrics.addNode(name);
});

// REDESIGNED LOAD BALANCER FUNCTION

/**
 * LoadBalancer — routes an IP to a consistent, healthy node.
 *
 * Strategy: Consistent Hashing
 * - The same IP always maps to the same node (deterministic)
 * - If that node is unhealthy, it falls back to the next healthy node on the ring
 * - Weighted routing: nodes with higher weight get more virtual slots = more traffic
 */
function LoadBalancer(ip) {
  const healthyNodes = healthChecker.getHealthyNodes();

  // Fallback: if ALL nodes are down
  if (healthyNodes.length === 0) {
    console.error(`[ERROR] All nodes are unhealthy! Cannot route IP: ${ip}`);
    return null;
  }

  // Get the consistent node for this IP
  let selectedNode = ring.getNode(ip);

  // If the selected node is unhealthy, walk the ring to find the next healthy one
  if (!healthChecker.isHealthy(selectedNode)) {
    const ringEntries = ring.ring;
    let found = false;

    for (const entry of ringEntries) {
      if (healthChecker.isHealthy(entry.nodeName)) {
        selectedNode = entry.nodeName;
        found = true;
        break;
      }
    }

    if (!found) {
      console.error(`[ERROR] No healthy fallback found for IP: ${ip}`);
      return null;
    }
  }

  // Keep this code to identify which node received the request (provided code)
  identifyNode(ip, selectedNode);

  // Record in metrics
  metrics.record(ip, selectedNode);

  return selectedNode;
}

// SIMULATE TRAFFIC (provided code, integrated)

function simulateTraffic(requestCount = 5) {
  console.log(`\n── Simulating ${requestCount} requests ──`);
  const results = [];

  for (let i = 0; i < requestCount; i++) {
    const ip = generateRandomIP();
    const node = LoadBalancer(ip);
    results.push({ ip, routedTo: node });
  }

  console.log(`── Simulation complete ──\n`);
  return results;
}

module.exports = {
  LoadBalancer,
  simulateTraffic,
  generateRandomIP,
  healthChecker,
  metrics,
  ring,
  nodes
};