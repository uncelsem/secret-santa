(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const STORE = 'secret-santa-v1';

  // --- кодирование ссылок (base64url от UTF-8 JSON) ---
  const enc = obj => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(obj))))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const dec = s => JSON.parse(new TextDecoder().decode(
    Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));

  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // --- экран участника ---
  const hash = new URLSearchParams(location.hash.slice(1));
  if (hash.get('r')) {
    let data;
    try { data = dec(hash.get('r')); } catch (e) { data = null; }
    $('reveal').hidden = false;
    if (!data || !data.g || !data.r) { $('r-hello').textContent = 'Ссылка повреждена 😕'; $('gift').hidden = true; return; }
    $('r-event').textContent = data.e || '';
    $('r-hello').textContent = `Привет, ${data.g}!`;
    $('r-name').textContent = data.r;
    $('r-budget').textContent = data.b ? `Бюджет: ${data.b}` : '';
    $('gift').addEventListener('click', () => {
      $('gift').classList.add('open');
      setTimeout(() => { $('gift').hidden = true; $('r-hint').hidden = true; $('r-answer').hidden = false; }, 450);
    });
    return;
  }

  // --- экран организатора ---
  $('setup').hidden = false;
  let state = { event: '', budget: '', people: [], exclusions: [], noMutual: false };
  try { Object.assign(state, JSON.parse(localStorage.getItem(STORE)) || {}); } catch (e) { /* ignore */ }
  const save = () => localStorage.setItem(STORE, JSON.stringify(state));

  $('event').value = state.event;
  $('budget').value = state.budget;
  $('no-mutual').checked = state.noMutual;
  $('event').oninput = e => { state.event = e.target.value; save(); };
  $('budget').oninput = e => { state.budget = e.target.value; save(); };
  $('no-mutual').onchange = e => { state.noMutual = e.target.checked; save(); };

  function render() {
    $('people').innerHTML = state.people.map((p, i) =>
      `<li><span>${esc(p)}</span><button class="x" data-p="${i}" aria-label="Удалить">✕</button></li>`).join('');
    $('exclusions').innerHTML = state.exclusions.map(([a, b], i) =>
      `<li><span>${esc(a)} ↔ ${esc(b)}</span><button class="x" data-e="${i}" aria-label="Удалить">✕</button></li>`).join('');
    const opts = state.people.map(p => `<option>${esc(p)}</option>`).join('');
    $('ex-a').innerHTML = opts; $('ex-b').innerHTML = opts;
    if (state.people.length > 1) $('ex-b').selectedIndex = 1;
    $('results').hidden = true;
    $('error').textContent = '';
  }

  $('add-form').onsubmit = e => {
    e.preventDefault();
    const name = $('name').value.trim();
    if (!name) return;
    if (state.people.some(p => p.toLowerCase() === name.toLowerCase())) {
      $('error').textContent = `«${name}» уже в списке`; return;
    }
    state.people.push(name); $('name').value = ''; save(); render(); $('name').focus();
  };

  $('people').onclick = e => {
    const i = e.target.dataset.p; if (i === undefined) return;
    const name = state.people.splice(+i, 1)[0];
    state.exclusions = state.exclusions.filter(x => !x.includes(name));
    save(); render();
  };
  $('exclusions').onclick = e => {
    const i = e.target.dataset.e; if (i === undefined) return;
    state.exclusions.splice(+i, 1); save(); render();
  };
  $('add-ex').onclick = () => {
    const a = $('ex-a').value, b = $('ex-b').value;
    if (!a || !b || a === b) { $('error').textContent = 'Выберите двух разных участников'; return; }
    if (state.exclusions.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return;
    state.exclusions.push([a, b]); save(); render();
  };

  $('run').onclick = () => {
    $('error').textContent = '';
    if (state.people.length < 3) { $('error').textContent = 'Нужно минимум 3 участника'; return; }
    const res = SecretSanta.draw(state.people, state.exclusions, { noMutual: state.noMutual });
    if (!res) { $('error').textContent = 'С такими исключениями жеребьёвка невозможна — уберите часть ограничений'; return; }
    const base = location.href.split('#')[0];
    $('links').innerHTML = state.people.map(g => {
      const url = `${base}#r=${enc({ g, r: res[g], e: state.event, b: state.budget })}`;
      return `<li><span>${esc(g)}</span><span class="row">
        <button class="copy" data-url="${esc(url)}">Копировать</button>
        ${navigator.share ? `<button class="share" data-name="${esc(g)}" data-url="${esc(url)}">Отправить</button>` : ''}
      </span></li>`;
    }).join('');
    $('results').hidden = false;
    $('results').scrollIntoView({ behavior: 'smooth' });
  };

  async function copy(text, btn) {
    try { await navigator.clipboard.writeText(text); } catch (e) { prompt('Скопируйте ссылку:', text); return; }
    const old = btn.textContent; btn.textContent = 'Скопировано ✓';
    setTimeout(() => (btn.textContent = old), 1500);
  }
  $('links').onclick = e => {
    const b = e.target;
    if (b.classList.contains('copy')) copy(b.dataset.url, b);
    if (b.classList.contains('share')) navigator.share({ title: 'Тайный Санта', text: `${b.dataset.name}, это твоя ссылка Тайного Санты 🎁`, url: b.dataset.url }).catch(() => {});
  };
  $('copy-all').onclick = e => {
    const lines = [...document.querySelectorAll('#links li')].map(li =>
      `${li.firstElementChild.textContent}: ${li.querySelector('.copy').dataset.url}`);
    copy(lines.join('\n'), e.target);
  };

  render();
})();
