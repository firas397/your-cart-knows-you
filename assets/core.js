/* Shared shopping logic. Pure functions, no DOM, no storage. */
(function (root) {
  var PRICES = { budget: 100, fee: 7, express: 8 };
  var CONFIG = {
    A: { label: 'Store A', countdown: true, viewers: true, expressPreselected: true,
         declineText: "No thanks, I don't like saving money", feeUpfront: false, photos: 'a' },
    B: { label: 'Store B', countdown: false, viewers: false, expressPreselected: false,
         declineText: 'No thanks', feeUpfront: true, photos: 'b' }
  };
  /* Identical in both stores. price = current price, was = old price when on sale. */
  var CATALOG = [
    { id: 'earbuds', cat: 'audio', name: 'Aria Air wireless earbuds', price: 60, d: 'Bluetooth 5.3, 28 hours with the case.' },
    { id: 'cable', cat: 'tech', name: 'Braided USB-C cable', price: 12, was: 15, d: '1 metre, fast charging, tangle free.' },
    { id: 'tips', cat: 'audio', name: 'Memory-foam ear tips', price: 8, d: 'Three sizes, better seal and comfort.' },
    { id: 'stand', cat: 'tech', name: 'Aluminium phone stand', price: 14, was: 18, d: 'Folds flat, two viewing angles.' },
    { id: 'clean', cat: 'audio', name: 'Earbud cleaning kit', price: 7, d: 'Brush, pick and wipes for the case.' },
    { id: 'org', cat: 'tech', name: 'Cable organiser', price: 6, d: 'Silicone clips, set of four.' },
    { id: 'pouch', cat: 'travel', name: 'Travel pouch', price: 10, was: 13, d: 'Zipped, fits earbuds and cables.' },
    { id: 'wipes', cat: 'tech', name: 'Screen wipes, 20 pack', price: 4, d: 'Alcohol free, individually wrapped.' },
    { id: 'lamp', cat: 'home', name: 'Linen desk lamp', price: 30, was: 38, d: 'Warm light, dimmable touch base.' },
    { id: 'bottle', cat: 'home', name: 'Steel thermal bottle', price: 29, was: 36, d: 'Keeps drinks cold for 24 hours.' },
    { id: 'phones', cat: 'audio', name: 'Nomad over-ear headphones', price: 103, was: 129, d: 'Folding frame, 40 hour battery.' },
    { id: 'speaker', cat: 'audio', name: 'Pebble pocket speaker', price: 45, d: 'Waterproof, 12 hours of playback.' },
    { id: 'bag', cat: 'travel', name: 'Canvas weekender bag', price: 52, d: 'Waxed canvas, 32 litres.' }
  ];
  function byId(i) { return CATALOG.filter(function (p) { return p.id === i; })[0]; }
  function bundle(n) { return n >= 3 ? 10 : n >= 2 ? 5 : 0; }
  /* Fee is 7 TND in both stores; only WHEN it is shown differs. Offers: 2 items save 5 TND, 3+ items save 10 TND. */
  function calc(sel) {
    var lines = [], items = sel.items || [], express = sel.delivery === 'express';
    items.forEach(function (i) { var p = byId(i); lines.push({ id: i, name: p.name, amount: p.price }); });
    if (bundle(items.length)) lines.push({ id: 'bundle', name: 'Bundle offer (' + items.length + ' items)', amount: -bundle(items.length) });
    var subtotal = lines.reduce(function (s, l) { return s + l.amount; }, 0);
    var delivery = express ? PRICES.express : 0;
    var total = subtotal + delivery + PRICES.fee;
    return { lines: lines, subtotal: subtotal, delivery: delivery, fee: PRICES.fee, total: total,
             remaining: PRICES.budget - total, other: items.length };
  }
  /* Items plus the fee must fit the budget (delivery choice is never blocked). */
  function fits(items) { return calc({ items: items, delivery: 'standard' }).total <= PRICES.budget; }
  var api = { PRICES: PRICES, CONFIG: CONFIG, CATALOG: CATALOG, byId: byId, calc: calc, fits: fits, bundle: bundle };
  if (typeof module !== 'undefined') module.exports = api; else root.YCKY = api;
})(this);
