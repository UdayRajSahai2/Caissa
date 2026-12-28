/* Mockup behaviour only: theme switch, heat selection, one puzzle. */
const root = document.documentElement;
const toggle = document.querySelector('[data-theme-toggle]');
const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
const label = () => { toggle.textContent = isDark() ? 'Light mode' : 'Dark mode'; };
toggle.addEventListener('click', () => {
  root.dataset.theme = isDark() ? 'light' : 'dark';
  try { localStorage.setItem('blue-board-theme', root.dataset.theme); } catch { /* private mode */ }
  label();
});
label();

const cells = [...document.querySelectorAll('[data-n]')];
const total = cells.reduce((sum, cell) => sum + Number(cell.dataset.n), 0);
cells.forEach((cell) => cell.addEventListener('click', () => {
  cells.forEach((other) => other.setAttribute('aria-pressed', String(other === cell)));
  const count = Number(cell.dataset.n);
  document.querySelectorAll('[data-heat-sq]').forEach((el) => { el.textContent = cell.dataset.sq; });
  document.querySelectorAll('[data-heat-say]').forEach((el) => {
    el.textContent = `${count} blunders landed here, ${Math.max(1, Math.round((count / total) * 100))}% of the total.`;
  });
}));

document.querySelector('[data-user]')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const input = event.target.elements.username;
  const valid = /^[A-Za-z0-9_-]{3,25}$/.test(input.value.trim());
  input.setAttribute('aria-invalid', String(!valid));
  document.getElementById('uh').textContent = valid ? 'Mockup only: nothing was sent.' : 'Use 3 to 25 letters, digits, _ or -.';
  if (!valid) input.focus();
});

const puzzle = document.querySelector('[data-puzzle]');
if (puzzle) {
  const say = document.querySelector('[data-say]');
  const squares = [...puzzle.querySelectorAll('[data-sq]')];
  let from = null;
  const pick = (square) => { from = square; squares.forEach((s) => s.setAttribute('aria-pressed', String(s === square))); };
  const place = (sq) => ({ f: sq.charCodeAt(0) - 97, r: 8 - Number(sq[1]) });
  const at = ({ f, r }) => [...puzzle.querySelectorAll(':scope > img')].find((img) => img.style.getPropertyValue('--f') == f && img.style.getPropertyValue('--r') == r);
  squares.forEach((square) => square.addEventListener('click', () => {
    if (/[A-Z]/.test(square.dataset.p)) { pick(square); say.textContent = `${square.dataset.sq} selected. Now choose where it goes.`; return; }
    if (!from) { say.textContent = 'Pick a white piece first.'; return; }
    if (from.dataset.sq === 'h5' && square.dataset.sq === 'f7') {
      const target = place('f7');
      const queen = at(place('h5'));
      at(target).remove();
      queen.style.setProperty('--f', target.f);
      queen.style.setProperty('--r', target.r);
      squares.forEach((s) => { s.disabled = true; });
      document.querySelector('[data-hint]').disabled = true;
      say.innerHTML = '<svg class="pin pin--best" viewBox="0 0 32 32" aria-hidden="true"><use href="#pin-best"/></svg>Correct. Qxf7# is the best move.';
    } else { say.textContent = 'Not quite. Try again, or ask for a hint.'; }
    pick(null);
  }));
  document.querySelector('[data-hint]').addEventListener('click', () => { say.textContent = 'Hint: move your queen on h5.'; });
}
