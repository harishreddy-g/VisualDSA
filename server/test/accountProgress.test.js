import Submission from '../src/models/Submission.js';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Problem from '../src/models/Problem.js';
import { seedProblems } from '../src/utils/seed.js';
import { lessonProgressFields } from '../../shared/lessonProgressFields.mjs';

const mongoUri = process.env.VISUALDSA_TEST_MONGO_URI;
const options = {
  skip: mongoUri ? false : 'Set VISUALDSA_TEST_MONGO_URI to a test MongoDB instance.',
  timeout: 30_000,
};

test('signed-in lesson checkpoints and submissions persist in MongoDB and belong to the learner', options, async (context) => {
  const judgeUrl = 'http://piston.test/api/v2/execute';
  const settings = {
    JWT_SECRET: randomUUID(),
    GEMINI_API_KEY: '',
    GEMINI_GUEST_ACCESS: 'true',
    PISTON_EXECUTE_URL: judgeUrl,
    PISTON_JAVASCRIPT_VERSION: '20.0.0',
    PISTON_PYTHON_VERSION: '3.12.0',
  };
  const previous = Object.fromEntries(Object.keys(settings).map((name) => [name, process.env[name]]));
  Object.assign(process.env, settings);
  context.after(() => {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });

  await mongoose.connect(mongoUri, {
    dbName: `visualdsa_test_${randomUUID().replaceAll('-', '')}`,
    serverSelectionTimeoutMS: 5000,
  });
  context.after(async () => {
    try {
      await mongoose.connection.dropDatabase();
    } finally {
      await mongoose.disconnect();
    }
  });
  await seedProblems();

  const password = 'visualdsa-test-password';
  const emails = ['learner-one@example.test', 'learner-two@example.test'];
  const hash = await bcrypt.hash(password, 4);
  await User.create(emails.map((email, index) => ({
    name: `Learner ${index + 1}`, email, password: hash, emailVerified: true,
  })));

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => new Promise((resolve) => server.close(resolve)));
  const api = `http://127.0.0.1:${server.address().port}/api`;
  const request = async (path, status, { token, method = 'GET', body } = {}) => {
    const response = await fetch(api + path, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const result = await response.json();
    assert.equal(response.status, status, `${method} ${path}: ${JSON.stringify(result)}`);
    return result;
  };

  const correctCode = `function search(nums, target) {
    let low = 0;
    let high = nums.length - 1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      if (nums[mid] === target) return mid;
      if (nums[mid] < target) low = mid + 1;
      else high = mid - 1;
    }
    return -1;
  }`;
  const wrongCode = 'function search() { return -1; }';
  const realFetch = globalThis.fetch;
  let judgeAvailable = true;
  let judgedCaseCount;
  context.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url !== judgeUrl) return realFetch(url, init);
    if (!judgeAvailable) return new Response(null, { status: 503 });
    const envelope = JSON.parse(init.body);
    assert.equal(envelope.language, 'javascript');
    const { code, inputs } = JSON.parse(envelope.stdin);
    assert.ok(code === correctCode || code === wrongCode);
    judgedCaseCount = inputs.length;
    const outputs = inputs.map(([nums, target]) => ({ actual: code === correctCode ? nums.indexOf(target) : -1 }));
    return Response.json({ run: { code: 0, stdout: JSON.stringify({ outputs }) } });
  });

  const login = (email) => request('/auth/login', 200, { method: 'POST', body: { email, password } });
  const { token } = await login(emails[0]);
  const { token: secondToken } = await login(emails[1]);
  const sync=(token,events=[])=>request('/progress/me/studio',200,{token,method:'POST',body:{events}});
  const miss={id:randomUUID(),slug:'maximum-subarray',type:'submission',passed:false,detail:'C++ · Wrong Answer',at:Date.now()};
  await request('/progress/me/studio',401,{method:'POST',body:{events:[]}});
  for (const mode of ['trace','adapt','benchmark']) await request('/practice/binary-search/'+mode,401,{method:'POST',body:{}});
  await sync(token,[miss]);
  assert.equal((await sync(token,[miss])).records[miss.slug].errors,1);
  const review={...miss,id:randomUUID(),type:'review',passed:true,at:Date.now()};
  await sync(token,[review]);
  assert.ok((await sync(token)).records[miss.slug].due>review.at);
  assert.deepEqual((await sync(secondToken)).records,{});
  await request('/auth/session', 401);
  await request('/auth/session', 401, { token: 'invalid' });
  const session = await request('/auth/session', 200, { token });
  assert.ok(session.expiresAt > Date.now());
  for (const path of ['/problems/binary-search/submit', '/practice/binary-search/submit', '/problems/binary-search/hint', '/problems/binary-search/analyze', '/ai/chat', '/ai/practice/binary-search']) {
    await request(path, 401, { method: 'POST', body: { code: correctCode } });
  }
  await request('/ai/practice/binary-search', 400, { method: 'POST', token, body: { mode: 'teach', language: 'Python', code: correctCode, explanation: 'short' } });
  await request('/ai/practice/binary-search', 503, { method: 'POST', token, body: { mode: 'evolve', language: 'JavaScript', code: correctCode, phase: 1 } });
  for (const mode of ['trace','probe','submit']) {
    await request('/practice/binary-search/' + mode, 400, { method: 'POST', token, body: {
      language: 'Python', code: correctCode, edit: { step: 1, name: mode === 'trace' ? 'x+1' : 'x', value: 2 },
    } });
  }
  const question = { messages: [{ role: 'user', content: 'What is binary search?' }] };
  await request('/ai/chat', 401, { method: 'POST', token: 'expired', body: question });
  await request('/ai/home', 200, { method: 'POST', body: question });
  await request('/ai/chat', 200, { method: 'POST', token, body: question });
  assert.equal(judgedCaseCount, undefined);
  const sample = await request('/practice/binary-search/run', 200, { method: 'POST', body: { code: correctCode, language: 'JavaScript' } });
  assert.equal(sample.status, 'Accepted');
  const practice = await request('/practice/binary-search/submit', 200, { token, method: 'POST', body: { code: correctCode, language: 'JavaScript' } });
  assert.equal(practice.status, 'Accepted');
  assert.equal(practice.submission, undefined);
  await request('/progress/me', 401);
  for (const [lesson, field] of Object.entries(lessonProgressFields)) {
    assert.deepEqual(await request(`/progress/me/lessons/${lesson}`, 200, { token, method: 'PUT' }), { [field]: true });
  }
  await request('/progress/me/lessons/unknown-lesson', 404, { token, method: 'PUT' });

  const problem = await request('/problems/binary-search', 200);
  assert.deepEqual(problem.runnerLanguages, ['JavaScript', 'Python']);
  assert.equal(problem.testCases, undefined);
  for (const slug of ['valid-anagram', 'contains-duplicate', 'best-time-to-buy-and-sell-stock']) {
    const exercise = await request(`/problems/${slug}`, 200);
    assert.deepEqual(exercise.runnerLanguages, ['JavaScript', 'Python']);
    assert.equal(exercise.publicCases.length, exercise.examples.length);
    assert.equal(exercise.testCases, undefined);
  }
  await Problem.updateOne({ slug: 'reverse-string' }, { $unset: { 'starterCode.Python': 1 } });
  const legacy = await request('/problems/reverse-string', 200);
  assert.deepEqual(legacy.runnerLanguages, ['JavaScript', 'Python']);
  assert.match(legacy.starterCode.Python, /^def reverseString\(s\):/);
  const path = '/problems/binary-search';
  assert.deepEqual(await request(`${path}/submissions`, 200, { token }), []);
  const run = await request(`${path}/run`, 200, { method: 'POST', body: { code: correctCode } });
  assert.equal(run.status, 'Accepted');
  assert.equal(run.results.length, problem.publicCases.length);
  assert.equal(judgedCaseCount, problem.publicCases.length);

  const wrong = await request(`${path}/submit`, 201, { token, method: 'POST', body: { code: wrongCode } });
  assert.equal(wrong.status, 'Wrong Answer');
  const accepted = await request(`${path}/submit`, 201, { token, method: 'POST', body: { code: correctCode } });
  assert.equal(accepted.status, 'Accepted');
  assert.ok(judgedCaseCount > run.results.length);
  assert.deepEqual(accepted.results, []);

  judgeAvailable = false;
  const unavailable = await request(`${path}/submit`, 503, { token, method: 'POST', body: { code: correctCode } });
  assert.equal(unavailable.status, 'Runner Unavailable');

  const { token: signedInAgain } = await login(emails[0]);
  const historyPath = `${path}/submissions`;
  const history = await request(historyPath, 200, { token: signedInAgain });
  assert.deepEqual(history.map(({ status }) => status), ['Accepted', 'Wrong Answer']);
  const progress = await request('/progress/me', 200, { token: signedInAgain });
  for (const field of Object.values(lessonProgressFields)) assert.equal(progress[field], true);
  assert.equal(progress.accepted['binary-search'], accepted.submission.createdAt);
  assert.deepEqual(progress.activityDays, [accepted.submission.createdAt.slice(0, 10)]);
  const stats = await request('/stats/me', 200, { token: signedInAgain });
  assert.equal(stats.solvedCount, 1);
  assert.equal(stats.xp, 50);

  const second = await request('/progress/me', 200, { token: secondToken });
  for (const field of Object.values(lessonProgressFields)) assert.equal(second[field], false);
  assert.deepEqual(second.accepted, {});
  assert.deepEqual(await request(historyPath, 200, { token: secondToken }), []);

  const post=(url,body={},auth=token,expected=200)=>request('/career/'+url,expected,{method:'POST',token:auth,body});
  await request('/career/readiness',401);
  const rows=await request('/career/readiness',200,{token});
  assert.deepEqual(rows,[{slug:'binary-search',attempts:2,accepted:1,languages:['JavaScript']}]);
  assert.deepEqual(await request('/career/readiness',200,{token:secondToken}),[]);
  await request('/admin/metrics',403,{token});
  await request('/career/study',403,{token});
  await request('/career/rooms',401,{method:'POST',body:{}});
  const {invite}=await post('rooms',{slug:'bundles-join-ropes',language:'C++'},token,201);
  assert.equal((await post('room',{invite},secondToken)).owner,false);
  const edit={invite,version:0,action:'save',code:'// partner'};
  assert.equal((await post('room',edit,secondToken)).version,1);
  await post('room',edit,token,409);
  assert.equal((await post('room',{invite})).code,edit.code);
  await post('room',{invite,action:'close'},secondToken,404);
  await post('room',{invite,action:'close'});
  await post('room',{invite},secondToken,404);

  const contest=await post('contest',{action:'join'});
  assert.equal(contest.board[0].score,0);
  const target=await Problem.findOne({slug:contest.slugs[0]});
  const learner=await User.findOne({email:emails[0]});
  for (const status of ['Wrong Answer','Accepted','Accepted']) {
    await Submission.create({userId:learner._id,problemId:target._id,status,language:'Java',code:'test'});
  }
  const other=await post('contest',{},secondToken);
  assert.equal(other.board[0].score,1);
  assert.equal(other.joined,false);
  assert.ok(!JSON.stringify(other).includes(emails[0]));
  assert.ok(!JSON.stringify(other).includes(String(learner._id)));
  assert.deepEqual((await post('contest',{action:'leave'})).board,[]);
  const response={completed:['run'],rating:4,seconds:180,friction:'editor'};
  await post('study',response,token,400);
  await post('study',{...response,consent:true});
  await User.updateOne({_id:learner._id},{role:'admin'});
  const admin=(await login(emails[0])).token;
  assert.deepEqual(await request('/career/study',200,{token:admin}),{responses:1});
  assert.ok((await request('/admin/metrics',200,{token:admin})).requests>0);
  const participants = [secondToken];
  for (let i = 0; i < 3; i++) {
    const email = 'study-' + i + '@example.test';
    await User.create({name:'Study fixture', email, password:hash, emailVerified:true});
    participants.push((await login(email)).token);
  }
  for (const participant of participants) {
    await post('study',{consent:true,completed:['run','review','replay'],rating:5,seconds:120,friction:'none'},participant);
  }
  const report = await request('/career/study',200,{token:admin});
  assert.equal(report.responses,5);
  assert.equal(report.seconds,132);
  assert.equal(report.rating,4.8);
  assert.equal(report.friction.none,4);
  assert.deepEqual(report.completed,{run:5,review:4,replay:4});
  await post('study',{...response,consent:true,rating:3});
  assert.equal((await request('/career/study',200,{token:admin})).rating,4.6);
  await request('/career/study',200,{method:'DELETE',token});
  assert.deepEqual(await request('/career/study',200,{token:admin}),{responses:4});
  await User.updateOne({_id:learner._id},{role:'student'});
  await request('/admin/metrics',403,{token:admin});
});
