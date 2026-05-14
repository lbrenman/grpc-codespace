const { orders, products, uuidv4 } = require('./store');
const grpc = require('@grpc/grpc-js');

function getOrder(call, callback) {
  const order = orders.get(call.request.id);
  if (!order) {
    return callback({
      code: grpc.status.NOT_FOUND,
      message: `Order ${call.request.id} not found`,
    });
  }
  callback(null, order);
}

function createOrder(call, callback) {
  const { product_id, quantity, customer_name } = call.request;

  if (!product_id || !customer_name) {
    return callback({
      code: grpc.status.INVALID_ARGUMENT,
      message: 'product_id and customer_name are required',
    });
  }

  const product = products.get(product_id);
  if (!product) {
    return callback({
      code: grpc.status.NOT_FOUND,
      message: `Product ${product_id} not found`,
    });
  }

  if (product.stock < quantity) {
    return callback({
      code: grpc.status.FAILED_PRECONDITION,
      message: `Insufficient stock. Available: ${product.stock}, requested: ${quantity}`,
    });
  }

  // Decrement stock
  product.stock -= quantity;

  const id = uuidv4();
  const order = {
    id,
    product_id,
    quantity,
    status: 'PENDING',
    customer_name,
    created_at: new Date().toISOString(),
  };
  orders.set(id, order);
  console.log(`Created order: ${id} for "${customer_name}" (${quantity}x ${product.name})`);
  callback(null, order);
}

// Server streaming — simulate order status progression in real time
function watchOrderStatus(call) {
  const { order_id } = call.request;
  const order = orders.get(order_id);

  if (!order) {
    call.destroy({
      code: grpc.status.NOT_FOUND,
      message: `Order ${order_id} not found`,
    });
    return;
  }

  const statuses = [
    { status: 'CONFIRMED', message: 'Order confirmed and payment received' },
    { status: 'PROCESSING', message: 'Order is being prepared' },
    { status: 'SHIPPED', message: 'Order has been shipped' },
    { status: 'OUT_FOR_DELIVERY', message: 'Order is out for delivery' },
    { status: 'DELIVERED', message: 'Order has been delivered' },
  ];

  console.log(`WatchOrderStatus: streaming updates for order ${order_id}`);

  let i = 0;
  const interval = setInterval(() => {
    if (i >= statuses.length) {
      clearInterval(interval);
      call.end();
      return;
    }

    const update = {
      order_id,
      status: statuses[i].status,
      message: statuses[i].message,
      timestamp: new Date().toISOString(),
    };

    // Also update the stored order
    order.status = statuses[i].status;

    call.write(update);
    console.log(`  -> ${update.status}: ${update.message}`);
    i++;
  }, 1500); // 1.5s between status updates

  call.on('cancelled', () => {
    clearInterval(interval);
    console.log(`WatchOrderStatus cancelled for order ${order_id}`);
  });
}

module.exports = { getOrder, createOrder, watchOrderStatus };
