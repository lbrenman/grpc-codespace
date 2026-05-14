const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');

// Load proto
const PROTO_PATH = path.join(__dirname, '../proto/api.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const proto = grpc.loadPackageDefinition(packageDef).api;

// Import service handlers
const productService = require('./productService');
const orderService = require('./orderService');
const chatService = require('./chatService');

// Create server
const server = new grpc.Server();

// Register services
server.addService(proto.ProductService.service, {
  GetProduct: productService.getProduct,
  CreateProduct: productService.createProduct,
  ListProducts: productService.listProducts,
  BulkCreateProducts: productService.bulkCreateProducts,
});

server.addService(proto.OrderService.service, {
  GetOrder: orderService.getOrder,
  CreateOrder: orderService.createOrder,
  WatchOrderStatus: orderService.watchOrderStatus,
});

server.addService(proto.ChatService.service, {
  Chat: chatService.chat,
});

// Start
const PORT = process.env.GRPC_PORT || '50051';
const HOST = process.env.GRPC_HOST || '0.0.0.0';

server.bindAsync(`${HOST}:${PORT}`, grpc.ServerCredentials.createInsecure(), (err, port) => {
  if (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
  console.log(`
╔══════════════════════════════════════════════════════╗
║           gRPC Server running on port ${port}          ║
╠══════════════════════════════════════════════════════╣
║  Services:                                           ║
║    • ProductService  (unary, server/client stream)   ║
║    • OrderService    (unary, server stream)           ║
║    • ChatService     (bidirectional stream)           ║
╚══════════════════════════════════════════════════════╝
  `);
});
