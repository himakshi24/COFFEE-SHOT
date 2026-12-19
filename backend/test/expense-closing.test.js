const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const User = require('../models/User');
const Expense = require('../models/Expense');
const ExpenseCategory = require('../models/ExpenseCategory');
const DayClosing = require('../models/DayClosing');
const expenseRoutes = require('../routes/expenseRoutes');
const dayClosingRoutes = require('../routes/dayClosingRoutes');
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
const app = createApp([
  ['/api/expenses', expenseRoutes],
  ['/api/day-closings', dayClosingRoutes],
]);
let server;
let baseUrl;
const originals = {
  userFindById: User.findById,
  expenseCreate: Expense.create,
  expenseFind: Expense.find,
  expenseExists: Expense.exists,
  categoryFind: ExpenseCategory.find,
  closingFind: DayClosing.find,
  closingFindOne: DayClosing.findOne,
  closingFindOneAndUpdate: DayClosing.findOneAndUpdate,
};

before(async () => {
  User.findById = (id) => queryResult(users.get(String(id)));
  ({ server, baseUrl } = await startServer(app));
});

after(async () => {
  await closeServer(server);
  User.findById = originals.userFindById;
  Expense.create = originals.expenseCreate;
  Expense.find = originals.expenseFind;
  Expense.exists = originals.expenseExists;
  ExpenseCategory.find = originals.categoryFind;
  DayClosing.find = originals.closingFind;
  DayClosing.findOne = originals.closingFindOne;
  DayClosing.findOneAndUpdate = originals.closingFindOneAndUpdate;
});

test('expense management is admin-only and validates recorded expenses', async (t) => {
  await t.test('rejects unauthenticated and non-admin users', async () => {
    const unauthenticated = await request(baseUrl, 'GET', '/api/expenses');
    const customer = await request(baseUrl, 'GET', '/api/expenses', {
      token: makeToken('user-id'),
    });
    assert.equal(unauthenticated.status, 401);
    assert.equal(customer.status, 403);
  });

  await t.test('saves normalized expense data', async () => {
    let created;
    Expense.create = async (value) => {
      created = value;
      return { _id: 'expense-id', ...value };
    };
    const response = await request(baseUrl, 'POST', '/api/expenses', {
      token: makeToken('admin-id'),
      body: {
        occurredAt: '2025-03-04T10:30:00.000Z',
        amount: '12.349',
        category: 'Milk',
        reason: '  Daily supplies  ',
        paymentMethod: 'cash',
      },
    });

    assert.equal(response.status, 201);
    assert.equal(created.amount, 12.35);
    assert.equal(created.reason, 'Daily supplies');
    assert.equal(created.includeInClosing, true);
  });

  await t.test('rejects invalid amount and payment method', async () => {
    const invalidAmount = await request(baseUrl, 'POST', '/api/expenses', {
      token: makeToken('admin-id'),
      body: { occurredAt: '2025-03-04', amount: 0, category: 'Milk', reason: 'Supplies', paymentMethod: 'cash' },
    });
    const invalidPayment = await request(baseUrl, 'POST', '/api/expenses', {
      token: makeToken('admin-id'),
      body: { occurredAt: '2025-03-04', amount: 10, category: 'Milk', reason: 'Supplies', paymentMethod: 'card' },
    });
    assert.equal(invalidAmount.status, 400);
    assert.equal(invalidPayment.status, 400);
  });
});

test('daily closing records expected cash and difference for the selected business date', async () => {
  let savedFilter;
  let savedValues;
  DayClosing.findOneAndUpdate = async (filter, values) => {
    savedFilter = filter;
    savedValues = values;
    return values;
  };

  const response = await request(baseUrl, 'PUT', '/api/day-closings/2025-03-04', {
    token: makeToken('admin-id'),
    body: {
      openingBalance: 100,
      actualCash: 145,
      cashSales: 80,
      upiSales: 60,
      includedCashExpenses: 35,
      orderCount: 7,
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(savedFilter, { businessDate: '2025-03-04' });
  assert.equal(savedValues.expectedCash, 145);
  assert.equal(savedValues.difference, 0);
  assert.equal(savedValues.orderCount, 7);
});
