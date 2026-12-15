import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const code = read('apps-script/Code.gs') + '\n' + read('apps-script/OwnerSmsTest.gs');
const owner = 'owner@example.invalid';
const staff = 'staff@example.invalid';
const token = 'a'.repeat(64);
const key = 'F'.repeat(32);
const mobile = '09' + '0'.repeat(9);
const line = '3' + '0'.repeat(7);
const hash = v => createHash('sha256').update(v).digest('hex');
function setup(provider = "kavenegar") {
  const properties = { NEZAM636_ALLOWED_EMAILS: [owner, staff].join(','), SMS_TEST_PROVIDER: provider,
    SMS_TEST_OWNERS: owner, SMS_TEST_ENABLED: 'true', SMS_TEST_SLOT: 'READY', SMS_TEST_API_KEY: key,
    SMS_TEST_MOBILE: mobile, SMS_TEST_DEDICATED_LINE: line };
  const session = { email: owner };
  const calls = [];
  let locked = false;
  const service = { getProperty: k => properties[k] ?? null, setProperty: (k,v) => { properties[k] = v; } };
  const transport = { response(method) {
    if (method === 'send') return [{ messageid: 123, receptor: mobile, sender: line }];
    if (method === 'status') return [{ messageid: 123, status: 10 }];
    return [];
  } };
  const ctx = vm.createContext({
    PropertiesService: { getScriptProperties: () => service },
    CacheService: { getScriptCache: () => ({ get: k => k === 'NEZAM636_SESSION_' + hash(token) ? session.email : null }) },
    LockService: { getScriptLock: () => ({ tryLock() { if (locked) return false; locked = true; return true; }, releaseLock() { locked = false; } }) },
    UrlFetchApp: { fetch(url, options) {
      assert.ok(locked);
      if (provider === 'smsir') {
        assert.equal(options.headers['x-api-key'], key);
        assert.equal(options.followRedirects, false);
        assert.equal(options.validateHttpsCertificates, true);
        const path = new URL(url).pathname + new URL(url).search;
        assert.equal(new URL(url).origin, 'https://api.sms.ir');
        calls.push({ path, method: options.method, payload: options.payload && JSON.parse(options.payload) });
        const data = transport.response(path);
        return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ status: 1, data }) };
      }
      const method = url.split('/').pop().split('.')[0];
      assert.equal(url, 'https://api.kavenegar.com/v1/' + key + '/sms/' + method + '.json');
      assert.equal(options.followRedirects, false);
      calls.push({ method, payload: options.payload });
      const entries = transport.response(method);
      return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ return: { status: 200 }, entries }) };
    } }
  });
  vm.runInContext(code, ctx);
  ctx.hashText_ = hash;
  ctx.createJsonOutput = value => JSON.parse(JSON.stringify(value));
  const post = (command, extra = {}) => ctx.doPost({ postData: { contents: JSON.stringify({
    action: 'sync', healthCheck: true, ownerSmsTest: command, sessionToken: token, ...extra }) } });
  return { properties, service, session, calls, transport, post };
}

test('SMS requires enabled config, valid OTP session and membership in both allowlists', () => {
  const f = setup();
  for (const command of ['send', 'panel', 'delivery', 'inbound']) {
    assert.equal(f.post(command, { sessionToken: '' }).status, 'error');
    assert.equal(f.post(command, { sessionToken: 'b'.repeat(64) }).status, 'error');
    f.session.email = staff;
    assert.equal(f.post(command).status, 'error');
    f.session.email = owner;
  }
  for (const field of Object.keys(f.properties)) {
    const old = f.properties[field];
    delete f.properties[field];
    assert.equal(f.post('send').status, 'error', field);
    f.properties[field] = old;
  }
  assert.equal(f.post('send', { receptor: 'untrusted', message: 'custom' }).status, 'error');
  assert.equal(f.post('send', { email: owner }).status, 'error');
  assert.equal(f.post('unknown').status, 'error');
  assert.equal(f.post('delivery').status, 'error');
  assert.equal(f.post('inbound').status, 'error');
  assert.equal(f.post('panel').smsTest.canSend, true);
  assert.equal(f.calls.length, 0);
});

test('one fixed send; status by stored id; only matching fresh test acknowledgement escapes the adapter', () => {
  const f = setup();
  assert.equal(f.post('send').smsTest.accepted, true);
  assert.equal(f.post('send').status, 'error');
  assert.equal(f.post('panel').smsTest.canSend, false);
  assert.deepEqual({ ...f.calls[0].payload }, { sender: line, receptor: mobile, message: 'آزمایش پیامک دفتر ۶۳۶. برای تأیید فقط 636 را پاسخ دهید.' });
  assert.deepEqual(f.post('delivery').smsTest, { delivery: 10 });
  assert.equal(f.calls[1].payload.messageid, '123');
  const reply = { sender: mobile, receptor: line, date: Math.floor(Date.now() / 1000), message: '636' };
  f.transport.response = () => [{ ...reply, sender: 'other' }, { ...reply, receptor: 'other' }, { ...reply, date: 1 }, { ...reply, message: 'private' }];
  assert.deepEqual(f.post('inbound').smsTest, { acknowledged: false });
  f.transport.response = () => [reply];
  assert.deepEqual(f.post('inbound').smsTest, { acknowledged: true });
  assert.deepEqual(f.post('inbound').smsTest, { acknowledged: true });
  assert.deepEqual(f.calls.map(c => c.method), ['send', 'status', 'receive', 'receive']);
  f.properties.SMS_TEST_DEDICATED_LINE += '1';
  assert.equal(f.post('inbound').status, 'error');
});

test('uncertain send, lock contention, failed reservation and lost result cannot cause automatic resends', () => {
  for (const failure of ['timeout', 'persist before send', 'persist after send']) {
    const f = setup();
    let writes = 0;
    const save = f.service.setProperty;
    f.service.setProperty = (k,v) => {
      writes++;
      if ((failure === 'persist before send' && writes === 1) || (failure === 'persist after send' && writes === 2)) throw Error(key);
      save(k,v);
    };
    f.transport.response = () => {
      assert.equal(f.post('send').status, 'error');
      if (failure === 'timeout') throw Error(key);
      return [{ messageid: 123, receptor: mobile, sender: line }];
    };
    const response = f.post('send');
    assert.equal(response.status, 'error');
    assert.equal(JSON.stringify(response).includes(key), false);
    if (failure === 'persist before send') assert.equal(f.calls.length, 0);
    else {
      assert.equal(f.post('send').status, 'error');
      assert.equal(f.calls.length, 1);
    }
  }
});

test('SMS.ir uses header-only credentials, one mobile, validated delivery, and filters acknowledgements', () => {
  const f = setup('smsir');
  const smsLine = '500031450000000';
  f.properties.SMS_TEST_DEDICATED_LINE = smsLine;
  const mobileNumber = Number(mobile);
  const lineNumber = Number(smsLine);
  const reply = { number: lineNumber, mobile: mobileNumber, receivedDateTime: Math.floor(Date.now()/1000), messageText: '636' };
  let inbound = [{...reply, number: 12}, {...reply, mobile: 12}, {...reply, receivedDateTime: 1}, {...reply, messageText:'private'}];
  let delivery = { messageId: 123, mobile: mobileNumber, lineNumber, deliveryState: 10 };
  f.transport.response = path => {
    if (path === '/v1/send/bulk') return { messageIds: [123] };
    if (path === '/v1/send/123') return delivery;
    if (path === '/v1/receive/latest?count=20') return inbound;
    throw Error('unexpected route');
  };
  assert.deepEqual(f.post('panel').smsTest, { canSend: true });
  assert.deepEqual(f.post('send').smsTest, { accepted: true });
  assert.equal(f.post('send').status, 'error');
  assert.deepEqual(f.calls[0], { path:'/v1/send/bulk', method:'post', payload: {
    lineNumber, mobiles:[mobile], messageText:'آزمایش پیامک دفتر ۶۳۶. برای تأیید فقط 636 را پاسخ دهید.'
  } });
  assert.deepEqual(f.post('delivery').smsTest, { delivery: 10 });
  delivery = {...delivery, deliveryState:null};
  assert.deepEqual(f.post('delivery').smsTest, { delivery: null });
  delivery = {...delivery, messageId:124};
  assert.equal(f.post('delivery').status, 'error');
  assert.deepEqual(f.post('inbound').smsTest, { acknowledged: false });
  inbound = [reply];
  assert.deepEqual(f.post('inbound').smsTest, { acknowledged: true });
  assert.equal(f.calls.filter(c => c.method === 'post').length, 1);
  assert.equal(f.calls.filter(c => c.path.includes('/receive/')).length, 2);
});

test('SMS.ir refuses ambiguous multi-message responses and never resends', () => {
  const f = setup('smsir');
  f.transport.response = () => ({ messageIds: [123, 124] });
  assert.equal(f.post('send').status, 'error');
  assert.equal(f.post('send').status, 'error');
  assert.equal(f.calls.length, 1);
});
