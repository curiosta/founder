/* Business-math calculators. Same-origin, no network calls, no storage.
   Each formula is the standard formula shown on the page. Rounding matches the page note:
   rupees to the nearest rupee, percentages to two decimal places, days and years to one decimal place,
   break-even quantities rounded up to the next whole unit. */
(function () {
  'use strict';
  var boxes = document.querySelectorAll('[data-calc]');
  if (!boxes.length) return;

  function inr(n, dp) {
    var r = Math.round(Math.abs(n));
    return (n < 0 && r !== 0 ? '-' : '') + '\u20b9' + Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: dp || 0, maximumFractionDigits: dp || 0 });
  }
  function pct(n) { return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%'; }
  function num(n, dp) { return n.toLocaleString('en-IN', { minimumFractionDigits: dp, maximumFractionDigits: dp }); }

  var FORMULAS = {
    margin: function (v) {
      if (v.price <= 0) return { error: 'Enter a selling price above zero.' };
      if (v.cost <= 0) return { error: 'Enter a cost price above zero.' };
      var profit = v.price - v.cost;
      return { profit: inr(profit), margin: pct(profit / v.price * 100), markup: pct(profit / v.cost * 100) };
    },
    gst: function (v, mode) {
      var taxable, gst;
      if (mode === 'incl') { taxable = v.amount * 100 / (100 + v.rate); gst = v.amount - taxable; }
      else { taxable = v.amount; gst = v.amount * v.rate / 100; }
      return { taxable: inr(taxable), gst: inr(gst), total: inr(taxable + gst) };
    },
    breakeven: function (v) {
      var c = v.price - v.variable;
      if (c <= 0) return { error: 'The selling price must be higher than the variable cost per unit. Otherwise each sale loses money and there is no break-even point.' };
      var units = Math.ceil(v.fixed / c - 1e-9);
      return { contribution: inr(c), units: num(units, 0), sales: inr(v.fixed * v.price / c) };
    },
    interest: function (v) {
      var si = v.principal * v.rate * v.years / 100;
      return { si: inr(si), total: inr(v.principal + si) };
    },
    cycle: function (v) {
      return { cycle: num(v.inventory + v.debtor - v.creditor, 1) };
    },
    payback: function (v) {
      if (v.inflow <= 0) return { error: 'Enter an annual net cash inflow above zero.' };
      return { payback: num(v.investment / v.inflow, 1) };
    },
    unitcost: function (v) {
      if (v.units <= 0) return { error: 'Enter the units made, above zero.' };
      var fu = v.fixed / v.units;
      return { fixedunit: inr(fu), full: inr(v.variable + fu) };
    },
    contribution: function (v) {
      if (v.price <= 0) return { error: 'Enter a price above zero.' };
      var c = v.price - v.variable;
      return { contribution: inr(c), margin: pct(c / v.price * 100) };
    }
  };

  Array.prototype.forEach.call(boxes, function (box) {
    var id = box.getAttribute('data-calc');
    var fn = FORMULAS[id];
    var form = box.querySelector('.calc-form');
    var msg = box.querySelector('.calc-msg');
    form.addEventListener('submit', function (e) { e.preventDefault(); });

    function read() {
      var v = {}, bad = false;
      box.querySelectorAll('input[type="number"]').forEach(function (inp) {
        var x = inp.value.trim() === '' ? NaN : Number(inp.value);
        if (!isFinite(x) || x < 0) bad = true;
        v[inp.name] = x;
      });
      return bad ? null : v;
    }

    function update() {
      var v = read();
      var outs = box.querySelectorAll('[data-out]');
      if (!v) {
        Array.prototype.forEach.call(outs, function (o) { o.textContent = '\u2013'; });
        msg.textContent = 'Enter a number, zero or more, in every box.';
        return;
      }
      var modeEl = box.querySelector('input[type="radio"]:checked');
      var res = fn(v, modeEl ? modeEl.value : null);
      if (res.error) {
        Array.prototype.forEach.call(outs, function (o) { o.textContent = '\u2013'; });
        msg.textContent = res.error;
        return;
      }
      msg.textContent = '';
      Array.prototype.forEach.call(outs, function (o) { o.textContent = res[o.getAttribute('data-out')]; });
    }
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    update();
  });
})();
