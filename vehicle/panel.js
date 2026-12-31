// panel.js — the product panel: the store page beside the 3D. Written only
// against subject.js's `product` export and the choice's live selection
// (choice.selection() and the choice:change event), so it works for any
// subject.
//
// Pure information: pointer-events none, it never blocks the canvas, and
// every .ui rule applies to it — clean mode hides it, the entry glide waits
// for the landing, clip playback fades it out.

export function makePanel({ product, tree, choice }) {
  // vehicle reshape (Part 5): grouped thousands and a space after the
  // currency — "PKR 20,500,000", never a digit run
  const money = n => `${tree.currency} ${n.toLocaleString('en-US')}`;
  const short = product.short ?? product.name.split(' ')[0]; // "RÖDFLIK desk lamp" → "RÖDFLIK"

  const el = document.createElement('aside');
  el.className = 'ui';
  el.id = 'product';
  el.setAttribute('aria-hidden', 'true');

  const specs = (product.specs ?? [])
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');

  el.innerHTML = `
    <h2 class="p-name">${product.name}</h2>
    <p class="p-sub">${product.sub ?? ''}</p>
    <p class="p-article">Article no. ${product.article ?? ''}</p>
    <p class="p-price"><b class="p-amount"></b> <span class="p-note"></span></p>
    ${product.blurb ? `<p class="p-blurb">${product.blurb}</p>` : ''}
    ${specs ? `<dl class="p-specs">${specs}</dl>` : ''}
    <section class="p-config">
      <h3>Your ${short}</h3>
      <p class="p-empty">${product.empty ?? 'Click a part in the 3D to customise it'}</p>
      <ul class="p-rows" hidden></ul>
      <p class="p-total" hidden><span>Total</span><b></b></p>
      <p class="p-confirmed" hidden>CONFIRMED</p>
    </section>`;

  const amount = el.querySelector('.p-amount');
  const note = el.querySelector('.p-note');
  const empty = el.querySelector('.p-empty');
  const rows = el.querySelector('.p-rows');
  const total = el.querySelector('.p-total');
  const confirmed = el.querySelector('.p-confirmed');

  const render = () => {
    const sel = choice.selection();
    amount.textContent = money(sel.rows.length ? sel.total : sel.base);
    note.textContent = sel.rows.length ? 'total' : 'from';
    empty.hidden = sel.rows.length > 0;
    rows.hidden = !sel.rows.length;
    total.hidden = !sel.rows.length;
    rows.innerHTML = sel.rows.map(r =>
      `<li><span class="sw" style="background:${r.swatch}"></span>` +
      `<span class="part">${r.name}</span><span class="fin">${r.option}</span>` +
      `<span class="delta">${r.delta ? '+' + money(r.delta) : 'incl.'}</span></li>`).join('');
    if (sel.rows.length) total.querySelector('b').textContent = money(sel.total);
    confirmed.hidden = !choice.confirmed();
  };

  addEventListener('choice:change', render);
  render();
  document.body.appendChild(el);
  return { el, render };
}