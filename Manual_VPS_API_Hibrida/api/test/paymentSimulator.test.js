const test = require('node:test');
const assert = require('node:assert/strict');
const { decidePayment, paymentStatus } = require('../src/services/paymentSimulator');

test('credit simulator authorizes installments under the limit and rejects an over-limit attempt', () => {
  const limitCents = 2500000;
  const installmentCents = 458945;
  for (let installment = 0; installment < 5; installment += 1) {
    assert.equal(decidePayment({
      typeCode: 'CREDIT_CARD',
      amountCents: installmentCents,
      approvedCents: installment * installmentCents,
      creditLimitCents: limitCents,
    }).approved, true);
  }
  assert.deepEqual(decidePayment({
    typeCode: 'CREDIT_CARD',
    amountCents: installmentCents,
    approvedCents: installmentCents * 5,
    creditLimitCents: limitCents,
  }), { approved: false, reason: 'Límite excedido de crédito' });
});

test('gift coupon payment requires an active coupon with enough balance', () => {
  assert.equal(decidePayment({
    typeCode: 'GIFT_COUPON',
    amountCents: 5000,
    coupon: { active: true, balanceCents: 5000 },
  }).approved, true);
  assert.equal(decidePayment({
    typeCode: 'GIFT_COUPON',
    amountCents: 5001,
    coupon: { active: true, balanceCents: 5000 },
  }).approved, false);
  assert.equal(decidePayment({
    typeCode: 'GIFT_COUPON',
    amountCents: 1,
    coupon: { active: false, balanceCents: 5000 },
  }).approved, false);
});

test('payment status preserves an authorized partial payment after a declined installment', () => {
  assert.equal(paymentStatus({
    dueCents: 2753669,
    approvedCents: 2294725,
    hasDeclinedAttempt: true,
  }), 'partially_paid');
  assert.equal(paymentStatus({
    dueCents: 2753669,
    approvedCents: 2753669,
    hasDeclinedAttempt: true,
  }), 'paid');
});
