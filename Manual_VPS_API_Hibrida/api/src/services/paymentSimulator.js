function decidePayment({ typeCode, amountCents, approvedCents, creditLimitCents, coupon }) {
  if (typeCode === 'CREDIT_CARD' && creditLimitCents != null && approvedCents + amountCents > creditLimitCents) {
    return { approved: false, reason: 'Límite excedido de crédito' };
  }
  if (typeCode === 'GIFT_COUPON') {
    if (!coupon || !coupon.active) return { approved: false, reason: 'Cupón inválido, inactivo o vencido' };
    if (coupon.balanceCents < amountCents) return { approved: false, reason: 'Saldo insuficiente en el cupón' };
  }
  return { approved: true, reason: 'Pago autorizado por simulador' };
}

function paymentStatus({ dueCents, approvedCents, hasDeclinedAttempt }) {
  if (approvedCents >= dueCents) return 'paid';
  if (approvedCents > 0) return 'partially_paid';
  return hasDeclinedAttempt ? 'payment_failed' : 'pending';
}

module.exports = { decidePayment, paymentStatus };
