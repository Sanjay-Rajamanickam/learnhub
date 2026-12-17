// Shared object so Member 2's code can plug in
window.LHT = window.LHT || { begin(){}, span(n, f){ return f(); }, enrol(){} };
window.LearnHub = { courses: [], version: 'v1.0.0' };
 
const VIEWS = ['home', 'courses', 'enrol', 'learning', 'about'];
 
function showView() {
  const name = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  VIEWS.forEach(v => document.getElementById(v).classList.toggle('active', v === name));
}
window.addEventListener('hashchange', showView);
 
function formatDate(iso) {
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
}
 
function renderCourses() {
  const text = document.getElementById('search').value.trim().toLowerCase();
  const cat = document.getElementById('category').value;
  const list = document.getElementById('course-list');
 
  const matches = window.LHT.span('course_search', () =>
    window.LearnHub.courses.filter(c =>
      c.title.toLowerCase().includes(text) && (cat === '' || c.category === cat)
    )
  );
 
  list.innerHTML = '';
  matches.forEach(c => {
    const maxSeats = Math.max(...c.sessions.map(s => s.capacity));
    const div = document.createElement('div');
    div.className = 'course';
    div.innerHTML = `
      <div>
        <h3>${c.title}</h3>
        <p class="meta">${c.category} | ${c.level} | ${c.duration} | up to ${maxSeats} seats</p>
        <p>${c.description}</p>
        <p class="sessions">Sessions: ${c.sessions.map(s => formatDate(s.date)).join(' · ')}</p>
      </div>`;
    const btn = document.createElement('button');
    btn.textContent = 'Select';
    btn.setAttribute('aria-label', 'Select ' + c.title);
    btn.addEventListener('click', () => {
      // Member 2 listens for this event
      document.dispatchEvent(new CustomEvent('course-selected', { detail: { courseId: c.id } }));
      location.hash = '#enrol';
    });
    div.appendChild(btn);
    list.appendChild(div);
  });
 
  document.getElementById('no-results').hidden = matches.length > 0;
  document.getElementById('result-count').textContent = matches.length + ' course(s) shown';
}
 
async function init() {
  document.getElementById('version').textContent = window.LearnHub.version;
  document.getElementById('about-version').textContent = window.LearnHub.version;
  showView();
  try {
    const res = await fetch('data/courses.json');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    window.LearnHub.courses = await res.json();
  } catch (e) {
    document.getElementById('course-list').textContent = 'Could not load courses.';
    console.error(e);
    return;
  }
  const cats = [...new Set(window.LearnHub.courses.map(c => c.category))];
  const sel = document.getElementById('category');
  cats.forEach(c => sel.add(new Option(c, c)));
  document.getElementById('search').addEventListener('input', renderCourses);
  sel.addEventListener('change', renderCourses);
  renderCourses();
  document.dispatchEvent(new Event('catalog-ready'));
}
init();
