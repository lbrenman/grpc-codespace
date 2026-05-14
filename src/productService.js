const { products, uuidv4 } = require('./store');
const grpc = require('@grpc/grpc-js');

function getProduct(call, callback) {
  const product = products.get(call.request.id);
  if (!product) {
    return callback({
      code: grpc.status.NOT_FOUND,
      message: `Product ${call.request.id} not found`,
    });
  }
  callback(null, product);
}

function createProduct(call, callback) {
  const { name, category, price, stock } = call.request;
  if (!name) {
    return callback({
      code: grpc.status.INVALID_ARGUMENT,
      message: 'Product name is required',
    });
  }
  const id = uuidv4();
  const product = { id, name, category, price, stock, created_at: new Date().toISOString() };
  products.set(id, product);
  console.log(`Created product: ${name} (${id})`);
  callback(null, product);
}

// Server streaming — streams products matching filters with a delay to demonstrate real streaming
function listProducts(call) {
  const { category, max_price } = call.request;
  const matches = [...products.values()].filter((p) => {
    if (category && p.category.toLowerCase() !== category.toLowerCase()) return false;
    if (max_price > 0 && p.price > max_price) return false;
    return true;
  });

  console.log(`ListProducts stream: sending ${matches.length} products (category=${category || 'all'}, max_price=${max_price || 'none'})`);

  let i = 0;
  const interval = setInterval(() => {
    if (i >= matches.length) {
      clearInterval(interval);
      call.end();
      return;
    }
    call.write(matches[i]);
    i++;
  }, 300); // 300ms between each product to visualize streaming

  call.on('cancelled', () => {
    clearInterval(interval);
    console.log('ListProducts stream cancelled by client');
  });
}

// Client streaming — receive multiple products, return summary
function bulkCreateProducts(call, callback) {
  const ids = [];

  call.on('data', (req) => {
    const id = uuidv4();
    const product = {
      id,
      name: req.name,
      category: req.category,
      price: req.price,
      stock: req.stock,
      created_at: new Date().toISOString(),
    };
    products.set(id, product);
    ids.push(id);
    console.log(`Bulk create: received product "${req.name}"`);
  });

  call.on('end', () => {
    console.log(`Bulk create complete: ${ids.length} products`);
    callback(null, { created_count: ids.length, ids });
  });

  call.on('error', (err) => {
    console.error('Bulk create stream error:', err.message);
  });
}

module.exports = { getProduct, createProduct, listProducts, bulkCreateProducts };
