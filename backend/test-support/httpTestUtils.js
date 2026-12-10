const express = require('express');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'backend-test-secret';

const createApp = (routes) => {
  const app = express();
  app.use(express.json());
  routes.forEach(([path, router]) => app.use(path, router));
  return app;
};

const startServer = (app) => new Promise((resolve, reject) => {
  const server = app.listen(0, () => {
    const { port } = server.address();
    resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
  });
  server.once('error', reject);
});

const closeServer = (server) => new Promise((resolve, reject) => {
  server.close((error) => (error ? reject(error) : resolve()));
});

const makeToken = (id, expiresIn = '10m') => jwt.sign(
  { id },
  process.env.JWT_SECRET,
  { expiresIn }
);

const request = async (baseUrl, method, path, { token, body } = {}) => {
  const headers = {};
  const canSendBody = body !== undefined && !['GET', 'HEAD'].includes(method.toUpperCase());
  if (token) headers.Authorization = `Bearer ${token}`;
  if (canSendBody) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: canSendBody ? JSON.stringify(body) : undefined,
  });
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  return { status: response.status, data };
};

const queryResult = (value) => {
  const promise = Promise.resolve(value);
  const query = {
    select: () => query,
    populate: () => query,
    sort: () => query,
    then: (resolve, reject) => promise.then(resolve, reject),
    catch: (reject) => promise.catch(reject),
  };
  return query;
};

module.exports = {
  closeServer,
  createApp,
  makeToken,
  queryResult,
  request,
  startServer,
};
