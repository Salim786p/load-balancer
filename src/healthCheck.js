/**
 * healthCheck.js
 * Tracks which nodes are healthy or unhealthy.
 * Unhealthy nodes are skipped during routing.
 */

class HealthChecker {
  constructor(nodes) {
    // Initialize all nodes as healthy
    this.status = {};
    nodes.forEach(node => {
      this.status[node] = { healthy: true, since: new Date().toISOString() };
    });
  }

  // Mark a node as healthy or unhealthy
  setHealth(nodeName, isHealthy) {
    if (this.status[nodeName] === undefined) {
      return { error: `Node "${nodeName}" not found` };
    }
    this.status[nodeName] = {
      healthy: isHealthy,
      since: new Date().toISOString()
    };
    return { success: true, node: nodeName, healthy: isHealthy };
  }

  // Check if a specific node is healthy
  isHealthy(nodeName) {
    return this.status[nodeName]?.healthy === true;
  }

  // Get all healthy node names
  getHealthyNodes() {
    return Object.keys(this.status).filter(n => this.status[n].healthy);
  }

  // Get full health status of all nodes
  getAllStatus() {
    return this.status;
  }

  // Add a new node (defaults to healthy)
  addNode(nodeName) {
    this.status[nodeName] = { healthy: true, since: new Date().toISOString() };
  }
}

module.exports = HealthChecker;