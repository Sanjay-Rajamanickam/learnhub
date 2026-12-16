(function (root, factory) {
 const api = factory();

 if (typeof module === 'object' && module.exports) {
  module.exports = api;
 } else {
  root.LearnHubLogic = api;
 }
})(typeof window !== 'undefined' ? window : globalThis, function () {

 const KEY = 'learnhub.enrolments';
 const DAY_MS = 24 * 60 * 60 * 1000;

 function loadEnrolments(storage) {
  try {
   const data = JSON.parse(storage.getItem(KEY));

   if (!Array.isArray(data)) return [];

   return data.filter(e =>
    e &&
    typeof e.ref === 'string' &&
    typeof e.sessionId === 'string' &&
    typeof e.empId === 'string' &&
    (e.status === 'Enrolled' || e.status === 'Cancelled')
   );
  } catch (err) {
   return [];
  }
 }

 function saveEnrolments(storage, list) {
  try {
   storage.setItem(KEY, JSON.stringify(list));
   return true;
  } catch (err) {
   return false;
  }
 }

 function findSession(courses, sessionId) {
  for (const course of courses) {
   const session = course.sessions.find(s => s.id === sessionId);

   if (session) {
    return { course, session };
   }
  }

  return null;
 }

 function seatsLeft(session, enrolments) {
  const used = enrolments.filter(e =>
   e.status === 'Enrolled' &&
   e.sessionId === session.id
  ).length;

  return session.capacity - used;
 }

 // CR-001: Prerequisite eligibility validation
 function checkPrerequisite(course, prerequisiteCompleted) {
  if (!course) return true;

  const isIntermediate =
   String(course.level).trim().toLowerCase() === 'intermediate';

  if (isIntermediate && prerequisiteCompleted !== true) {
   return false;
  }

  return true;
 }

 // Reads number of days from text like "2 days" or "1 day"
 function parseDays(duration) {
  const match = String(duration || '').match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 1;
 }

 // Returns start and end time of a session
 function getRange(courses, sessionId, startValue) {
  const start = new Date(startValue).getTime();

  if (!Number.isFinite(start)) return null;

  let days = 1;

  if (Array.isArray(courses)) {
   const found = findSession(courses, sessionId);
   if (found) days = parseDays(found.course.duration);
  }

  return { start: start, end: start + days * DAY_MS };
 }

 // CR-001: Overlapping session check
 // Overlap = time ranges cross each other.
 // Adjacent sessions (one ends exactly when the next starts) are allowed.
 function checkOverlap(session, empId, enrolments, courses) {
  if (!session || !empId) return false;

  const selected = getRange(courses, session.id, session.date);

  if (!selected) return false;

  const emp = String(empId).trim().toLowerCase();

  return enrolments.some(e => {

   if (e.status !== 'Enrolled') return false;

   if (String(e.empId).trim().toLowerCase() !== emp) return false;

   // Same session duplicate is handled separately
   if (e.sessionId === session.id) return false;

   const existing = getRange(courses, e.sessionId, e.sessionDate);

   if (!existing) return false;

   return selected.start < existing.end &&
    existing.start < selected.end;
  });
 }

 function validate(input, courses, enrolments, now) {
  const errors = [];

  const name = (input.name || '').trim();
  const empId = (input.empId || '').trim();

  if (!input.courseId) {
   errors.push('Please select a course.');
  }

  if (!input.sessionId) {
   errors.push('Please select a session.');
  }

  if (!name) {
   errors.push('Employee name is required.');
  }

  if (!empId) {
   errors.push('Employee ID is required.');
  }

  const selectedCourse = courses.find(c =>
   c.id === input.courseId
  );

  // CR-001: Prerequisite validation
  if (
   selectedCourse &&
   !checkPrerequisite(selectedCourse, input.prerequisiteCompleted)
  ) {
   errors.push(
    'Eligibility rejected: Prerequisite course must be completed before enrolling in an Intermediate course.'
   );
  }

  if (input.sessionId) {
   const found = findSession(courses, input.sessionId);

   if (!found || found.course.id !== input.courseId) {
    errors.push('The selected session does not belong to this course.');
   } else {

    // Past session and full session validation
    if (new Date(found.session.date) <= now) {
     errors.push('This session is in the past.');

    } else if (seatsLeft(found.session, enrolments) <= 0) {
     errors.push('This session is full.');
    }

    // Duplicate enrolment validation
    const dup = enrolments.some(e =>
     e.status === 'Enrolled' &&
     e.sessionId === input.sessionId &&
     e.empId.toLowerCase() === empId.toLowerCase()
    );

    if (empId && dup) {
     errors.push('This employee is already enrolled in this session.');
    }

    // CR-001: Overlapping session validation (only one check)
    if (empId && checkOverlap(found.session, empId, enrolments, courses)) {
     errors.push(
      'Enrolment rejected: This employee is already enrolled in another training session that overlaps with this one.'
     );
    }
   }
  }

  return errors;
 }

 function nextRef(enrolments) {
  const max = enrolments.reduce((m, e) => {
   const n = parseInt(String(e.ref).replace('LH-', ''), 10);
   return n > m ? n : m;
  }, 1000);

  return 'LH-' + (max + 1);
 }

 function createEnrolment(input, courses, enrolments, now) {
  const errors = validate(input, courses, enrolments, now);

  if (errors.length > 0) {
   return {
    ok: false,
    errors,
    enrolments
   };
  }

  const { course, session } = findSession(courses, input.sessionId);

  const enrolment = {
   ref: nextRef(enrolments),
   courseId: course.id,
   courseTitle: course.title,
   sessionId: session.id,
   sessionDate: session.date,
   name: input.name.trim(),
   empId: input.empId.trim(),
   status: 'Enrolled'
  };

  return {
   ok: true,
   errors: [],
   enrolment,
   enrolments: enrolments.concat([enrolment])
  };
 }

 function cancelEnrolment(enrolments, ref) {
  return enrolments.map(e =>
   e.ref === ref
    ? Object.assign({}, e, { status: 'Cancelled' })
    : e
  );
 }

 return {
  loadEnrolments,
  saveEnrolments,
  findSession,
  seatsLeft,
  checkPrerequisite,
  checkOverlap,
  validate,
  nextRef,
  createEnrolment,
  cancelEnrolment
 };

});