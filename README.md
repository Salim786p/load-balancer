# Load Balancer — Consistent Hashing (Node.js/Express)

A backend load balancer implementing **Consistent Hashing** with weighted routing,
health checks, rate limiting, and a metrics dashboard.

## Setup

```bash
# 1. Clone / create the project folder
cd load-balancer

# 2. Install dependencies
npm install

# 3. Start the server
npm start

# Or with auto-reload during development
npm run dev
```

Server runs at: `http://localhost:3000`

---

## API Endpoints

### POST `/route`
Route an IP to a node. Omit `ip` to auto-generate one.
```json
POST /route
Body: { "ip": "192.168.1.100" }

Response: { "ip": "192.168.1.100", "routedTo": "Node-A", "timestamp": "..." }
```

### POST `/simulate`
Simulate N random requests.
```json
POST /simulate
Body: { "count": 10 }
```

### GET `/metrics`
View request distribution and recent logs.

### GET `/health`
View which nodes are healthy/unhealthy.

### PUT `/health/:node`
Toggle a node's health.
```json
PUT /health/Node-B
Body: { "healthy": false }
```

### GET `/nodes`
List all nodes and ring info.

---

## Algorithm: Consistent Hashing

- Each node is placed at **10 × weight** virtual points on a 0–999 ring
- An incoming IP is hashed to a ring position
- It is routed to the **nearest node clockwise** on the ring
- Same IP → same node, even if other nodes are added/removed
- If a node is **unhealthy**, the next healthy node on the ring is used (fallback)

## Weighted Routing (default)

| Node   | Weight | Approx. Traffic Share |
|--------|--------|-----------------------|
| Node-A | 3      | ~50%                  |
| Node-B | 2      | ~33%                  |
| Node-C | 1      | ~17%                  |

## Rate Limiting
Each IP is limited to **5 requests per 10 seconds**.
Exceeding this returns HTTP `429 Too Many Requests`.