const { test } = require('node:test');
const assert = require('node:assert/strict');
const { estimate, models, daysLeft, nextDue, validSub, summaries, findErrors } = require('../core.js');
const errors = require('../errors.js');

const usage = { input: 10000, output: 2000, cache: 40, calls: 100, days: 30 };
const rates = { input: 2.5, cached: 0.25, output: 15 };
const near = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, actual + ' != ' + expected);

test('Normal and cached inputs form a partition, not two charges on the same tokens', () => {
  const bill = estimate(usage, rates);
  assert.equal(bill.count, 3000);
  near(bill.perCall, 0.046);
  near(bill.daily, 4.6);
  near(bill.total, 138);
  [45, 3, 90].forEach((v, i) => near(bill.amounts[i], v));
});
test('Cache endpoints, zero traffic and zero-priced custom rates', () => {
  near(estimate({ ...usage, cache: 0 }, rates).total, 165);
  near(estimate({ ...usage, cache: 100 }, rates).total, 97.5);
  assert.equal(estimate({ ...usage, calls: 0 }, rates).total, 0);
  assert.equal(estimate(usage, { input: 0, cached: 0, output: 0 }).total, 0);
});
test('No premature rounding for low-cost high-volume requests', () => {
  const cheap = estimate(
    { input: 1, output: 0, cache: 100, calls: 1000000, days: 30 },
    { input: 0.25, cached: 0.025, output: 1.5 },
  );
  near(cheap.total, 0.75);
});
test('Every price preset yields consistent charges across cache ratios', () => {
  for (const model of models) {
    assert.ok(model.url.startsWith('https://'));
    for (const cache of [0, 1, 30, 75, 100]) {
      const bill = estimate({ ...usage, cache }, model);
      near(
        bill.amounts.reduce((a, b) => a + b, 0),
        bill.total,
      );
      assert.ok(bill.total <= estimate({ ...usage, cache: 0 }, model).total + 1e-9);
    }
  }
});
test('Impossible costs are rejected', () => {
  for (const change of [
    { cache: 101 },
    { calls: -1 },
    { days: 0 },
    { output: NaN },
    { input: Infinity },
  ]) {
    assert.throws(() => estimate({ ...usage, ...change }, rates), RangeError);
  }
  assert.throws(() => estimate(usage, { ...rates, output: -1 }), RangeError);
});
test('Renewals preserve month-end anchors, including leap years', () => {
  const feb = nextDue('2027-01-31', 'monthly', 31);
  assert.equal(feb, '2027-02-28');
  assert.equal(nextDue(feb, 'monthly', 31), '2027-03-31');
  assert.equal(nextDue('2028-02-29', 'yearly', 29), '2029-02-28');
  assert.equal(nextDue('2031-02-28', 'yearly', 29), '2032-02-29');
  assert.equal(nextDue('2026-12-10', 'monthly'), '2027-01-10');
  assert.equal(daysLeft('2028-03-01', '2028-02-28'), 2);
});
test('Currencies stay separate, one-off and overdue items do not inflate recurring totals', () => {
  const rows = [
    ['USD', 120, 'yearly', '2027-01-08'],
    ['USD', 5, 'monthly', '2027-01-01'],
    ['CNY', 40, 'monthly', '2027-01-09'],
    ['CNY', 30, 'once', '2027-01-02'],
    ['EUR', 50, 'monthly', '2026-12-30'],
  ].map(([currency, amount, cycle, due]) => ({ currency, amount, cycle, due }));
  assert.deepEqual(summaries(rows, '2027-01-01'), {
    totals: { USD: 15, CNY: 40 },
    dueSoon: 3,
    expired: 1,
  });
});
test('Malformed locally saved rows are ignored', () => {
  const row = {
    name: 'Service',
    id: 'sub-123',
    due: '2028-02-29',
    anchor: 29,
    amount: 9,
    currency: 'USD',
    cycle: 'monthly',
  };
  assert.ok(validSub(row));
  for (const change of [
    { due: '2027-02-29' },
    { name: ' ' },
    { id: '" invalid' },
    { currency: '???' },
    { amount: -1 },
  ])
    assert.ok(!validSub({ ...row, ...change }));
});
test('An HTTP status can have multiple remedies, but a specific identifier narrows them', () => {
  assert.equal(findErrors(errors, 'HTTP 429').length, 2);
  assert.deepEqual(
    findErrors(errors, '429 insufficient_quota').map((r) => r[2]),
    ['额度或余额不足'],
  );
  assert.equal(findErrors(errors, '额度不足')[0][0], '429');
  assert.equal(findErrors(errors, 'INVALID_API_KEY')[0][0], '401');
  assert.equal(findErrors(errors, '跨域', 'network')[0][0], 'CORS');
  assert.equal(findErrors(errors, '401', 'network').length, 0);
  assert.equal(findErrors(errors, 'zzzzzzzz').length, 0);
});
