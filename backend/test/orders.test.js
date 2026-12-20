const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const User = require('../models/User');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const Offer = require('../models/Offer');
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
  orderFindOneAndDelete: Order.findOneAndDelete,
  orderCreate: Order.create,
  menuItemFind: MenuItem.find,
  offerFind: Offer.find,
};

before(async () => {
  User.findById = (id) => queryResult(users.get(String(id)));
  Offer.find = async () => [];
  ({ server, baseUrl } = await startServer(app));
});

after(async () => {
  await closeServer(server);
  User.findById = originals.userFindById;
  Order.find = originals.orderFind;
  Order.findById = originals.orderFindById;
  Order.findOneAndDelete = originals.orderFindOneAndDelete;
  Order.create = originals.orderCreate;
  MenuItem.find = originals.menuItemFind;
  Offer.find = originals.offerFind;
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
  Order.find = () => queryResult([]);
  Order.create = async (input) => {
    createdOrder = input;
    return input;
  };

  const response = await request(baseUrl, 'POST', '/api/orders', {
    body: {
      customerName: '  Guest  ',
      customerEmail: ' Customer@Example.com ',
      contactNumber: '+91 (987) 654-3210',
      tableNumber: '3, 4',
      guestCount: 5,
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
  assert.equal(createdOrder.customerEmail, 'customer@example.com');
  assert.equal(createdOrder.contactNumber, '+919876543210');
  assert.equal(createdOrder.tableNumber, '3, 4');
  assert.ok(createdOrder.tableReservationUpdatedAt instanceof Date);
  assert.equal(createdOrder.guestCount, 5);
  assert.equal(createdOrder.totalAmount, 11);
  assert.deepEqual(createdOrder.items, [
    { itemId: 'item-1', name: 'Latte', price: 4.5, quantity: 2, image: '/latte.jpg' },
    { itemId: 'item-2', name: 'Tea', price: 2, quantity: 1, image: '/tea.jpg' },
  ]);
});

test('customer website orders use the best active item offer and ignore client prices', async () => {
  let createdOrder;
  const now = Date.now();
  const candidates = [
    { menuItemId: 'item-1', title: '10% off', discountPercent: 10, isActive: true, validUntil: new Date(now + 60000) },
    { menuItemId: 'item-1', title: '20% off', discountPercent: 20, isActive: true, validUntil: new Date(now + 60000) },
    { menuItemId: 'item-1', title: 'Expired offer', discountPercent: 90, isActive: true, validUntil: new Date(now - 60000) },
    { menuItemId: 'item-1', title: 'Inactive offer', discountPercent: 80, isActive: false, validUntil: new Date(now + 60000) },
    { menuItemId: 'item-2', title: 'Unrelated offer', discountPercent: 50, isActive: true, validUntil: new Date(now + 60000) },
  ];
  MenuItem.find = async () => menuItems;
  Offer.find = async (query) => candidates.filter((offer) => (
    query.menuItemId.$in.includes(offer.menuItemId)
    && offer.isActive
    && offer.validUntil >= query.validUntil.$gte
  ));
  Order.find = () => queryResult([]);
  Order.create = async (input) => {
    createdOrder = input;
    return input;
  };

  const response = await request(baseUrl, 'POST', '/api/orders', {
    body: {
      items: [{ itemId: 'item-1', name: 'Fake Latte', price: 999, quantity: 2 }],
    },
  });

  assert.equal(response.status, 201);
  assert.equal(createdOrder.totalAmount, 7.2);
  assert.deepEqual(createdOrder.items[0], {
    itemId: 'item-1',
    name: 'Latte',
    price: 3.6,
    quantity: 2,
    image: '/latte.jpg',
    originalPrice: 4.5,
    discountPercent: 20,
  });
});

test('POS orders keep menu prices and do not apply customer website offers', async () => {
  let createdOrder;
  MenuItem.find = async () => menuItems;
  Offer.find = async () => {
    throw new Error('POS order validation should not query customer offers.');
  };
  Order.find = () => queryResult([]);
  Order.create = async (input) => {
    createdOrder = input;
    return input;
  };

  const response = await request(baseUrl, 'POST', '/api/orders', {
    body: {
      registerId: '123e4567-e89b-12d3-a456-426614174000',
      items: [{ itemId: 'item-1', price: 999, quantity: 1 }],
    },
  });

  assert.equal(response.status, 201);
  assert.equal(createdOrder.totalAmount, 4.5);
  assert.equal(createdOrder.items[0].discountPercent, undefined);
});

test('public table availability excludes reserved tables without returning order details', async (t) => {
  Order.find = () => queryResult([
    {
      _id: 'private-order-id',
      customerName: 'Private Customer',
      status: 'placed',
      tableNumber: '4',
      createdAt: new Date(),
      tableReservationReleasedAt: null,
    },
  ]);
  const response = await request(baseUrl, 'GET', '/api/orders/available-tables');

  assert.equal(response.status, 200);
  assert.deepEqual(response.data.data.availableTables, [
    1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
  ]);
  assert.equal(JSON.stringify(response.data).includes('Private Customer'), false);

  await t.test('a synced reservation becomes available', async () => {
    Order.find = () => queryResult([
      {
        status: 'placed',
        tableNumber: '4',
        createdAt: new Date('2025-01-01T00:00:00.000Z'),
        tableReservationReleasedAt: new Date('2025-01-02T00:00:00.000Z'),
      },
    ]);
    const syncedResponse = await request(baseUrl, 'GET', '/api/orders/available-tables');
    assert.equal(syncedResponse.data.data.availableTables.includes(4), true);
  });
});

test('guest orders cannot claim a table that is already reserved', async () => {
  MenuItem.find = async () => menuItems;
  Offer.find = async () => [];
  Order.find = () => queryResult([{
    status: 'placed',
    tableNumber: '4',
    createdAt: new Date(),
    tableReservationReleasedAt: null,
  }]);

  const response = await request(baseUrl, 'POST', '/api/orders', {
    body: {
      tableNumber: '4',
      items: [{ itemId: 'item-1', quantity: 1 }],
    },
  });

  assert.equal(response.status, 409);
  assert.match(response.data.message, /already reserved/i);
});

test('only admins can sync table releases, and synced tables become available', async (t) => {
  const order = {
    status: 'placed',
    tableNumber: '4, 5',
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    tableReservationReleasedAt: null,
    save: async function save() {},
  };
  Order.find = () => queryResult([order]);

  await t.test('rejects unauthenticated release requests', async () => {
    const response = await request(baseUrl, 'PATCH', '/api/orders/tables/release', {
      body: { tableNumbers: [4] },
    });
    assert.equal(response.status, 401);
  });

  await t.test('admin releases the selected table reservation', async () => {
    const response = await request(baseUrl, 'PATCH', '/api/orders/tables/release', {
      token: makeToken('admin-id'),
      body: { tableNumbers: [4] },
    });
    assert.equal(response.status, 200);
    assert.ok(order.tableReservationReleasedAt instanceof Date);
    assert.equal(response.data.data.releasedOrders, 1);
    assert.ok(response.data.data.releasedAt);
  });

  await t.test('released reservation is no longer hidden from customers', async () => {
    const response = await request(baseUrl, 'GET', '/api/orders/available-tables');
    assert.equal(response.data.data.availableTables.includes(4), true);
  });

  await t.test('rejects invalid table numbers', async () => {
    const response = await request(baseUrl, 'PATCH', '/api/orders/tables/release', {
      token: makeToken('admin-id'),
      body: { tableNumbers: [21] },
    });
    assert.equal(response.status, 400);
  });
});

test('only admins can list online orders not assigned to a POS register', async (t) => {
  let orderQuery;
  Order.find = (query) => {
    orderQuery = query;
    return queryResult([{ _id: 'online-order-id' }]);
  };

  await t.test('rejects unauthenticated requests', async () => {
    const response = await request(baseUrl, 'GET', '/api/orders/online');
    assert.equal(response.status, 401);
  });

  await t.test('rejects non-admin users', async () => {
    const response = await request(baseUrl, 'GET', '/api/orders/online', {
      token: makeToken('user-id'),
    });
    assert.equal(response.status, 403);
  });

  await t.test('returns online orders to admins', async () => {
    const response = await request(baseUrl, 'GET', '/api/orders/online', {
      token: makeToken('admin-id'),
    });

    assert.equal(response.status, 200);
    assert.deepEqual(orderQuery, { registerId: null });
    assert.equal(response.data.data[0]._id, 'online-order-id');
  });
});

test('admins can save an online order table assignment', async () => {
  Order.find = () => queryResult([]);
  const order = {
    _id: 'online-order-id',
    tableNumber: '',
    guestCount: null,
    save: async () => {},
  };
  Order.findById = async () => order;

  const response = await request(baseUrl, 'PUT', '/api/orders/online-order-id', {
    token: makeToken('admin-id'),
    body: {
      tableNumber: '3, 4',
      guestCount: 6,
      registerId: 'c2bc14e0-8be8-44b9-9d2d-e1d6e3443db4',
    },
  });

  assert.equal(response.status, 200);
  assert.equal(order.tableNumber, '3, 4');
  assert.equal(order.guestCount, 6);
  assert.equal(order.registerId, 'c2bc14e0-8be8-44b9-9d2d-e1d6e3443db4');
  assert.ok(order.tableReservationUpdatedAt instanceof Date);
  assert.ok(order.tableReservationAssignedAt instanceof Date);
});

test('admins can settle or hold an online order on its existing record', async (t) => {
  const registerId = 'c2bc14e0-8be8-44b9-9d2d-e1d6e3443db4';
  Order.find = () => queryResult([]);

  await t.test('settles the online order with split payments', async () => {
    const order = {
      _id: 'online-order-id',
      status: 'placed',
      totalAmount: 10,
      paymentStatus: 'unpaid',
      paymentMethod: null,
      paymentSplits: [],
      save: async () => {},
    };
    Order.findById = async () => order;

    const response = await request(baseUrl, 'PUT', '/api/orders/online-order-id', {
      token: makeToken('admin-id'),
      body: {
        status: 'completed',
        registerId,
        paymentStatus: 'paid',
        paymentMethod: 'split',
        paymentSplits: [
          { paymentMethod: 'cash', amount: 4 },
          { paymentMethod: 'upi', amount: 6 },
        ],
      },
    });

    assert.equal(response.status, 200);
    assert.equal(order.status, 'completed');
    assert.equal(order.registerId, registerId);
    assert.equal(order.paymentStatus, 'paid');
    assert.equal(order.paymentMethod, 'split');
    assert.deepEqual(order.paymentSplits, [
      { paymentMethod: 'cash', amount: 4 },
      { paymentMethod: 'upi', amount: 6 },
    ]);
    assert.ok(order.settledAt instanceof Date);
  });

  await t.test('holds the online order on its existing record', async () => {
    const order = {
      _id: 'online-order-id',
      status: 'placed',
      tableNumber: '2',
      save: async () => {},
    };
    Order.findById = async () => order;

    const response = await request(baseUrl, 'PUT', '/api/orders/online-order-id', {
      token: makeToken('admin-id'),
      body: { status: 'held', registerId },
    });

    assert.equal(response.status, 200);
    assert.equal(order.status, 'held');
    assert.equal(order.registerId, registerId);
  });
});

test('guest order placement rejects invalid optional contact details', async (t) => {
  MenuItem.find = async () => menuItems;

  await t.test('invalid email', async () => {
    const response = await request(baseUrl, 'POST', '/api/orders', {
      body: {
        customerEmail: 'not-an-email',
        items: [{ itemId: 'item-1', quantity: 1 }],
      },
    });
    assert.equal(response.status, 400);
    assert.match(response.data.message, /valid email/i);
  });

  await t.test('invalid international phone number', async () => {
    const response = await request(baseUrl, 'POST', '/api/orders', {
      body: {
        contactNumber: '12345',
        items: [{ itemId: 'item-1', quantity: 1 }],
      },
    });
    assert.equal(response.status, 400);
    assert.match(response.data.message, /international contact number/i);
  });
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

test('cashier can settle an order using canonical menu prices', async () => {
  let createdOrder;
  MenuItem.find = async () => menuItems;
  Order.find = () => queryResult([]);
  Order.create = async (input) => {
    createdOrder = input;
    return input;
  };

  const response = await request(baseUrl, 'POST', '/api/orders/settle', {
    body: {
      customerName: '  Sam Guest ',
      customerEmail: ' Sam@Example.com ',
      contactNumber: '+91 (987) 654-3210',
      tableNumber: '7',
      guestCount: 3,
      paymentMethod: 'upi',
      items: [{ itemId: 'item-1', name: 'Incorrect name', price: 0.01, quantity: 2 }],
    },
  });

  assert.equal(response.status, 201);
  assert.equal(createdOrder.status, 'completed');
  assert.equal(createdOrder.paymentStatus, 'paid');
  assert.equal(createdOrder.paymentMethod, 'upi');
  assert.equal(createdOrder.customerName, 'Sam Guest');
  assert.equal(createdOrder.customerEmail, 'sam@example.com');
  assert.equal(createdOrder.contactNumber, '+919876543210');
  assert.equal(createdOrder.tableNumber, '7');
  assert.ok(createdOrder.tableReservationUpdatedAt instanceof Date);
  assert.equal(createdOrder.guestCount, 3);
  assert.deepEqual(createdOrder.paymentSplits, []);
  assert.ok(createdOrder.settledAt instanceof Date);
  assert.equal(createdOrder.totalAmount, 9);
  assert.equal(createdOrder.items[0].name, 'Latte');
});

test('cashier can settle an order using two payment methods', async (t) => {
  let createdOrder;
  MenuItem.find = async () => menuItems;
  Order.create = async (input) => {
    createdOrder = input;
    return input;
  };

  await t.test('stores split methods and amounts when they match the total', async () => {
    const response = await request(baseUrl, 'POST', '/api/orders/settle', {
      body: {
        paymentMethod: 'split',
        paymentSplits: [
          { paymentMethod: 'cash', amount: 4 },
          { paymentMethod: 'upi', amount: 5 },
        ],
        items: [{ itemId: 'item-1', quantity: 2 }],
      },
    });

    assert.equal(response.status, 201);
    assert.equal(createdOrder.paymentMethod, 'split');
    assert.deepEqual(createdOrder.paymentSplits, [
      { paymentMethod: 'cash', amount: 4 },
      { paymentMethod: 'upi', amount: 5 },
    ]);
  });

  await t.test('rejects split amounts that do not equal the total', async () => {
    const response = await request(baseUrl, 'POST', '/api/orders/settle', {
      body: {
        paymentMethod: 'split',
        paymentSplits: [
          { paymentMethod: 'cash', amount: 4 },
          { paymentMethod: 'upi', amount: 4 },
        ],
        items: [{ itemId: 'item-1', quantity: 2 }],
      },
    });
    assert.equal(response.status, 400);
    assert.match(response.data.message, /must equal the order total/i);
  });
});

test('settlement rejects unsupported payment methods', async () => {
  const response = await request(baseUrl, 'POST', '/api/orders/settle', {
    body: {
      paymentMethod: 'card',
      items: [{ itemId: 'item-1', quantity: 1 }],
    },
  });

  assert.equal(response.status, 400);
  assert.match(response.data.message, /cash, upi, or split/i);
});

test('held orders are scoped to a register and can be resumed once', async (t) => {
  const registerId = 'c2bc14e0-8be8-44b9-9d2d-e1d6e3443db4';
  const heldOrder = { _id: 'held-id', status: 'held', registerId };

  await t.test('creates a held order', async () => {
    MenuItem.find = async () => [menuItems[0]];
    Order.create = async (input) => {
      Object.assign(heldOrder, input);
      return heldOrder;
    };

    const response = await request(baseUrl, 'POST', '/api/orders/held', {
      body: {
        registerId,
        customerName: '  Sam Guest  ',
        customerEmail: ' Sam@Example.com ',
        contactNumber: '+91 (987) 654-3210',
        tableNumber: '2, 3',
        guestCount: 4,
        items: [{ itemId: 'item-1', quantity: 1 }],
      },
    });

    assert.equal(response.status, 201);
    assert.equal(heldOrder.status, 'held');
    assert.equal(heldOrder.registerId, registerId);
    assert.equal(heldOrder.customerName, 'Sam Guest');
    assert.equal(heldOrder.customerEmail, 'sam@example.com');
    assert.equal(heldOrder.contactNumber, '+919876543210');
    assert.equal(heldOrder.tableNumber, '2, 3');
    assert.equal(heldOrder.guestCount, 4);
  });

  await t.test('rejects invalid customer email or contact number', async () => {
    const invalidEmailResponse = await request(baseUrl, 'POST', '/api/orders/held', {
      body: {
        registerId,
        customerEmail: 'invalid-email',
        items: [{ itemId: 'item-1', quantity: 1 }],
      },
    });
    assert.equal(invalidEmailResponse.status, 400);

    const invalidContactResponse = await request(baseUrl, 'POST', '/api/orders/held', {
      body: {
        registerId,
        contactNumber: '12345',
        items: [{ itemId: 'item-1', quantity: 1 }],
      },
    });
    assert.equal(invalidContactResponse.status, 400);
  });

  await t.test('rejects a non-positive or fractional guest count', async () => {
    const response = await request(baseUrl, 'POST', '/api/orders/held', {
      body: {
        registerId,
        guestCount: 1.5,
        items: [{ itemId: 'item-1', quantity: 1 }],
      },
    });
    assert.equal(response.status, 400);
    assert.match(response.data.message, /positive whole number/i);
  });

  await t.test('requires a valid register ID to list held orders', async () => {
    Order.find = (query) => queryResult(query.registerId === registerId ? [heldOrder] : []);
    const response = await request(baseUrl, 'GET', `/api/orders/held?registerId=${registerId}`);
    assert.equal(response.status, 200);
    assert.equal(response.data.data.length, 1);

    const invalidResponse = await request(baseUrl, 'GET', '/api/orders/held?registerId=other-register');
    assert.equal(invalidResponse.status, 400);
  });

  await t.test('resumes only a held order owned by the register', async () => {
    let resumeQuery;
    Order.findOneAndDelete = async (query) => {
      resumeQuery = query;
      return query.registerId === registerId ? heldOrder : null;
    };

    const response = await request(baseUrl, 'POST', '/api/orders/held/held-id/resume', {
      body: { registerId },
    });
    assert.equal(response.status, 200);
    assert.equal(resumeQuery.status, 'held');
    assert.equal(resumeQuery.registerId, registerId);

    const otherRegisterResponse = await request(baseUrl, 'POST', '/api/orders/held/held-id/resume', {
      body: { registerId: '11111111-1111-4111-8111-111111111111' },
    });
    assert.equal(otherRegisterResponse.status, 404);
  });
});

test('POS order routes scope, update, and delete register orders', async (t) => {
  const registerId = 'c2bc14e0-8be8-44b9-9d2d-e1d6e3443db4';
  const order = {
    _id: 'pos-order-id',
    registerId,
    status: 'placed',
    totalAmount: 11,
    items: [
      { itemId: 'item-1', name: 'Latte', price: 4.5, quantity: 2 },
      { itemId: 'item-2', name: 'Tea', price: 2, quantity: 1 },
    ],
    save: async () => {},
  };

  await t.test('lists orders only for a valid register ID', async () => {
    let orderQuery;
    Order.find = (query) => {
      orderQuery = query;
      return queryResult([order]);
    };

    const response = await request(baseUrl, 'GET', `/api/orders/pos?registerId=${registerId}`);
    assert.equal(response.status, 200);
    assert.deepEqual(orderQuery, { registerId });

    const invalidResponse = await request(baseUrl, 'GET', '/api/orders/pos?registerId=invalid');
    assert.equal(invalidResponse.status, 400);
  });

  await t.test('updates active order pickup status and scopes it to its register', async () => {
    Order.findById = async () => order;
    const response = await request(baseUrl, 'PATCH', '/api/orders/pos/pos-order-id/status', {
      body: { registerId, status: 'ready' },
    });
    assert.equal(response.status, 200);
    assert.equal(order.status, 'ready');

    const unpaidPickupResponse = await request(baseUrl, 'PATCH', '/api/orders/pos/pos-order-id/status', {
      body: { registerId, status: 'completed' },
    });
    assert.equal(unpaidPickupResponse.status, 400);
    assert.equal(order.status, 'ready');

    const wrongRegisterResponse = await request(baseUrl, 'PATCH', '/api/orders/pos/pos-order-id/status', {
      body: { registerId: '11111111-1111-4111-8111-111111111111', status: 'completed' },
    });
    assert.equal(wrongRegisterResponse.status, 404);
  });

  await t.test('settles a register order with payment details and validates split totals', async () => {
    order.status = 'ready';
    order.paymentStatus = 'unpaid';
    order.paymentMethod = null;
    order.paymentSplits = [];
    order.settledAt = null;
    Order.findById = async () => order;

    const response = await request(baseUrl, 'POST', '/api/orders/pos/pos-order-id/settle', {
      body: {
        registerId,
        paymentMethod: 'split',
        paymentSplits: [
          { paymentMethod: 'cash', amount: 5 },
          { paymentMethod: 'upi', amount: 6 },
        ],
      },
    });
    assert.equal(response.status, 200);
    assert.equal(order.status, 'completed');
    assert.equal(order.paymentStatus, 'paid');
    assert.equal(order.paymentMethod, 'split');
    assert.deepEqual(order.paymentSplits, [
      { paymentMethod: 'cash', amount: 5 },
      { paymentMethod: 'upi', amount: 6 },
    ]);
    assert.ok(order.settledAt instanceof Date);

    const duplicateSettlementResponse = await request(baseUrl, 'POST', '/api/orders/pos/pos-order-id/settle', {
      body: { registerId, paymentMethod: 'cash' },
    });
    assert.equal(duplicateSettlementResponse.status, 409);

    order.status = 'ready';
    order.paymentStatus = 'unpaid';
    order.paymentMethod = null;
    order.paymentSplits = [];
    order.settledAt = null;
    const invalidSplitResponse = await request(baseUrl, 'POST', '/api/orders/pos/pos-order-id/settle', {
      body: {
        registerId,
        paymentMethod: 'split',
        paymentSplits: [
          { paymentMethod: 'cash', amount: 5 },
          { paymentMethod: 'upi', amount: 5 },
        ],
      },
    });
    assert.equal(invalidSplitResponse.status, 400);
    assert.equal(order.status, 'ready');
    assert.equal(order.paymentStatus, 'unpaid');
    assert.equal(order.settledAt, null);
  });

  await t.test('updates the payment method on a completed order', async () => {
    order.status = 'completed';
    order.paymentStatus = 'unpaid';
    order.paymentSplits = [{ paymentMethod: 'cash', amount: 5 }, { paymentMethod: 'upi', amount: 6 }];
    Order.findById = async () => order;

    const response = await request(baseUrl, 'PATCH', '/api/orders/pos/pos-order-id/payment-method', {
      body: { registerId, paymentMethod: 'upi' },
    });
    assert.equal(response.status, 200);
    assert.equal(order.paymentMethod, 'upi');
    assert.equal(order.paymentStatus, 'unpaid');
    assert.deepEqual(order.paymentSplits, []);

    const wrongRegisterResponse = await request(baseUrl, 'PATCH', '/api/orders/pos/pos-order-id/payment-method', {
      body: { registerId: '11111111-1111-4111-8111-111111111111', paymentMethod: 'cash' },
    });
    assert.equal(wrongRegisterResponse.status, 404);
    assert.equal(order.paymentMethod, 'upi');

    const invalidResponse = await request(baseUrl, 'PATCH', '/api/orders/pos/pos-order-id/payment-method', {
      body: { registerId, paymentMethod: 'card' },
    });
    assert.equal(invalidResponse.status, 400);
  });

  await t.test('removes items and recalculates totals without emptying the order', async () => {
    order.status = 'ready';
    Order.findById = async () => order;
    const response = await request(baseUrl, 'DELETE', '/api/orders/pos/pos-order-id/items/item-2', {
      body: { registerId },
    });
    assert.equal(response.status, 200);
    assert.equal(order.items.length, 1);
    assert.equal(order.totalAmount, 9);

    const lastItemResponse = await request(baseUrl, 'DELETE', '/api/orders/pos/pos-order-id/items/item-1', {
      body: { registerId },
    });
    assert.equal(lastItemResponse.status, 400);
  });

  await t.test('deletes an order only for its register', async () => {
    Order.findOneAndDelete = async (query) => (
      query.registerId === registerId ? order : null
    );
    const response = await request(baseUrl, 'DELETE', '/api/orders/pos/pos-order-id', {
      body: { registerId },
    });
    assert.equal(response.status, 200);
  });
});
