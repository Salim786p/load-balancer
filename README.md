# Load Balancer

This is my lightweight load balancer prototype built with Node.js and Express. It uses consistent hashing to route requests to backend nodes, handles node health status, applies basic rate limiting, and exposes a small metrics set.

## Getting started

```bash
cd load-balancer
npm install
npm start
```

For development with auto-reload:

```bash
npm run dev
```

The server listens on `http://localhost:3000`.

---

## Available endpoints

### POST `/route`
Route a request to a backend node.

Request body example:

```json
{ "ip": "192.168.1.100" }
```

If `ip` is omitted, the endpoint will generate one automatically.

Response example:

```json
{ "ip": "192.168.1.100", "routedTo": "Node-A", "timestamp": "..." }
```

### POST `/simulate`
Send a batch of simulated requests.

Request body:

```json
{ "count": 10 }
```

### GET `/metrics`
Returns request distribution data and recent routing events.

### GET `/health`
Shows current health status for each backend node.

### PUT `/health/:node`
Update a node's health.

Request body example:

```json
{ "healthy": false }
```

### GET `/nodes`
Returns node details and the current ring information.

---

## How it works

I used consistent hashing to distribute traffic across the ring. Each node is assigned virtual points based on its weight, then requests are mapped to the nearest node in clockwise order.

That makes routing stable: the same IP typically lands on the same node, and if a node is marked unhealthy, the balancer moves to the next healthy candidate.

## Routing weights

By default the nodes are weighted like this:

| Node   | Weight | Approximate share |
|--------|--------|-------------------|
| Node-A | 3      | ~50%              |
| Node-B | 2      | ~33%              |
| Node-C | 1      | ~17%              |

## Rate limiting

A single IP can make up to **5 requests every 10 seconds**. If it exceeds that, the API returns `429 Too Many Requests`.
