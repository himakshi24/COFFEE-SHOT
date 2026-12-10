const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const User = require('../models/User');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const orderRoutes = require('../routes/orderRoutes');
const {
  closeServer,
  createApp,
  makeToken,
  queryResult,
  request,
  startServer,
} = require('../test-support/httpTestUtils');

const users = new Map([
  ['admin-id', { _id: 'admin-id', role: 'admin' }],
  ['user-id', { _id: 'user-id', role: 'user' }],
]);
const menuItems = [
  { _id: 'item-1', name: 'Latte', price: 4.5, image: '/latte.jpg', isAvailable: true },
  { _id: 'item-2', name: 'Tea', price: 2, image: '/tea.jpg', isAvailable: true },
];
const app = createApp([['/api/orders', orderRoutes]]);
let server;
let baseUrl;
const originals = {
  userFindById: User.findById,
  orderFind: Order.find,
  orderFindById: Order.findById,
  orderCreate: Order.create,
  menuItemFind: MenuItem.find,
};

before(async () => {
  User.findById = (id) => queryResult(users.get(String(id)));
  ({ server, baseUrl } = await startServer(app));
});

after(async () => {
  await closeServer(server);
  User.findById = originals.userFindById;
  Order.find = originals.orderFind;
  Order.findById = originals.orderFindById;
  Order.create = originals.orderCreate;
  MenuItem.find = originals.menuItemFind;
});

test('only admins can list or update orders', async (t) => {
  await t.test('order list requires authentication', async () => {
    const response = await request(baseUrl, 'GET', '/api/orders');
    assert.equal(response.status, 401);
  });

  await t.test('customers cannot list orders', async () => {
    const response = await request(baseUrl, 'GET', '/api/orders', {
      token: makeToken('user-id'),
    });
    assert.equal(response.status, 403);
  });

  await t.test('customers cannot update an order', async () => {
    const response = await request(baseUrl, 'PUT', '/api/orders/order-id', {
      token: makeToken('user-id'),
      body: { status: 'completed' },
    });
    assert.equal(response.status, 403);
  });

  await t.test('admins can update an order', async () => {
    const order = {
      status: 'placed',
      save: async () => {},
    };
    Order.findById = async () => order;
    const response = await request(baseUrl, 'PUT', '/api/orders/order-id', {
      token: makeToken('admin-id'),
      body: { status: 'completed' },
    });
    assert.equal(response.status, 200);
    assert.equal(order.status, 'completed');
  });

  await t.test('admins can list orders', async () => {
    Order.find = () => queryResult([{ _id: 'order-id' }]);
    const response = await request(baseUrl, 'GET', '/api/orders', {
      token: makeToken('admin-id'),
    });
    assert.equal(response.status, 200);
    assert.equal(response.data.data.length, 1);
  });
});

test('guest order placement uses canonical menu data and server-controlled status', async () => {
  let createdOrder;
  MenuItem.find = async () => menuItems;
  Order.create = async (input) => {
    createdOrder = input;
    return input;
  };

  const response = await request(baseUrl, 'POST', '/api/orders', {
    body: {
      customerName: '  Guest  ',
      status: 'completed',
      items: [
        { itemId: 'item-1', name: 'Fake Latte', price: 0.01, quantity: 2, image: 'fake.jpg' },
        { itemId: 'item-2', name: 'Fake Tea', price: 999, quantity: 1 },
      ],
    },
  });

  assert.equal(response.status, 201);
  assert.equal(createdOrder.status, 'placed');
  assert.equal(createdOrder.customerName, 'Guest');
  assert.equal(createdOrder.totalAmount, 11);
  assert.deepEqual(createdOrder.items, [
    { itemId: 'item-1', name: 'Latte', price: 4.5, quantity: 2, image: '/latte.jpg' },
    { itemId: 'item-2', name: 'Tea', price: 2, quantity: 1, image: '/tea.jpg' },
  ]);
});

test('guest orders reject missing menu items and invalid quantities', async (t) => {
  await t.test('unknown menu item', async () => {
    MenuItem.find = async () => [];
    const response = await request(baseUrl, 'POST', '/api/orders', {
      body: { items: [{ itemId: 'missing-item', quantity: 1 }] },
    });
    assert.equal(response.status, 404);
  });

  await t.test('non-positive or fractional quantity', async () => {
    MenuItem.find = async () => [menuItems[0]];
    const response = await request(baseUrl, 'POST', '/api/orders', {
      body: { items: [{ itemId: 'item-1', quantity: 1.5 }] },
    });
    assert.equal(response.status, 400);
  });
});
