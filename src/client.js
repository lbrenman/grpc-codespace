const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const readline = require('readline');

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

const TARGET = process.env.GRPC_TARGET || 'localhost:50051';

const productClient = new proto.ProductService(TARGET, grpc.credentials.createInsecure());
const orderClient = new proto.OrderService(TARGET, grpc.credentials.createInsecure());
const chatClient = new proto.ChatService(TARGET, grpc.credentials.createInsecure());

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

function prompt(q) {
  return new Promise((res) => rl.question(q, res));
}

// ─── Demo functions ─────────────────────────────────────────────

async function demoCreateProduct() {
  return new Promise((resolve, reject) => {
    productClient.CreateProduct(
      { name: 'Demo Widget', category: 'Electronics', price: 19.99, stock: 50 },
      (err, product) => {
        if (err) return reject(err);
        console.log('\n✅ Created product:', JSON.stringify(product, null, 2));
        resolve(product);
      }
    );
  });
}

async function demoGetProduct(id) {
  return new Promise((resolve, reject) => {
    productClient.GetProduct({ id }, (err, product) => {
      if (err) return reject(err);
      console.log('\n✅ Got product:', JSON.stringify(product, null, 2));
      resolve(product);
    });
  });
}

async function demoListProducts() {
  return new Promise((resolve) => {
    console.log('\n📡 Streaming products (category=Electronics)...');
    const call = productClient.ListProducts({ category: 'Electronics', max_price: 0 });
    const results = [];
    call.on('data', (product) => {
      console.log(`  ← ${product.name} ($${product.price})`);
      results.push(product);
    });
    call.on('end', () => {
      console.log(`✅ Stream complete: ${results.length} products received`);
      resolve(results);
    });
    call.on('error', (err) => {
      console.error('Stream error:', err.message);
      resolve([]);
    });
  });
}

async function demoBulkCreate() {
  return new Promise((resolve) => {
    console.log('\n📤 Client streaming: bulk creating 3 products...');
    const call = productClient.BulkCreateProducts((err, response) => {
      if (err) {
        console.error('Bulk create error:', err.message);
        return resolve(null);
      }
      console.log(`✅ Bulk create complete:`, JSON.stringify(response, null, 2));
      resolve(response);
    });

    const items = [
      { name: 'Bulk Item A', category: 'Test', price: 10.0, stock: 100 },
      { name: 'Bulk Item B', category: 'Test', price: 20.0, stock: 200 },
      { name: 'Bulk Item C', category: 'Test', price: 30.0, stock: 300 },
    ];

    let i = 0;
    const interval = setInterval(() => {
      if (i >= items.length) {
        clearInterval(interval);
        call.end();
        return;
      }
      console.log(`  → Sending: ${items[i].name}`);
      call.write(items[i]);
      i++;
    }, 500);
  });
}

async function demoCreateAndWatchOrder() {
  // First get a product to order
  const allProducts = [...require('./store').products.values()];
  if (allProducts.length === 0) {
    console.log('No products available. Create one first.');
    return;
  }
  const product = allProducts[0];

  // Create order
  const order = await new Promise((resolve, reject) => {
    orderClient.CreateOrder(
      { product_id: product.id, quantity: 1, customer_name: 'Demo Customer' },
      (err, order) => {
        if (err) return reject(err);
        console.log('\n✅ Created order:', JSON.stringify(order, null, 2));
        resolve(order);
      }
    );
  });

  // Watch status
  return new Promise((resolve) => {
    console.log('\n📡 Watching order status updates...');
    const call = orderClient.WatchOrderStatus({ order_id: order.id });
    call.on('data', (update) => {
      console.log(`  ← [${update.status}] ${update.message} (${update.timestamp})`);
    });
    call.on('end', () => {
      console.log('✅ Order status stream complete');
      resolve();
    });
    call.on('error', (err) => {
      console.error('Watch error:', err.message);
      resolve();
    });
  });
}

async function demoBidiChat() {
  return new Promise((resolve) => {
    console.log('\n💬 Bidirectional chat (type messages, "quit" to exit)...');
    const call = chatClient.Chat();

    call.on('data', (message) => {
      console.log(`  ← [${message.user}]: ${message.text}`);
    });

    call.on('end', () => {
      console.log('✅ Chat stream ended');
      resolve();
    });

    call.on('error', (err) => {
      if (err.code !== grpc.status.CANCELLED) {
        console.error('Chat error:', err.message);
      }
      resolve();
    });

    const chatInput = readline.createInterface({ input: process.stdin, output: process.stdout });
    const askChat = () => {
      chatInput.question('you> ', (text) => {
        if (text.toLowerCase() === 'quit') {
          call.end();
          chatInput.close();
          return;
        }
        call.write({ user: 'cli-user', text, timestamp: new Date().toISOString() });
        askChat();
      });
    };
    askChat();
  });
}

// ─── Menu ───────────────────────────────────────────────────────

async function main() {
  console.log(`
╔══════════════════════════════════════════════════════╗
║              gRPC Client — Demo Menu                 ║
║          Target: ${TARGET.padEnd(34)}║
╠══════════════════════════════════════════════════════╣
║  1. Create a product           (unary)               ║
║  2. Get a product              (unary)               ║
║  3. List products              (server streaming)    ║
║  4. Bulk create products       (client streaming)    ║
║  5. Create & watch order       (server streaming)    ║
║  6. Chat                       (bidi streaming)      ║
║  0. Exit                                             ║
╚══════════════════════════════════════════════════════╝
  `);

  while (true) {
    const choice = await prompt('\nChoose (0-6): ');
    try {
      switch (choice.trim()) {
        case '1':
          await demoCreateProduct();
          break;
        case '2': {
          const id = await prompt('Product ID: ');
          await demoGetProduct(id.trim());
          break;
        }
        case '3':
          await demoListProducts();
          break;
        case '4':
          await demoBulkCreate();
          break;
        case '5':
          await demoCreateAndWatchOrder();
          break;
        case '6':
          await demoBidiChat();
          break;
        case '0':
          console.log('Bye!');
          rl.close();
          process.exit(0);
        default:
          console.log('Invalid choice');
      }
    } catch (err) {
      console.error('Error:', err.message);
    }
  }
}

main();
