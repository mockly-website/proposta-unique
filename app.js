// Scelta del reparto: Capelli o Estetica. Senza JavaScript si vedono entrambi.
(function () {
  var bar = document.querySelector('[data-switch]');
  if (!bar) return;
  var tabs = Array.prototype.slice.call(bar.querySelectorAll('[role="tab"]'));
  var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });

  bar.hidden = false;
  bar.setAttribute('role', 'tablist');
  bar.setAttribute('aria-label', 'Reparto');
  panels.forEach(function (p, i) {
    p.setAttribute('role', 'tabpanel');
    p.setAttribute('aria-labelledby', tabs[i].id);
  });
  document.documentElement.classList.add('has-tabs');

  function select(index) {
    tabs.forEach(function (t, i) {
      var on = i === index;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panels[i].hidden = !on;
    });
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { select(i); });
    tab.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var next = (i + 1) % tabs.length; // due sole schede: avanti e indietro coincidono
      select(next);
      tabs[next].focus();
      e.preventDefault();
    });
  });

  // un collegamento a #estetica o #listino apre la scheda giusta
  function fromHash() {
    var target = location.hash && document.getElementById(location.hash.slice(1));
    var i = panels.findIndex(function (p) { return target && p.contains(target); });
    if (i < 0) return false;
    select(i);
    target.scrollIntoView();
    return true;
  }
  addEventListener('hashchange', fromHash);
  if (!fromHash()) select(0);
})();

// Richiesta di appuntamento: si compila qui e parte come messaggio WhatsApp (non salva nulla).
(function () {
  var NUMERO = '393791247750';
  var form = document.getElementById('richiesta');
  if (!form) return;
  var box = form.querySelector('[data-picks]');
  var giorno = document.getElementById('giorno');
  var nome = document.getElementById('nome');
  var note = document.getElementById('note');
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, text, cls) {
    var e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }

  // i servizi si leggono dalla pagina: scritti una volta sola
  var gruppi = [{ titolo: 'Capelli', voci: all('#capelli .bubbles strong').map(function (s) { return { nome: s.textContent }; }) }];
  all('#listino details').forEach(function (d) {
    gruppi.push({
      titolo: d.querySelector('summary span').textContent,
      voci: all('li', d).map(function (li) {
        var prezzo = li.querySelector('b:not(.ask)');
        return { nome: li.querySelector('span').textContent, prezzo: prezzo && prezzo.textContent };
      })
    });
  });

  gruppi.forEach(function (g) {
    var pick = el('details', '', 'pick');
    var summary = el('summary');
    var conta = el('b');
    summary.append(el('span', g.titolo), conta);
    var chips = el('div', '', 'chips');
    g.voci.forEach(function (v) {
      var label = el('label', '', 'chip');
      var input = el('input');
      input.type = 'checkbox';
      input.name = 'servizio';
      input.value = v.nome + ' (' + g.titolo.toLowerCase() + ')';
      var testo = el('span', v.nome);
      if (v.prezzo) testo.append(el('small', v.prezzo));
      label.append(input, testo);
      chips.append(label);
    });
    chips.addEventListener('change', function () {
      var n = all('input:checked', chips).length;
      conta.textContent = n ? (n === 1 ? '1 scelto' : n + ' scelti') : '';
    });
    pick.append(summary, chips);
    box.append(pick);
  });
  var picks = all('.pick', box);
  picks[0].open = true;

  var d = new Date();
  var oggi = [d.getFullYear(), ('0' + (d.getMonth() + 1)).slice(-2), ('0' + d.getDate()).slice(-2)].join('-');
  giorno.min = oggi;

  form.hidden = false;
  document.getElementById('diretto').hidden = true;

  // "Prenota i capelli" / "Prenota l'estetica" aprono il gruppo giusto
  all('[data-book]').forEach(function (a) {
    a.addEventListener('click', function () {
      var i = a.getAttribute('data-book') === 'estetica' ? 1 : 0;
      picks.forEach(function (p, n) { p.open = n === i; });
    });
  });

  function errore(id, testo, campo) {
    var p = document.getElementById(id);
    p.textContent = testo;
    p.hidden = !testo;
    if (campo) campo.setAttribute('aria-invalid', String(!!testo));
    return testo;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var scelti = all('input[name="servizio"]:checked', form).map(function (i) { return i.value; });
    var extra = note.value.trim();
    var primo = null;
    if (errore('err-servizi', scelti.length || extra ? '' : 'Scegli almeno un servizio, oppure scrivi in fondo cosa ti serve.')) primo = box.querySelector('summary');
    var dataNo = !giorno.value ? 'Scegli un giorno.' : giorno.value < oggi ? 'Scegli un giorno da oggi in poi.' : '';
    if (errore('err-giorno', dataNo, giorno)) primo = primo || giorno;
    if (errore('err-nome', nome.value.trim() ? '' : 'Scrivi il tuo nome.', nome)) primo = primo || nome;
    if (primo) { primo.focus(); return; }

    var p = giorno.value.split('-');
    var data = new Date(+p[0], p[1] - 1, +p[2]).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
    var righe = ['Ciao Unique! Vorrei prenotare.'];
    if (scelti.length) righe.push('Servizi: ' + scelti.join(', '));
    righe.push('Giorno: ' + data);
    righe.push('Momento: ' + form.querySelector('input[name="momento"]:checked').value);
    righe.push('Nome: ' + nome.value.trim());
    if (extra) righe.push('Note: ' + extra);
    location.href = 'https://wa.me/' + NUMERO + '?text=' + encodeURIComponent(righe.join('\n'));
  });
})();
