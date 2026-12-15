import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import mongoose from 'mongoose';
import app from '../src/app.js';
import User from '../src/models/User.js';
import ContactMessage from '../src/models/ContactMessage.js';
import { generateToken } from '../src/utils/auth.js';

const mongoUri = process.env.VISUALDSA_TEST_MONGO_URI;
test('guest contact messages stay private throughout the support workflow', {
  skip: mongoUri ? false : 'Set VISUALDSA_TEST_MONGO_URI to a test MongoDB instance.',
  timeout: 30_000,
}, async context => {
  const dbName = 'visualdsa_test_' + randomUUID().replaceAll('-', '');
  await mongoose.connect(mongoUri, { dbName, serverSelectionTimeoutMS: 5000 });
  context.after(async () => {
    try {
      if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    } finally {
      await mongoose.disconnect();
    }
  });

  const admin = await User.create({ name: 'Admin', email: 'admin@example.test', password: randomUUID(), role: 'admin' });
  const token = generateToken(admin);
  const studentToken = generateToken({ _id: new mongoose.Types.ObjectId(), role: 'student' });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => new Promise(resolve => server.close(resolve)));
  async function request(path, expected, auth, body) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api' + path, {
      method: !body ? 'GET' : path === '/contact' ? 'POST' : 'PATCH',
      headers: { 'Content-Type': 'application/json', ...(auth && { authorization: 'Bearer ' + auth }) },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    assert.equal(response.status, expected, JSON.stringify(data));
    if (path.startsWith('/admin/') && response.ok) assert.equal(response.headers.get('cache-control'), 'no-store');
    return data;
  }

  const sample = { email: 'learner@example.test', topic: 'problem', message: '  Check the sample input please.  ' };
  for (const invalid of [{ email: 'x\r\nbcc@example.test' }, { topic: '__proto__' }, { message: ' '.repeat(11) }, { message: 'a'.repeat(3001) }]) {
    await request('/contact', 400, null, { ...sample, ...invalid });
  }
  const receipt = await request('/contact', 201, null, { ...sample, status: 'resolved' });
  assert.deepEqual(Object.keys(receipt), ['reference']);
  assert.match(receipt.reference, /^[0-9A-F]{12}$/);
  await request('/contact', 429, null, sample);
  await request('/admin/contact', 401);
  await request('/admin/contact', 403, studentToken);

  const inbox = await request('/admin/contact', 200, token);
  assert.equal(inbox.messages.length, 1);
  const [item] = inbox.messages;
  assert.equal(item.message, sample.message.trim());
  assert.equal(item.email, sample.email);
  assert.equal(item.reference, receipt.reference);
  const path = '/admin/contact/' + item._id;
  await request(path, 403, studentToken, { status: 'resolved' });
  await request(path, 400, token, { status: 'invalid' });
  await request(path, 200, token, { status: 'resolved' });
  assert.deepEqual((await request('/admin/contact', 200, token)).messages, []);
  assert.equal((await request('/admin/contact?status=resolved', 200, token)).messages[0]._id, item._id);
  await request(path, 200, token, { status: 'open' });

  await ContactMessage.create(Array.from({ length: 15 }, () => sample));
  assert.equal((await request('/admin/contact', 200, token)).hasMore, true);
  assert.equal((await request('/admin/contact?page=2', 200, token)).messages.length, 1);
  await request('/admin/contact?page=-1', 400, token);
  await User.updateOne({ _id: admin._id }, { role: 'student' });
  await request('/admin/contact', 403, token);
  await request(path, 403, token, { status: 'resolved' });
});
