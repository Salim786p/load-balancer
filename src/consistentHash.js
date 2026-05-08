/**
 * consistentHash.js
 * Implements a simple consistent hashing ring.
 * Each node is placed at multiple points (virtual nodes) on a 0–999 ring.
 * An IP is hashed to a point on the ring, then routed to the nearest node clockwise.
 */

const VIRTUAL_NODES = 10; // Number of virtual points per node on the ring

// Simple but effective hash: converts a string to a 0–999 integer
function hashKey(key) {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % 1000;
  }
  return hash;
}

class ConsistentHashRing {
  constructor() {
    this.ring = [];   // Array of { position, nodeName }
    this.nodes = [];  // List of node names currently in the ring
  }

  // Add a node (with virtual copies) to the ring
  addNode(nodeName, weight = 1) {
    if (this.nodes.includes(nodeName)) return;
    this.nodes.push(nodeName);

    const copies = VIRTUAL_NODES * weight; // weighted nodes get more slots
    for (let i = 0; i < copies; i++) {
      const position = hashKey(`${nodeName}-${i}`);
      this.ring.push({ position, nodeName });
    }

    // Keep ring sorted by position for binary search
    this.ring.sort((a, b) => a.position - b.position);
  }

  // Remove a node from the ring
  removeNode(nodeName) {
    this.nodes = this.nodes.filter(n => n !== nodeName);
    this.ring = this.ring.filter(entry => entry.nodeName !== nodeName);
  }

  // Get the node for a given IP address
  getNode(ip) {
    if (this.ring.length === 0) return null;

    const ipHash = hashKey(ip);

    // Find the first ring entry with position >= ipHash (clockwise lookup)
    for (const entry of this.ring) {
      if (entry.position >= ipHash) {
        return entry.nodeName;
      }
    }

    // If we passed all points, wrap around to the first node
    return this.ring[0].nodeName;
  }

  // Get all node names in the ring
  getNodes() {
    return [...this.nodes];
  }
}

module.exports = { ConsistentHashRing, hashKey };