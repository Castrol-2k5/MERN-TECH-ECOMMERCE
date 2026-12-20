import assert from 'node:assert/strict';
import test from 'node:test';
import axios from 'axios';
import { configureStore } from '@reduxjs/toolkit';
import auth, { bootstrapAuth, setCredentials } from '../src/store/slices/authSlice.js';
import client, { injectStore } from '../src/services/axiosClient.js';
import { cartService } from '../src/features/cart/services/cartService.js';

const createStore = () => {
  const store = configureStore({ reducer: { auth } });
  injectStore(store);
  return store;
};
const credentials = id => setCredentials({ user: { _id: id }, accessToken: 'token-' + id });
const reply = (config, data) => ({ status: 200, config, data: { data } });

test('Hai lần khởi tạo dùng chung refresh và không ghi đè phiên đăng nhập mới', async t => {
  const store = createStore();
  let calls = 0;
  const original = axios.defaults.adapter;
  t.after(() => { axios.defaults.adapter = original; });
  axios.defaults.adapter = async config => {
    if (config.url.endsWith('/refresh-token')) {
      calls++;
      return reply(config, { accessToken: 'previous' });
    }
    return reply(config, { user: { _id: 'previous' } });
  };
  const pending = [store.dispatch(bootstrapAuth()), store.dispatch(bootstrapAuth())];
  store.dispatch(credentials('new'));
  await Promise.all(pending);
  assert.equal(calls, 1);
  assert.equal(store.getState().auth.accessToken, 'token-new');
});

test('Nhiều lỗi 401 chỉ làm mới một lần và thử lại từng yêu cầu một lần', async t => {
  const store = createStore();
  store.dispatch(credentials('a'));
  const original = axios.defaults.adapter;
  const local = client.defaults.adapter;
  t.after(() => { axios.defaults.adapter = original; client.defaults.adapter = local; });
  let refreshes = 0;
  let attempts = 0;
  axios.defaults.adapter = async config => {
    refreshes++;
    return reply(config, { accessToken: 'renewed' });
  };
  client.defaults.adapter = async config => {
    attempts++;
    if (!config._retry) throw Object.assign(new Error('expired'), { config, response: { status: 401 } });
    assert.equal(config.headers.Authorization, 'Bearer renewed');
    return reply(config, {});
  };
  await Promise.all([client.get('/one'), client.get('/two')]);
  assert.equal(refreshes, 1);
  assert.equal(attempts, 4);
});

test('Đọc giỏ sau khi gộp và không gửi dữ liệu đang chờ sang tài khoản khác', async t => {
  const store = createStore();
  store.dispatch(credentials('a'));
  const local = client.defaults.adapter;
  t.after(() => { client.defaults.adapter = local; });
  const requests = [];
  client.defaults.adapter = async config => {
    requests.push(config.method);
    return reply(config, { cart: { items: [] } });
  };
  await Promise.all([cartService.mergeCart([]), cartService.getMyCart()]);
  const stale = cartService.syncCart([]);
  store.dispatch(credentials('b'));
  await assert.rejects(stale, /Phiên đăng nhập/);
  assert.deepEqual(requests, ['post', 'get']);
});
