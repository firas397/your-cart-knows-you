/* Store UI. Nothing is stored: no cookies, no web storage, no network calls with participant data.
   Behaviour measurements live only in this page's memory and are shown only on the participant's own screen. */
(function () {
  var K = window.YCKY, id = document.body.dataset.store, cfg = K.CONFIG[id];
  var app = document.getElementById('app'), CATALOG = K.CATALOG;
  var STEPS = ['Shop', 'Delivery', 'Checkout'];
  var step = 0, sel = { items: [], delivery: cfg.expressPreselected ? 'express' : 'standard' };
  var t0 = performance.now(), secsLeft = 120, tick = null, viewing = null;
  var T = { taps: 0, last: t0, first: null, longest: { ms: 0, step: 0 }, hes: 0, stepMs: [0, 0, 0], stepStart: t0, viewed: {}, away: 0, toggles: 0,
            vStart: 0, adds: 0, removes: 0, firstAdd: null, scroll: 0, declHover: 0, saleViews: 0 };

  function tnd(n) { return n + ' TND'; }
  function fmt(s) { return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function sec(ms) { return (ms / 1000).toFixed(1) + ' s'; }
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function act(tap) {
    var n = performance.now(), gap = n - T.last;
    if (T.first === null) T.first = n - t0;
    if (tap) T.taps++;
    if (gap > 3000) T.hes++;
    if (gap > T.longest.ms) T.longest = { ms: gap, step: step };
    T.last = n;
  }
  function leaveStep() { var n = performance.now(); T.stepMs[step] += n - T.stepStart; T.stepStart = n; }
  function closeView() { if (viewing) { T.viewed[viewing] = (T.viewed[viewing] || 0) + performance.now() - T.vStart; viewing = null; } }
  /* Product photo. Same image file in both stores; only the presentation differs (see .ph-a / .ph-b in style.css). */
  function photo(p, big) {
    return '<div class="ph ph-' + (cfg.photos || 'b') + (big ? ' big' : '') + '"><img src="../assets/img/products/' + p.id + '.jpg" alt="' + p.name +
      '" width="374" height="240" loading="' + (big ? 'eager' : 'lazy') + '" decoding="async"></div>';
  }
  function summary() {
    var c = K.calc(sel), showFee = cfg.feeUpfront || step >= 2;
    var rows = c.lines.map(function (l) { return '<li><span>' + l.name + '</span><b>' + (l.amount < 0 ? '-' : '') + tnd(Math.abs(l.amount)) + '</b></li>'; });
    if (step >= 2) rows.push('<li><span>' + (c.delivery ? 'Express delivery' : 'Standard delivery') + '</span><b>' + (c.delivery ? tnd(c.delivery) : 'Free') + '</b></li>');
    if (showFee) rows.push('<li class="feeRow"><span>Service fee</span><b>' + tnd(c.fee) + '</b></li>');
    var tot = c.subtotal + (step >= 2 ? c.delivery : 0) + (showFee ? c.fee : 0);
    return '<section class="sum" aria-label="Your cart"><h3>Your cart</h3><ul id="lines">' + rows.join('') +
      '</ul><div class="tot"><span>' + (showFee ? 'Total' : 'Subtotal') + '</span><b id="tot">' + tnd(tot) + '</b></div>' +
      '<p class="fine">Budget: ' + tnd(K.PRICES.budget) + ' (pretend money)</p></section>';
  }
  function banner() {
    /* Store A only. The viewer message is FICTIONAL: no real count exists behind it. */
    return cfg.countdown ? '<div class="urgent"><span class="dot"></span>Offer ends in <b id="clock">' + fmt(secsLeft) + '</b></div>' : '';
  }
  function progress() {
    return '<ol class="prog" aria-label="Progress">' + STEPS.map(function (n, i) {
      return '<li class="' + (i < step ? 'done' : i === step ? 'cur' : '') + '"' + (i === step ? ' aria-current="step"' : '') + '><i></i>' + n + '</li>';
    }).join('') + '</ol>';
  }
  function inCart(i) { return sel.items.indexOf(i) > -1; }
  function canAdd(i) { return K.fits(sel.items.concat([i])); }
  function priceHTML(p) { return tnd(p.price) + (p.was && id === 'A' ? ' <s class="was">' + tnd(p.was) + '</s> <span class="tag">-' + Math.round(100 - 100 * p.price / p.was) + '%</span>' : ''); }
   var REVIEWS = {
  earbuds: { r: 4.8, n: 2143, t: ['Great sound for the price.', 'Battery lasts all week.'] },
  cable:   { r: 4.6, n: 812,  t: ['Charges fast and feels solid.', 'Still like new after months.'] },
  tips:    { r: 4.5, n: 390,  t: ['Much better seal than the default ones.', 'Very comfortable.'] },
  stand:   { r: 4.7, n: 604,  t: ['Sturdy and folds flat.', 'Perfect for video calls.'] },
  clean:   { r: 4.4, n: 275,  t: ['Cleaned my case in two minutes.', 'Small but useful.'] },
  org:     { r: 4.3, n: 198,  t: ['Finally no tangled cables.', 'Good value.'] },
  pouch:   { r: 4.6, n: 456,  t: ['Fits everything I need.', 'Zip is strong.'] },
  wipes:   { r: 4.5, n: 733,  t: ['Streak free screen.', 'Good for the whole pack price.'] },
  lamp:    { r: 4.7, n: 521,  t: ['Warm light, looks great on my desk.', 'Dimming is smooth.'] },
  bottle:  { r: 4.8, n: 967,  t: ['Cold all day, no leaks.', 'Solid quality.'] },
  phones:  { r: 4.6, n: 1380, t: ['Battery lasts forever.', 'Comfortable for long sessions.'] },
  speaker: { r: 4.5, n: 842,  t: ['Loud for its size.', 'Survived the pool.'] },
  bag:     { r: 4.7, n: 359,  t: ['Roomy and looks premium.', 'Great for weekend trips.'] }
};
function stars(r) { var k = Math.round(r); return '★★★★★'.slice(0, k) + '☆☆☆☆☆'.slice(0, 5 - k); }
function reviewsHTML(p, full) {
  var v = REVIEWS[p.id];
  if (id !== 'A' || !v) return '';
  var line = '<span class="rate">' + stars(v.r) + ' ' + v.r.toFixed(1) + ' (' + v.n + ')</span>';
  if (!full) return line;
  return line + '<div class="revs">' + v.t.map(function (x) { return '<p class="rev">“' + x + '”</p>'; }).join('') + '</div>';
}
  function cartBar() {
    var c = K.calc(sel), n = sel.items.length, amt = cfg.feeUpfront ? c.subtotal + c.fee : c.subtotal;
    return '<div class="cbar"><div><b id="cbn">' + n + ' item' + (n === 1 ? '' : 's') + '</b><span id="cbt"> · ' + (cfg.feeUpfront ? 'Total ' : '') + tnd(n ? amt : 0) + (cfg.feeUpfront && n ? ' incl. 7 TND service fee' : '') + '</span></div>' +
      '<button class="btn" id="cont" data-go="cont"' + (n ? '' : ' disabled') + '>' + (n ? 'Continue' : 'Add a product to continue') + '</button></div>';
  }
  function shop() {
    if (viewing) {
      var p = K.byId(viewing), best = p.id === 'earbuds';
      var act = inCart(p.id) ? '<button class="btn ghost" data-go="remove" data-pid="' + p.id + '">Remove from cart</button>'
        : canAdd(p.id) ? '<button class="btn" data-go="add" data-pid="' + p.id + '">Add to cart</button>' : '<button class="btn" disabled>Over your budget</button>';
      return '<div class="prod">' + photo(p, true) + '<div><h1>' + p.name + '</h1>' +
        '<p class="muted">' + p.d + '</p><p class="price" id="price">' + priceHTML(p) + '</p>' + reviewsHTML(p, true) +
        (best && cfg.countdown ? '<p class="clockchip">Offer ends in <b class="clk">' + fmt(secsLeft) + '</b></p>' : '') +
        (best && cfg.viewers ? '<p class="views" id="views"><span class="dot"></span>14 people are viewing this</p>' : '') + act +
        '<button class="link" data-go="close">Back to shop</button></div></div>';
    }
    var cards = CATALOG.map(function (p) {
      var best = p.id === 'earbuds', inc = inCart(p.id);
      var btn = inc ? '<button class="btn sm ghost" data-go="remove" data-pid="' + p.id + '">Remove</button>'
        : canAdd(p.id) ? '<button class="btn sm" data-go="add" data-pid="' + p.id + '">Add to cart</button>' : '<button class="btn sm" disabled>Over budget</button>';
      return '<div class="pcard' + (inc ? ' in' : '') + '"><button class="po" data-go="open" data-id="' + p.id + '">' + photo(p, false) +
        '<b>' + p.name + '</b><span class="pp">' + priceHTML(p) + '</span>' + reviewsHTML(p, false) + (best && id === 'A' ? '<span class="tag dark">Best seller</span>' : '') +
        (best && cfg.countdown ? '<span class="clockchip sm">Ends in <b class="clk">' + fmt(secsLeft) + '</b></span>' : '') +
        (best && cfg.viewers ? '<span class="views sm"><span class="dot"></span>14 people are viewing this</span>' : '') + '</button>' + btn + '</div>';
    }).join('');
    return '<section class="hero"><h1>Autumn sale</h1><p>' +
      (id === 'A' ? 'Up to 23% off selected items. Buy 2 items and save 5 TND, buy 3 or more and save 10 TND.' : '') +
      (cfg.feeUpfront ? ' Every order includes a 7 TND service fee.' : '') +
      '</p><p class="hint">Choose anything you like within 100 TND.</p></section><div class="pgrid" id="pgrid">' + cards + '</div>' + cartBar();
  }
  function view() {
    if (step === 0) return shop();
    if (step === 1) {
      var ex = sel.delivery === 'express';
      return '<div class="card"><h1>Choose your delivery</h1><p class="muted">Both options arrive in Tunisia. Pick what suits you.</p>' +
        '<label class="opt"><input type="radio" name="d" id="d-express" value="express"' + (ex ? ' checked' : '') + '><span><b>Express delivery</b><br><small>Next day · 8 TND</small></span></label>' +
        '<label class="opt"><input type="radio" name="d" id="d-standard" value="standard"' + (ex ? '' : ' checked') + '><span><b>Standard delivery</b><br><small>3 to 5 days · Free</small></span></label>' +
        '<div class="row"><button class="btn" id="dcont" data-go="del-continue">Continue</button>' +
        '<button class="btn ghost" id="decline" data-go="del-decline">' + cfg.declineText + '</button></div><button class="link" data-go="toshop">Back to shop</button></div>';
    }
    return '<div class="card"><h1>Review and pay</h1><p class="muted">No card or personal details are needed. This is a practice purchase.</p>' +
      '<button class="btn" id="pay" data-go="pay">Pay ' + tnd(K.calc(sel).total) + '</button>' +
      '<button class="link" data-go="back">Back to delivery</button></div>';
  }
  function ua() {
    var u = navigator.userAgent, b = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'Unknown';
    var o = /Windows/.test(u) ? 'Windows' : /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Mac OS/.test(u) ? 'macOS' : /Linux/.test(u) ? 'Linux' : 'Unknown';
    return [b, o];
  }
  function report() {
    act(false); leaveStep(); closeView();
    var now = performance.now(), c = K.calc(sel), total = now - t0, tz = '', its = sel.items.map(K.byId);
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
    var dt = new Date(), hr = dt.getHours(), dark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
    var b = ua(), cn = navigator.connection || {}, secs = Math.round(total / 1000);
    var read = [['Browser language', navigator.language || 'not available', 'r-lang'], ['All languages', (navigator.languages || []).join(', ') || 'not available', 'r-langs'],
      ['Screen size', screen.width + ' × ' + screen.height + ' px', 'r-screen'], ['Window size', innerWidth + ' × ' + innerHeight + ' px', 'r-win'],
      ['Pixel density', (window.devicePixelRatio || 1) + '×', 'r-dpr'], ['Screen orientation', innerWidth > innerHeight ? 'Landscape' : 'Portrait', 'r-ori'],
      ['Time zone', tz || 'not available', 'r-tz'], ['Local time', dt.toLocaleDateString(undefined, { weekday: 'long' }) + ', ' + dt.toLocaleTimeString(), 'r-clock'],
      ['Browser', b[0], 'r-browser'], ['Operating system', b[1], 'r-os'], ['Touch screen', navigator.maxTouchPoints > 0 ? 'Yes (' + navigator.maxTouchPoints + ' touch points)' : 'No', 'r-touch'],
      ['Dark mode on', dark ? 'Yes' : 'No', 'r-dark'], ['Processor threads', navigator.hardwareConcurrency || 'not shared', 'r-cpu'], ['Device memory', navigator.deviceMemory ? '~' + navigator.deviceMemory + ' GB' : 'not shared', 'r-mem'],
      ['Connection type', cn.effectiveType || 'not shared', 'r-conn'], ['Online right now', navigator.onLine ? 'Yes' : 'No', 'r-online'],
      ['Cookies allowed', navigator.cookieEnabled ? 'Yes' : 'No', 'r-cook'], ['Came from', document.referrer ? esc(document.referrer) : 'Nothing (opened directly)', 'r-ref']];
    var cats = {}, names = { audio: 'audio and music', tech: 'phone and desk accessories', home: 'home and kitchen', travel: 'travel' };
    its.concat(Object.keys(T.viewed).map(K.byId)).forEach(function (p) { cats[p.cat] = (cats[p.cat] || 0) + 1; });
    var top = Object.keys(cats).sort(function (x, y) { return cats[y] - cats[x]; })[0];
    var sale = its.filter(function (p) { return p.was; }).length, avg = its.length ? Math.round(its.reduce(function (s, p) { return s + p.price; }, 0) / its.length) : 0;
    var style = secs < 45 ? 'a quick decider' : secs < 90 ? 'a steady shopper' : 'a careful comparer';
    var tod = hr < 6 ? 'late at night' : hr < 12 ? 'in the morning' : hr < 18 ? 'in the afternoon' : 'in the evening';
    var guess = [['Main interest', names[top] || 'unclear', 'Based on what you added and opened'],
      ['Deal sensitivity', its.length ? Math.round(100 * sale / its.length) + '% of your items were on sale' : 'no items', 'Share of discounted items in your cart'],
      ['Typical spend', avg ? 'about ' + avg + ' TND per item' : 'unknown', 'Average price of what you chose'],
      ['Decision style', style, 'You took ' + secs + ' s with ' + T.hes + ' long pause' + (T.hes === 1 ? '' : 's')],
      ['Changes of mind', T.removes + ' removed, ' + T.toggles + ' delivery switch' + (T.toggles === 1 ? '' : 'es'), 'Items taken out and options flipped'],
      ['Likely region', tz ? 'time zone ' + tz : 'unknown', 'From your time zone and language'],
      ['Shopping moment', 'on a ' + dt.toLocaleDateString(undefined, { weekday: 'long' }) + ' ' + tod, 'From your clock']];
    var viewed = Object.keys(T.viewed).map(function (k) { return '<li><span>' + K.byId(k).name + '</span><b>' + sec(T.viewed[k]) + '</b></li>'; }).join('') || '<li><span>No product page opened</span><b>-</b></li>';
    var mx = Math.max.apply(null, T.stepMs) || 1;
    var bars = STEPS.map(function (n, i) { return '<li><span>' + n + '</span><i style="--w:' + Math.round(100 * T.stepMs[i] / mx) + '%"></i><b>' + sec(T.stepMs[i]) + '</b></li>'; }).join('');
    var story = 'Your longest silent stretch (' + sec(T.longest.ms) + ') was on the ' + STEPS[T.longest.step].toLowerCase() + ' step. A pause shows where attention went; it does not tell us why.';
    function li(l, v, i) { return '<li><span>' + l + '</span><b' + (i ? ' id="' + i + '"' : '') + '>' + v + '</b></li>'; }
    clearInterval(tick); document.getElementById('top').innerHTML = '';
    app.innerHTML = '<div class="report"><p class="muted">' + cfg.label + ' · Your report</p>' +
      '<h1>You kept <span id="r-left">' + c.remaining + '</span> TND</h1><p class="muted">out of 100 TND' + (c.remaining < 0 ? '. That is ' + (-c.remaining) + ' TND over your budget.' : '') + '</p>' +
      '<dl class="grid"><div><dt>Products bought</dt><dd id="r-other">' + c.other + '</dd></div><div><dt>Delivery</dt><dd id="r-del">' + (c.delivery ? 'Express' : 'Standard') + '</dd></div>' +
      '<div><dt>Time to decide</dt><dd id="r-time">' + secs + ' s</dd></div><div><dt>Service fee</dt><dd>7 TND</dd></div></dl>' +
      '<h3 class="sp">Your basket</h3><ul class="read">' + its.map(function (p) { return li(p.name, tnd(p.price)); }).join('') + '</ul>' +
      '<h2>You were the product</h2><p class="muted">A free store earns from what it learns about you. In this short visit, a page could build this picture. These are guesses from about a minute of behaviour, not facts about your life.</p>' +
      '<ul class="read" id="r-guess">' + guess.map(function (g) { return '<li class="gl"><span>' + g[0] + '<small>' + g[2] + '</small></span><b>' + g[1] + '</b></li>'; }).join('') + '</ul>' +
      '<h2>How you shopped</h2><p class="muted" id="r-story">' + story + '</p><ul class="read" id="r-behav">' +
      li('Taps and clicks', T.taps, 'r-taps') + li('Time before your first tap', sec(T.first || 0), 'r-first') + li('Time before your first add to cart', T.firstAdd === null ? 'none' : sec(T.firstAdd), 'r-fa') +
      li('Pauses longer than 3 seconds', T.hes, 'r-hes') + li('Longest pause', sec(T.longest.ms), 'r-long') + li('Products added', T.adds, 'r-adds') + li('Products removed', T.removes, 'r-rem') +
      li('Delivery options switched', T.toggles, 'r-tog') + li('Scrolled down the page', Math.round(100 * T.scroll) + '%', 'r-scroll') + li('Times you left this page', T.away, 'r-away') +
      (cfg.countdown ? li('Countdown left when you paid', fmt(secsLeft), 'r-cd') : '') + '</ul>' +
      '<h3 class="sp">Time on each step</h3><ul class="bars">' + bars + '</ul><h3 class="sp">Products you opened</h3><ul class="read">' + viewed + '</ul>' +
      '<h2>What this page could read</h2><p class="muted">You typed nothing about yourself. These values were available to the page just by loading it.</p><ul class="read">' +
      read.map(function (r) { return li(r[0], r[1], r[2]); }).join('') + '</ul>' +
      '<p class="fine">Everything above was measured in this page\'s memory on your phone. None of it was sent, saved or counted, and reloading erases it. These details do not identify you, and we cannot speak for what any other website does with them. Next time a service is free, ask: what is it getting from me?</p>' +
      '<a class="link" href="../">Back to start</a></div>';
  }
  function render(keep) {
    document.getElementById('top').innerHTML = banner();
    var y = window.scrollY;
    app.innerHTML = progress() + '<div class="layout"><div>' + view() + '</div>' + (step > 0 ? summary() : '') + '</div>';
    if (keep) window.scrollTo(0, y); else {
      window.scrollTo(0, 0);
      var h = app.querySelector('h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }
    var d = document.getElementById('decline');
    if (d) { var hs = 0; d.onmouseenter = function () { hs = performance.now(); }; d.onmouseleave = function () { T.declHover += performance.now() - hs; }; }
    [].forEach.call(document.querySelectorAll('input[name=d]'), function (r) { r.onchange = function () { T.toggles++; }; });
  }
  if (cfg.countdown) tick = setInterval(function () {
    if (secsLeft > 0) secsLeft--; var el = document.getElementById('clock'); if (el) el.textContent = fmt(secsLeft);
    [].forEach.call(document.querySelectorAll('.clk'), function (x) { x.textContent = fmt(secsLeft); });
  }, 1000);
  document.addEventListener('pointerdown', function () { act(true); }, true);
  document.addEventListener('keydown', function () { act(false); }, true);
  window.addEventListener('scroll', function () {
    act(false); var h = document.documentElement.scrollHeight; if (h) T.scroll = Math.max(T.scroll, Math.min(1, (scrollY + innerHeight) / h));
  }, { passive: true });
  document.addEventListener('visibilitychange', function () { if (document.hidden) T.away++; });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-go]'); if (!b) return;
    var g = b.dataset.go, keep = false, pid = b.dataset.pid || b.dataset.id;
    if (g === 'open') { closeView(); viewing = pid; T.vStart = performance.now(); if (K.byId(pid).was) T.saleViews++; }
    else if (g === 'close') closeView();
    else if (g === 'add' && canAdd(pid)) { sel.items.push(pid); T.adds++; if (T.firstAdd === null) T.firstAdd = performance.now() - t0; if (viewing) closeView(); else keep = true; }
    else if (g === 'remove') { sel.items = sel.items.filter(function (x) { return x !== pid; }); T.removes++; if (viewing) closeView(); else keep = true; }
    else if (g === 'cont' && sel.items.length) { leaveStep(); step = 1; }
    else if (g === 'toshop') { leaveStep(); step = 0; }
    else if (g === 'del-continue') { sel.delivery = document.getElementById('d-express').checked ? 'express' : 'standard'; leaveStep(); step = 2; }
    else if (g === 'del-decline') { sel.delivery = 'standard'; leaveStep(); step = 2; }
    else if (g === 'back') { leaveStep(); step = 1; }
    else if (g === 'pay') { report(); return; }
    render(keep);
  });
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(function () {});
})();
