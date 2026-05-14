const { v4: uuidv4 } = require('uuid');

// ─── In-memory data stores ──────────────────────────────────────

const products = new Map();
const orders = new Map();

// ─── Seed data ──────────────────────────────────────────────────

const seedProducts = [
  { name: 'Wireless Headphones', category: 'Electronics', price: 79.99, stock: 150 },
  { name: 'Mechanical Keyboard', category: 'Electronics', price: 129.99, stock: 75 },
  { name: 'Standing Desk', category: 'Furniture', price: 449.00, stock: 30 },
  { name: 'Ergonomic Chair', category: 'Furniture', price: 599.00, stock: 20 },
  { name: 'USB-C Hub', category: 'Electronics', price: 49.99, stock: 200 },
  { name: 'Desk Lamp', category: 'Lighting', price: 34.99, stock: 100 },
  { name: 'Monitor Arm', category: 'Furniture', price: 89.99, stock: 60 },
  { name: 'Webcam HD', category: 'Electronics', price: 69.99, stock: 90 },
];

function seed() {
  products.clear();
  orders.clear();
  for (const p of seedProducts) {
    const id = uuidv4();
    products.set(id, { id, ...p, created_at: new Date().toISOString() });
  }
  console.log(`Seeded ${products.size} products`);
}

seed();

// ─── Exports ────────────────────────────────────────────────────

module.exports = { products, orders, uuidv4 };
