// Money is integer halalas; every price already includes 15% VAT.
const Cart = {
  rates: { main: { small: 2500, big: 14900 }, other: { small: 3500, big: 24900 } },
  freeFrom: 300000,
  lineKey: (id, color, size) => [id, color, size || ''].join('|'),
  // lines: [{unit, qty, big}], zone: 'main' | 'other' | 'pickup'
  totals(lines, zone) {
    const items = lines.reduce((s, l) => s + l.unit * l.qty, 0);
    let delivery = 0;
    if (lines.length && zone !== 'pickup' && items < Cart.freeFrom)
      delivery = Cart.rates[zone][lines.some(l => l.big) ? 'big' : 'small'];
    const total = items + delivery, vat = Math.round(total * 15 / 115);
    return { items, delivery, total, vat, net: total - vat };
  }
};
if (typeof module !== 'undefined') module.exports = Cart;
