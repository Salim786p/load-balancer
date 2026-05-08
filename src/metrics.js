/**
 * metrics.js
 * Tracks request counts per node and overall stats.
 */

class Metrics {
  constructor() {
    this.requestsPerNode = {};  // { "Node-A": 5, "Node-B": 3 }
    this.totalRequests = 0;
    this.startTime = new Date();
    this.recentLogs = [];       // Last 50 request logs
  }

  // Record a successful routing event
  record(ip, nodeName) {
    this.totalRequests++;

    if (!this.requestsPerNode[nodeName]) {
      this.requestsPerNode[nodeName] = 0;
    }
    this.requestsPerNode[nodeName]++;

    const logEntry = {
      timestamp: new Date().toISOString(),
      ip,
      routedTo: nodeName
    };

    this.recentLogs.push(logEntry);
    if (this.recentLogs.length > 50) this.recentLogs.shift(); // Keep last 50
  }

  // Get a full metrics summary
  getSummary(healthStatus) {
    const uptimeSeconds = Math.floor((new Date() - this.startTime) / 1000);

    // Calculate % share per node
    const nodeStats = {};
    for (const [node, count] of Object.entries(this.requestsPerNode)) {
      nodeStats[node] = {
        requests: count,
        percentage: this.totalRequests > 0
          ? ((count / this.totalRequests) * 100).toFixed(1) + "%"
          : "0%",
        healthy: healthStatus[node]?.healthy ?? false
      };
    }

    return {
      totalRequests: this.totalRequests,
      uptimeSeconds,
      nodeStats,
      recentLogs: this.recentLogs.slice(-10) // Last 10 in summary
    };
  }

  // Initialize a node in the metrics map
  addNode(nodeName) {
    if (!this.requestsPerNode[nodeName]) {
      this.requestsPerNode[nodeName] = 0;
    }
  }
}

module.exports = Metrics;