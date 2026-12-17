(function (root, factory) {
 const api = factory();

 if (typeof module === 'object' && module.exports) {
  module.exports = api;
 } else {
  root.LearnHubLogic = api;
 }
})(typeof window !== 'undefined' ? window : globalThis, function () {

 const KEY = 'learnhub.enrolments';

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

  if (input.sessionId) {
   const found = findSession(courses, input.sessionId);

   if (!found || found.course.id !== input.courseId) {
    errors.push('The selected session does not belong to this course.');
   } else {

    if (new Date(found.session.date) <= now) {
     errors.push('This session is in the past.');

    } else if (seatsLeft(found.session, enrolments) <= 0) {
     errors.push('This session is full.');
    }

    const dup = enrolments.some(e =>
     e.status === 'Enrolled' &&
     e.sessionId === input.sessionId &&
     e.empId.toLowerCase() === empId.toLowerCase()
    );

    if (empId && dup) {
     errors.push('This employee is already enrolled in this session.');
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
  validate,
  nextRef,
  createEnrolment,
  cancelEnrolment
 };

});