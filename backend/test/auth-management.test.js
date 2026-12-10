const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const User = require('../models/User');
const MenuItem = require('../models/MenuItem');
const userRoutes = require('../routes/userRoutes');
const menuRoutes = require('../routes/menuRoutes');
const offerRoutes = require('../routes/offerRoutes');
const eventRoutes = require('../routes/eventRoutes');
const eventBookingRoutes = require('../routes/eventBookingRoutes');
const eventLaunchRoutes = require('../routes/eventLaunchRoutes');
const cafeDetailsRoutes = require('../routes/cafeDetailsRoutes');
const menuReviewRoutes = require('../routes/menuReviewRoutes');
const eventReviewRoutes = require('../routes/eventReviewRoutes');
const {
  closeServer,
  createApp,
  makeToken,
  queryResult,
  request,
  startServer,
} = require('../test-support/httpTestUtils');

const userFixtures = new Map();
const app = createApp([
  ['/api/users', userRoutes],
  ['/api/menu', menuRoutes],
  ['/api/offers', offerRoutes],
  ['/api/events', eventRoutes],
  ['/api/event-bookings', eventBookingRoutes],
  ['/api/event-launch-requests', eventLaunchRoutes],
  ['/api/cafe-details', cafeDetailsRoutes],
  ['/api/menu-reviews', menuReviewRoutes],
  ['/api/event-reviews', eventReviewRoutes],
]);
let server;
let baseUrl;
const originalUserMethods = {
  findById: User.findById,
  findOne: User.findOne,
  create: User.create,
};
const originalMenuItemCreate = MenuItem.create;

before(async () => {
  userFixtures.set('admin-id', { _id: 'admin-id', name: 'Admin', role: 'admin' });
  userFixtures.set('user-id', { _id: 'user-id', name: 'Customer', role: 'user' });
  User.findById = (id) => queryResult(userFixtures.get(String(id)));
  ({ server, baseUrl } = await startServer(app));
});

after(async () => {
  await closeServer(server);
  User.findById = originalUserMethods.findById;
  User.findOne = originalUserMethods.findOne;
  User.create = originalUserMethods.create;
  MenuItem.create = originalMenuItemCreate;
});

test('public registration ignores role escalation and creates a regular user', async () => {
  let createdUser;
  User.findOne = async () => null;
  User.create = async (input) => {
    createdUser = input;
    return { _id: 'new-user-id', name: input.name, email: input.email, role: 'user' };
  };

  const response = await request(baseUrl, 'POST', '/api/users/register', {
    body: {
      name: 'New Customer',
      email: 'new@example.com',
      password: 'long-enough-password',
      role: 'admin',
    },
  });

  assert.equal(response.status, 201);
  assert.equal(createdUser.role, undefined);
  assert.equal(response.data.user.role, 'user');
  assert.ok(response.data.token);
});

test('login returns a signed token only for valid credentials', async () => {
  User.findOne = async () => ({
    _id: 'admin-id',
    name: 'Admin',
    email: 'admin@example.com',
    role: 'admin',
    comparePassword: async (password) => password === 'correct-password',
  });

  const response = await request(baseUrl, 'POST', '/api/users/login', {
    body: { email: 'admin@example.com', password: 'correct-password' },
  });

  assert.equal(response.status, 200);
  assert.equal(response.data.user.role, 'admin');
  assert.ok(response.data.token);
  assert.equal(response.data.user.password, undefined);

  const invalidCredentials = await request(baseUrl, 'POST', '/api/users/login', {
    body: { email: 'admin@example.com', password: 'wrong-password' },
  });
  assert.equal(invalidCredentials.status, 401);
});

test('protected profile rejects invalid, expired, and missing tokens', async (t) => {
  const requests = [
    ['missing', undefined],
    ['invalid', 'not-a-jwt'],
    ['expired', makeToken('admin-id', '-1s')],
  ];

  for (const [label, token] of requests) {
    await t.test(label, async () => {
      const response = await request(baseUrl, 'PATCH', '/api/users/profile', {
        token,
        body: { name: 'Admin', email: 'admin@example.com' },
      });
      assert.equal(response.status, 401);
    });
  }
});

const adminOnlyRequests = [
  ['POST', '/api/menu'],
  ['PUT', '/api/menu/item-id'],
  ['DELETE', '/api/menu/item-id'],
  ['POST', '/api/offers'],
  ['PUT', '/api/offers/offer-id'],
  ['DELETE', '/api/offers/offer-id'],
  ['PUT', '/api/offers/offer-id/banner-photo'],
  ['DELETE', '/api/offers/offer-id/banner-photo'],
  ['POST', '/api/events'],
  ['PUT', '/api/events/event-id'],
  ['DELETE', '/api/events/event-id'],
  ['GET', '/api/event-bookings'],
  ['PATCH', '/api/event-bookings/booking-id/approve'],
  ['GET', '/api/event-launch-requests'],
  ['PATCH', '/api/event-launch-requests/request-id/reject'],
  ['PATCH', '/api/users/profile'],
  ['PATCH', '/api/users/password'],
  ['PUT', '/api/cafe-details'],
  ['PATCH', '/api/menu-reviews/review-id/reply'],
  ['PATCH', '/api/event-reviews/review-id/reply'],
];

test('management endpoints reject unauthenticated requests', async (t) => {
  for (const [method, path] of adminOnlyRequests) {
    await t.test(`${method} ${path}`, async () => {
      const response = await request(baseUrl, method, path, { body: {} });
      assert.equal(response.status, 401);
    });
  }
});

test('management endpoints reject authenticated non-admin users', async (t) => {
  const token = makeToken('user-id');
  for (const [method, path] of adminOnlyRequests) {
    await t.test(`${method} ${path}`, async () => {
      const response = await request(baseUrl, method, path, { token, body: {} });
      assert.equal(response.status, 403);
    });
  }
});

test('an admin can create a menu item', async () => {
  const createdItem = { _id: 'item-id', name: 'Latte' };
  MenuItem.create = async () => createdItem;

  const response = await request(baseUrl, 'POST', '/api/menu', {
    token: makeToken('admin-id'),
    body: { name: 'Latte', description: 'Coffee', price: 4, category: 'coffee' },
  });

  assert.equal(response.status, 201);
  assert.deepEqual(response.data.data, createdItem);
});
