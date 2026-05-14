# gRPC Codespace

> A multi-service gRPC API demonstrating all four gRPC communication patterns, ready to run in GitHub Codespaces.

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/lbrenman/grpc-codespace)

## Overview

This project is a gRPC server with three services and seven RPC methods covering every gRPC pattern:

| Service | Method | Pattern | Description |
|---|---|---|---|
| **ProductService** | `GetProduct` | Unary | Get a product by ID |
| | `CreateProduct` | Unary | Create a new product |
| | `ListProducts` | Server streaming | Stream products filtered by category/price |
| | `BulkCreateProducts` | Client streaming | Stream in multiple products, get a summary back |
| **OrderService** | `GetOrder` | Unary | Get an order by ID |
| | `CreateOrder` | Unary | Place a new order (decrements stock) |
| | `WatchOrderStatus` | Server streaming | Watch real-time order status progression |
| **ChatService** | `Chat` | Bidirectional streaming | Multi-user chat room with broadcast |

## Quick Start

### Option A — Codespaces (recommended)

1. Click the **Open in GitHub Codespaces** badge above
2. Wait for setup to complete (runs `npm install` automatically)
3. Start the server:
   ```bash
   npm run dev
   ```
4. In a second terminal, run the interactive client:
   ```bash
   npm run client
   ```

### Option B — Local

```bash
git clone https://github.com/lbrenman/grpc-codespace.git
cd grpc-codespace
npm install
npm run dev
# In another terminal:
npm run client
```

## Project Structure

```
grpc-codespace/
├── .devcontainer/
│   └── devcontainer.json       # Codespaces config
├── proto/
│   └── api.proto               # Service & message definitions
├── src/
│   ├── server.js               # Server entry point — loads proto, registers services
│   ├── client.js               # Interactive CLI client with demo menu
│   ├── store.js                # In-memory data store with seed data
│   ├── productService.js       # ProductService handlers
│   ├── orderService.js         # OrderService handlers
│   └── chatService.js          # ChatService handlers (bidi broadcast)
├── package.json
└── README.md
```

## Using the Client

The interactive client (`npm run client`) presents a menu:

```
1. Create a product           (unary)
2. Get a product              (unary)
3. List products              (server streaming)
4. Bulk create products       (client streaming)
5. Create & watch order       (server streaming)
6. Chat                       (bidi streaming)
0. Exit
```

### Server Streaming Demo

Choose option **3** (List products) or **5** (Create & watch order) to see data arrive frame-by-frame with deliberate delays so you can observe true streaming behavior.

### Bidirectional Streaming Demo

Choose option **6** (Chat). Type messages and see server echoes. Open multiple terminals running `npm run client` and choose Chat in each — messages broadcast across all connected clients.

### Client Streaming Demo

Choose option **4** (Bulk create). The client sends 3 products one at a time (500ms apart), then the server responds with a summary once the client stream ends.

## Streaming & Codespaces

**Internal (localhost)** — all streaming patterns work perfectly. The server and client both run inside the Codespace and communicate over `localhost:50051` with native HTTP/2.

**External access** — the Codespaces HTTPS proxy can interfere with long-lived streams. For reliable external streaming, use:

- **ngrok**: `ngrok http 50051 --scheme=h2c` to tunnel raw HTTP/2
- **Cloudflare Tunnel**: similar bypass of the Codespaces proxy

For demos and development, keeping everything inside the Codespace is simplest and fully supports all patterns including bidirectional streaming.

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `GRPC_PORT` | `50051` | Server listen port |
| `GRPC_HOST` | `0.0.0.0` | Server bind address |
| `GRPC_TARGET` | `localhost:50051` | Client connection target |

## Extending

To add a new service:

1. Define the service and messages in `proto/api.proto`
2. Create a handler file in `src/` (e.g., `src/myService.js`)
3. Register it in `src/server.js` with `server.addService()`
4. Add client demo functions in `src/client.js`
