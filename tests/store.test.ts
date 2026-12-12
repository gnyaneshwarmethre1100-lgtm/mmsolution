import test from 'node:test';
import assert from 'node:assert/strict';
import { cartLines } from '../src/store/cart';
import { calculateStatementBillAmount, boxesToBottles } from '../src/lib/statementPricing';
import { placeOrder } from '../functions/src/commerce';

test('cart retains supported whole box lines only', () => {
  assert.deepEqual(cartLines({ '1L': 2, '500ml': 0, '2L': 2 }), [
    { size: '1L', boxes: 2, amount: 199.99 },
  ]);
  assert.deepEqual(cartLines({ '1L': -1, '500ml': 1.5 }), []);
  assert.deepEqual(cartLines({ '1L': 10000 }), []);
  assert.equal(boxesToBottles(3), 36);
  assert.equal(calculateStatementBillAmount(3), 299.99);
});
function fixture() {
  const data = {
    order_id: 'MM-' + crypto.randomUUID(),
    boxes: 2,
    items: [{ bottle_size: '500ml', quantity: 1 }],
    total_amount: 1,
    payment_status: 'Paid',
    status: 'Delivered',
    customer_details: {
      phone: '9999999999',
      pincode: '585401',
      email: 'other@example.invalid',
      name: 'Test',
      address: 'Test',
      restaurant_name: 'Test',
    },
    branding: { type: 'Custom' },
    required_date: '2099-01-01',
  };
  const request = {
    data,
    auth: { uid: 'test', token: { email_verified: true, email: 'test@example.invalid' } },
  };
  const records = new Map<string, any>([['products/500ml', { available: true, stock: 5 }]]);
  const tx = {
    getAll: (...keys: string[]) =>
      keys.map((key) => ({
        exists: records.has(key),
        get: (field: string) => records.get(key)?.[field],
      })),
    create: (key: string, value: any) => records.set(key, value),
    set: (key: string, value: any) => records.set(key, value),
    update: (key: string, value: any) => records.set(key, { ...records.get(key), ...value }),
  };
  const db = { doc: (key: string) => key, runTransaction: (run: Function) => run(tx) };
  return { records, request, run: () => placeOrder(request as any, db as any) };
}
test('server derives price, owner, quantity and status; retries do not decrement stock again', async () => {
  const { records, request, run } = fixture();
  await run();
  await run();
  const order = records.get('orders/' + request.data.order_id);
  assert.equal(order.user_id, 'test@example.invalid');
  assert.equal(order.customer_details.email, order.user_id);
  assert.equal(order.total_amount, 199.99);
  assert.equal(order.items[0].quantity, 24);
  assert.equal(order.status, 'Pending');
  assert.equal(order.payment_status, 'Pending');
  assert.equal(records.get('products/500ml').stock, 3);
});
test('unverified accounts, blocks, invalid orders, rate limits and stock shortages fail closed', async () => {
  for (const mutate of [
    (f) => (f.request.auth.token.email_verified = false),
    (f) => f.records.set('blocked_users/test@example.invalid', {}),
    (f) => f.records.set('submission_limits/test', { at: Date.now() }),
    (f) => (f.request.data.boxes = 6),
    (f) => (f.request.data.boxes = -1),
    (f) => (f.request.data.items[0].bottle_size = '2L'),
    (f) => (f.request.data.customer_details.pincode = '123456'),
  ] as Array<(f: ReturnType<typeof fixture>) => unknown>) {
    const f = fixture();
    mutate(f);
    await assert.rejects(f.run);
    assert.equal(f.records.get('products/500ml').stock, 5);
  }
});
