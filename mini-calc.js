// Mini tip calculator for island guides.
// Usage: <div class="mini-calc" data-island="aruba"></div> and load this file.
(function () {
  var ISL = {
    aruba:   { name: 'Aruba',   tips: [15, 18, 20], def: 18, code: 'AWG', sym: 'Afl', rate: 1.79, color: '#b4441a' },
    bonaire: { name: 'Bonaire', tips: [10, 12, 15], def: 12, code: 'USD', sym: '$',   rate: 1,    color: '#006a80' },
    curacao: { name: 'Cura\u00e7ao', tips: [10, 12, 15], def: 12, code: 'XCG', sym: 'Cg', rate: 1.79, color: '#1d5fa6' }
  };

  var css = '' +
    '.mini-calc{border:2px solid var(--mc,#0b5f6b);border-radius:18px;background:#fff;padding:20px;margin:24px 0;font-family:inherit;box-shadow:0 6px 24px rgba(18,48,58,.08)}' +
    'html body .mini-calc p.mc-title{font-size:22px!important;font-weight:800;margin:0 0 4px;color:#12303a;line-height:1.25}' +
    'html body .mini-calc p.mc-sub{font-size:15px!important;color:#3d5560;margin:0 0 16px}' +
    '.mc-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start}' +
    '.mc-label{display:block;font-size:14px;font-weight:800;color:#12303a;margin:0 0 6px}' +
    '.mc-bill{display:flex;align-items:center;border:2px solid #e6ded0;border-radius:12px;padding:0 14px;background:#faf6ef}' +
    '.mc-bill:focus-within{border-color:var(--mc,#0b5f6b);background:#fff}' +
    '.mc-bill span{font-size:20px;font-weight:700;color:#3d5560;margin-right:4px}' +
    '.mc-bill input{border:0;outline:0;background:transparent;font:inherit;font-size:26px;font-weight:800;color:#12303a;width:100%;padding:10px 0;min-width:0;-moz-appearance:textfield;appearance:textfield}' +
    '.mc-bill input::-webkit-inner-spin-button,.mc-bill input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}' +
    '.mc-pcts{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:12px}' +
    '.mc-pcts button{font:inherit;font-size:16px;font-weight:700;padding:11px 4px;border-radius:10px;border:2px solid #e6ded0;background:#fff;color:#3d5560;cursor:pointer}' +
    '.mc-pcts button[aria-pressed="true"]{background:var(--mc,#0b5f6b);border-color:var(--mc,#0b5f6b);color:#fff}' +
    '.mc-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;font-size:15px;color:#12303a}' +
    '.mc-row label{display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600}' +
    '.mc-row input[type=checkbox]{width:20px;height:20px;accent-color:var(--mc,#0b5f6b)}' +
    '.mc-step{display:flex;align-items:center;border:2px solid #e6ded0;border-radius:10px;overflow:hidden}' +
    '.mc-step button{font:inherit;font-size:20px;font-weight:700;width:42px;height:40px;border:0;background:#fff;color:var(--mc,#0b5f6b);cursor:pointer}' +
    '.mc-step output{min-width:34px;text-align:center;font-weight:800}' +
    '.mc-out{background:var(--mc,#0b5f6b);color:#fff;border-radius:14px;padding:18px}' +
    '.mc-out-k{font-size:13px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;opacity:.9}' +
    '.mc-total{font-size:40px;font-weight:800;line-height:1.1;margin:2px 0 10px}' +
    '.mc-lines{display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;font-size:15px}' +
    '.mc-lines b{display:block;font-size:18px}' +
    '.mc-local{margin-top:10px;font-size:14px;opacity:.92}' +
    '.mc-warn{display:none;margin-top:12px;background:#fff6dc;border:1px solid #f0d27a;color:#6b4a00;border-radius:10px;padding:10px 12px;font-size:14px;line-height:1.5}' +
    '.mc-warn.show{display:block}' +
    '.mc-more{display:inline-block;margin-top:14px;font-size:15px;font-weight:700;color:var(--mc,#0b5f6b)}' +
    '@media(max-width:600px){.mc-grid{grid-template-columns:1fr}.mini-calc{padding:16px}.mc-total{font-size:34px}}';

  function money(v, sym) {
    return (sym === '$' ? '$' : sym + ' ') + v.toFixed(2);
  }

  function build(el) {
    var d = ISL[el.getAttribute('data-island')];
    if (!d) return;
    el.style.setProperty('--mc', d.color);
    var id = 'mc' + Math.random().toString(36).slice(2, 7);
    el.innerHTML =
      '<p class="mc-title">' + d.name + ' tip calculator</p>' +
      '<p class="mc-sub">Type your bill. The tip updates as you type.</p>' +
      '<div class="mc-grid"><div>' +
        '<label class="mc-label" for="' + id + 'b">Bill amount (USD)</label>' +
        '<div class="mc-bill"><span>$</span><input id="' + id + 'b" type="number" inputmode="decimal" min="0" step="0.01" placeholder="0.00"></div>' +
        '<div class="mc-pcts" role="group" aria-label="Tip percentage">' +
          d.tips.map(function (p) { return '<button type="button" data-p="' + p + '" aria-pressed="' + (p === d.def) + '">' + p + '%</button>'; }).join('') +
        '</div>' +
        '<div class="mc-row"><label><input type="checkbox" class="mc-sc"> Service charge already on the bill</label></div>' +
        '<div class="mc-row"><span style="font-weight:600">Split between</span><div class="mc-step"><button type="button" class="mc-minus" aria-label="One person less">\u2212</button><output class="mc-n">1</output><button type="button" class="mc-plus" aria-label="One person more">+</button></div></div>' +
        '<div class="mc-warn">Service charge included: you have already tipped. Add a few dollars in cash only for great service.</div>' +
      '</div><div class="mc-out" aria-live="polite">' +
        '<div class="mc-out-k">Total to pay</div><div class="mc-total">$0.00</div>' +
        '<div class="mc-lines"><div>Tip<b class="mc-tip">$0.00</b></div><div class="mc-pp-wrap">Per person<b class="mc-pp">$0.00</b></div></div>' +
        (d.code !== 'USD' ? '<div class="mc-local"></div>' : '') +
      '</div></div>' +
      '<a class="mc-more" href="/?island=' + el.getAttribute('data-island') + '">Open the full calculator with every situation \u2192</a>';

    var pct = d.def, n = 1;
    var bill = el.querySelector('input[type=number]'), sc = el.querySelector('.mc-sc');
    function calc() {
      var b = parseFloat(bill.value) || 0;
      var p = sc.checked ? 0 : pct;
      var tip = b * p / 100, tot = b + tip;
      el.querySelector('.mc-total').textContent = money(tot, '$');
      el.querySelector('.mc-tip').textContent = money(tip, '$') + (sc.checked ? '' : ' (' + pct + '%)');
      el.querySelector('.mc-pp').textContent = money(tot / n, '$');
      el.querySelector('.mc-warn').classList.toggle('show', sc.checked);
      var loc = el.querySelector('.mc-local');
      if (loc) loc.textContent = 'In ' + d.code + ': ' + money(tot * d.rate, d.sym) + ' total, tip ' + money(tip * d.rate, d.sym);
    }
    bill.addEventListener('input', calc);
    sc.addEventListener('change', calc);
    el.querySelectorAll('.mc-pcts button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        pct = +btn.getAttribute('data-p');
        el.querySelectorAll('.mc-pcts button').forEach(function (x) { x.setAttribute('aria-pressed', x === btn); });
        calc();
      });
    });
    el.querySelector('.mc-minus').addEventListener('click', function () { if (n > 1) { n--; el.querySelector('.mc-n').textContent = n; calc(); } });
    el.querySelector('.mc-plus').addEventListener('click', function () { if (n < 20) { n++; el.querySelector('.mc-n').textContent = n; calc(); } });
    calc();
  }

  function init() {
    var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    document.querySelectorAll('.mini-calc').forEach(build);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
