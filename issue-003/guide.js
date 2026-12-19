const chapters = [...document.querySelectorAll('.chapters a')];
const stops = [...document.querySelectorAll('.guide input')];
const key = 'm49n.leonida.';
let saved = true;

function read(name) {
  try {
    return localStorage.getItem(key + name);
  } catch {
    saved = false;
  }
}

function save(name, value) {
  try {
    localStorage.setItem(key + name, value);
  } catch {
    saved = false;
  }
}

function progress() {
  const count = stops.filter(stop => stop.checked).length;
  const note = saved ? 'Saved in this browser.' : 'Storage unavailable. Session only.';
  document.querySelector('#status').textContent = count + ' of ' + stops.length + ' stops visited. ' + note;
}

function showChapter() {
  const requested = location.hash || read('chapter');
  const active = chapters.find(link => link.hash === requested) || chapters[3];
  for (const link of chapters) {
    link.setAttribute('aria-current', link === active ? 'step' : 'false');
    document.querySelector(link.hash).hidden = link !== active;
  }
  save('chapter', active.hash);
  progress();
}

for (const stop of stops) {
  stop.checked = read(stop.id) === 'true';
  stop.addEventListener('change', () => {
    save(stop.id, String(stop.checked));
    progress();
  });
}

for (const link of chapters) {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.replaceState(null, '', link.hash);
    showChapter();
  });
}
window.addEventListener('hashchange', showChapter);
showChapter();
