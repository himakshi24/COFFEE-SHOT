const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const User = require('../models/User');
const MenuReview = require('../models/MenuReview');
const EventReview = require('../models/EventReview');
const CafeDetails = require('../models/CafeDetails');
const menuReviewRoutes = require('../routes/menuReviewRoutes');
const eventReviewRoutes = require('../routes/eventReviewRoutes');
const cafeDetailsRoutes = require('../routes/cafeDetailsRoutes');
const {
  closeServer,
  createApp,
  makeToken,
  queryResult,
  request,
  startServer,
} = require('../test-support/httpTestUtils');

const userFixtures = new Map([
  ['admin-id', { _id: 'admin-id', name: 'Admin', role: 'admin' }],
  ['user-id', { _id: 'user-id', name: 'Customer', role: 'user' }],
  ['other-user-id', { _id: 'other-user-id', name: 'Another Customer', role: 'user' }],
]);
const app = createApp([
  ['/api/menu-reviews', menuReviewRoutes],
  ['/api/event-reviews', eventReviewRoutes],
  ['/api/cafe-details', cafeDetailsRoutes],
]);
let server;
let baseUrl;
const originals = {
  userFindById: User.findById,
  menuReviewFindById: MenuReview.findById,
  eventReviewFindById: EventReview.findById,
  cafeFindById: CafeDetails.findById,
  cafeFindByIdAndUpdate: CafeDetails.findByIdAndUpdate,
};

before(async () => {
  User.findById = (id) => queryResult(userFixtures.get(String(id)));
  ({ server, baseUrl } = await startServer(app));
});

after(async () => {
  await closeServer(server);
  User.findById = originals.userFindById;
  MenuReview.findById = originals.menuReviewFindById;
  EventReview.findById = originals.eventReviewFindById;
  CafeDetails.findById = originals.cafeFindById;
  CafeDetails.findByIdAndUpdate = originals.cafeFindByIdAndUpdate;
});

test('only admins can reply to menu and event reviews', async (t) => {
  const menuReview = {
    _id: 'menu-review-id',
    adminReply: '',
    save: async () => {},
  };
  const eventReview = {
    _id: 'event-review-id',
    adminReply: '',
    save: async () => {},
  };
  MenuReview.findById = async () => menuReview;
  EventReview.findById = async () => eventReview;

  for (const [path, review] of [
    ['/api/menu-reviews/menu-review-id/reply', menuReview],
    ['/api/event-reviews/event-review-id/reply', eventReview],
  ]) {
    await t.test(`${path} rejects a customer`, async () => {
      const response = await request(baseUrl, 'PATCH', path, {
        token: makeToken('user-id'),
        body: { reply: 'Thanks for your feedback.' },
      });
      assert.equal(response.status, 403);
    });

    await t.test(`${path} saves an admin reply`, async () => {
      const response = await request(baseUrl, 'PATCH', path, {
        token: makeToken('admin-id'),
        body: { reply: '  Thanks for your feedback.  ' },
      });
      assert.equal(response.status, 200);
      assert.equal(review.adminReply, 'Thanks for your feedback.');
      assert.ok(review.adminReplyAt instanceof Date);
    });
  }
});

test('review ownership is enforced and admins cannot delete reviews', async (t) => {
  const review = {
    userId: 'user-id',
    deleteOne: async () => {},
  };
  MenuReview.findById = async () => review;

  await t.test('a customer cannot delete another customer review', async () => {
    const response = await request(baseUrl, 'DELETE', '/api/menu-reviews/review-id', {
      token: makeToken('other-user-id'),
    });
    assert.equal(response.status, 403);
  });

  await t.test('an admin cannot delete a review', async () => {
    const response = await request(baseUrl, 'DELETE', '/api/menu-reviews/review-id', {
      token: makeToken('admin-id'),
    });
    assert.equal(response.status, 403);
  });

  await t.test('the review owner can delete their review', async () => {
    const response = await request(baseUrl, 'DELETE', '/api/menu-reviews/review-id', {
      token: makeToken('user-id'),
    });
    assert.equal(response.status, 200);
  });
});

test('cafe details are publicly readable and only admins can update editable fields', async (t) => {
  const cafe = { _id: 'coffee-shot-main', cafeName: 'Coffee Shot' };
  CafeDetails.findById = () => queryResult(cafe);
  let updateArgs;
  CafeDetails.findByIdAndUpdate = async (...args) => {
    updateArgs = args;
    return { ...cafe, ...args[1].$set };
  };

  await t.test('public GET returns cafe details', async () => {
    const response = await request(baseUrl, 'GET', '/api/cafe-details');
    assert.equal(response.status, 200);
    assert.equal(response.data.data.cafeName, 'Coffee Shot');
  });

  await t.test('unauthenticated update is rejected', async () => {
    const response = await request(baseUrl, 'PUT', '/api/cafe-details', {
      body: { cafeName: 'Changed Cafe' },
    });
    assert.equal(response.status, 401);
  });

  await t.test('admin update persists only allowed fields', async () => {
    const response = await request(baseUrl, 'PUT', '/api/cafe-details', {
      token: makeToken('admin-id'),
      body: { cafeName: 'Changed Cafe', role: 'admin', _id: 'injected-id' },
    });

    assert.equal(response.status, 200);
    assert.equal(response.data.data.cafeName, 'Changed Cafe');
    assert.deepEqual(updateArgs[1], { $set: { cafeName: 'Changed Cafe' } });
    assert.equal(updateArgs[0], 'coffee-shot-main');
  });
});
