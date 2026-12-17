window.LHT = window.LHT || { begin(){}, span(n, f){ return f(); }, enrol(){} };

(function () {

 const T = window.LHT;

 const L = window.LearnHubLogic;
 const $ = id => document.getElementById(id);

 const root = $('enrol-root');
 const learningRoot = $('learning-root');

 function getStorage() {
  try {
   return window.localStorage;
  } catch (e) {
   return {
    getItem: () => null,
    setItem: () => {}
   };
  }
 }

 const storage = getStorage();
 let enrolments = L.loadEnrolments(storage);

 const esc = s => String(s).replace(/[&<>"']/g, ch =>
  ({
   '&': '&amp;',
   '<': '&lt;',
   '>': '&gt;',
   '"': '&quot;',
   "'": '&#39;'
  }[ch])
 );

 const fmt = iso => new Date(iso).toLocaleString('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
 });

 const courses = () => window.LearnHub.courses;

 const persist = () =>
  L.saveEnrolments(storage, enrolments);

 // TASK 6: Update prerequisite dropdown visibility
 function updatePrerequisite() {

  const selectedCourse = courses().find(c =>
   c.id === $('f-course').value
  );

  const section = $('prerequisite-section');
  const dropdown = $('f-prerequisite');

  const isIntermediate =
   selectedCourse &&
   String(selectedCourse.level).trim().toLowerCase() === 'intermediate';

  section.hidden = !isIntermediate;
  dropdown.disabled = !isIntermediate;

  // Default to No for every newly selected course
  dropdown.value = 'no';
 }

 function fillSessions() {

  const course = courses().find(c =>
   c.id === $('f-course').value
  );

  const future = course
   ? course.sessions.filter(s =>
      new Date(s.date) > new Date()
     )
   : [];

  $('f-session').innerHTML =
   '<option value="">' +
   (course ? 'Select a session' : 'Select a course first') +
   '</option>' +
   future.map(s =>
    `<option value="${esc(s.id)}">${esc(fmt(s.date))}</option>`
   ).join('');

  updateSeats();
  updatePrerequisite();
 }

 function updateSeats() {

  const found = L.findSession(
   courses(),
   $('f-session').value
  );

  $('f-seats').textContent = found
   ? 'Available seats: ' +
     L.seatsLeft(found.session, enrolments)
   : '';
 }

 function renderForm(courseId) {

  const options = courses().map(c =>
   `<option value="${esc(c.id)}"${
    c.id === courseId ? ' selected' : ''
   }>${esc(c.title)}</option>`
  ).join('');

  root.innerHTML = `
   <form id="enrol-form" class="card" novalidate>

    <div id="enrol-errors" role="alert"></div>

    <div class="form-row">
     <label for="f-course">Course</label>

     <select id="f-course">
      <option value="">Select a course</option>
      ${options}
     </select>
    </div>

    <div class="form-row">
     <label for="f-session">Session</label>
     <select id="f-session"></select>
    </div>

    <div class="form-row">
     <label for="f-name">Employee name</label>

     <input
      id="f-name"
      type="text"
      autocomplete="off"
      placeholder="Demo Learner"
     >
    </div>

    <div class="form-row">
     <label for="f-id">Employee ID</label>

     <input
      id="f-id"
      type="text"
      autocomplete="off"
      placeholder="EMP-104"
     >
    </div>

    <!-- TASK 6: Prerequisite Eligibility -->
    <div
     class="form-row"
     id="prerequisite-section"
     hidden
    >

     <label for="f-prerequisite">
      Prerequisite Completed?
     </label>

     <select id="f-prerequisite">
      <option value="no">No</option>
      <option value="yes">Yes</option>
     </select>

    </div>

    <p>
     <strong id="f-seats" aria-live="polite"></strong>
    </p>

    <button type="submit">
     Confirm enrolment
    </button>

   </form>`;

  fillSessions();

  $('f-course').addEventListener(
   'change',
   fillSessions
  );

  $('f-session').addEventListener(
   'change',
   updateSeats
  );

  $('enrol-form').addEventListener(
   'submit',
   onSubmit
  );
 }

 function onSubmit(e) {

  try {
   T.begin();
   e.preventDefault();

   const selectedCourse = courses().find(c =>
    c.id === $('f-course').value
   );

   const prerequisiteValue =
    $('f-prerequisite').value;

  const prerequisiteCompleted =
   prerequisiteValue === 'yes';

   // TASK 6: Extra UI-level eligibility protection
   if (
    selectedCourse &&
    String(selectedCourse.level).trim().toLowerCase() === 'intermediate' &&
    !prerequisiteCompleted
   ) {

    $('enrol-errors').innerHTML = `
     <div class="alert error">
      <strong>Enrolment Rejected!</strong>
      <p>
       Eligibility rejected: Prerequisite course
       must be completed before enrolling in an
       Intermediate course.
      </p>
     </div>
    `;

    return;
   }

   const sessionId = $('f-session').value;
   const courseId = $('f-course').value;
   const found = T.span('session_validation', () => {
    const match = L.findSession(courses(), sessionId);
    return match && match.course.id === courseId &&
     new Date(match.session.date) > new Date()
      ? match
      : null;
   });
   T.span('seat_check', () =>
    found ? L.seatsLeft(found.session, enrolments) : null
   );

   // Business logic validation and confirmation
   const result = T.span('confirmation', () => {
    const result = L.createEnrolment({

     courseId: courseId,
     sessionId: sessionId,
     name: $('f-name').value,
     empId: $('f-id').value,

     // TASK 6: Send prerequisite flag to logic.js
     prerequisiteCompleted: prerequisiteCompleted

    }, courses(), enrolments, new Date());

    if (!result.ok) {

     $('enrol-errors').innerHTML =
      '<div class="alert error"><ul>' +
      result.errors.map(m =>
       `<li>${esc(m)}</li>`
      ).join('') +
      '</ul></div>';

     return result;
    }

    enrolments = result.enrolments;

    persist();

    renderConfirmation(result.enrolment);

    renderLearning();
    return result;
   });

   if (!result.ok) return;

   T.enrol('success');
  } catch (error) {
   try {
    T.enrol('failure');
   } catch (telemetryError) {}
   throw error;
  }
 }

 function renderConfirmation(en) {

  root.innerHTML = `
   <div class="card">

    <h2>Enrolment confirmed</h2>

    <div class="alert success" role="status">

     <strong>
      Success! Your seat is reserved.
     </strong>

     <br>

     Reference: ${esc(en.ref)}

    </div>

    <h3>${esc(en.courseTitle)}</h3>

    <p>
     ${esc(fmt(en.sessionDate))}
     <br>
     Learner: ${esc(en.name)}
     (${esc(en.empId)})
     | Status: ${esc(en.status)}
    </p>

    <a class="btn" href="#learning">
     My Learning
    </a>

   </div>`;
 }

 function renderLearning() {

  if (!enrolments.length) {

   learningRoot.innerHTML =
    '<p>You have no enrolments yet. Visit ' +
    '<a href="#courses">Courses</a> to reserve a seat.</p>' +
    '<p class="sessions">Enrolments are stored in this browser.</p>';

   return;
  }

  const rows = enrolments.slice().reverse().map(e => `
   <tr>

    <td>${esc(e.ref)}</td>

    <td>${esc(e.courseTitle)}</td>

    <td>${esc(fmt(e.sessionDate))}</td>

    <td>
     ${esc(e.name)}
     <br>
     <small>${esc(e.empId)}</small>
    </td>

    <td>
     <span class="status ${e.status.toLowerCase()}">
      ${esc(e.status)}
     </span>
    </td>

    <td>
     ${
      e.status === 'Enrolled'
       ? `<button
           type="button"
           class="danger"
           data-cancel="${esc(e.ref)}"
          >Cancel</button>`
       : ''
     }
    </td>

   </tr>
  `).join('');

  learningRoot.innerHTML = `
   <div style="overflow-x:auto">

    <table>

     <thead>
      <tr>
       <th>Reference</th>
       <th>Course</th>
       <th>Session</th>
       <th>Learner</th>
       <th>Status</th>
       <th></th>
      </tr>
     </thead>

     <tbody>${rows}</tbody>

    </table>

   </div>

   <p class="sessions">
    Enrolments are stored in this browser.
   </p>`;
 }

 learningRoot.addEventListener('click', e => {

  const ref = e.target.dataset &&
   e.target.dataset.cancel;

  if (!ref) return;

  if (!window.confirm(
   'Cancel enrolment ' + ref + '?'
  )) return;

  enrolments = L.cancelEnrolment(
   enrolments,
   ref
  );

  persist();

  renderLearning();

  if ($('enrol-form')) {
   updateSeats();
  }
 });

 document.addEventListener(
  'course-selected',
  e => renderForm(e.detail.courseId)
 );

 window.addEventListener('hashchange', () => {

  if (
   location.hash !== '#enrol' &&
   courses().length
  ) {
   renderForm('');
  }

 });

 renderLearning();

 const init = () => renderForm('');

 if (courses().length) {
  init();
 } else {
  document.addEventListener(
   'catalog-ready',
   init
  );
 }

})();