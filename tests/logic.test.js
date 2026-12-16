const assert = require('assert');
const L = require('../js/logic.js');
 
const courses = [
  { id: 'C1', title: 'AWS Foundations', sessions: [
    { id: 'C1-S1', date: '2027-01-18T10:00', capacity: 12 },
    { id: 'C1-OLD', date: '2020-01-01T10:00', capacity: 5 } ] },
  { id: 'C2', title: 'Tiny Course', sessions: [
    { id: 'C2-S1', date: '2027-03-01T10:00', capacity: 1 } ] }
];
const now = new Date('2026-12-16T12:00:00');
const input = { courseId: 'C1', sessionId: 'C1-S1', name: 'Demo Learner', empId: 'EMP-104' };
const s1 = courses[0].sessions[0];
 
function test(name, fn) {
  try { fn(); console.log('PASS', name); }
  catch (e) { console.error('FAIL', name, '-', e.message); process.exitCode = 1; }
}
 
test('valid enrolment: 12 seats becomes 11, cancel returns 12', () => {
  const r = L.createEnrolment(input, courses, [], now);
  assert.ok(r.ok);
  assert.strictEqual(L.seatsLeft(s1, r.enrolments), 11);
  const c = L.cancelEnrolment(r.enrolments, r.enrolment.ref);
  assert.strictEqual(L.seatsLeft(s1, c), 12);
});
 
test('rejects missing details', () => {
  const r = L.createEnrolment({ courseId: '', sessionId: '', name: '', empId: '' }, courses, [], now);
  assert.ok(!r.ok);
  assert.ok(r.errors.length >= 4);
});
 
test('rejects past session', () => {
  const r = L.createEnrolment({ ...input, sessionId: 'C1-OLD' }, courses, [], now);
  assert.ok(!r.ok);
  assert.match(r.errors.join(' '), /past/i);
});
 
test('rejects full session', () => {
  const a = { courseId: 'C2', sessionId: 'C2-S1', name: 'A', empId: 'EMP-1' };
  const first = L.createEnrolment(a, courses, [], now);
  assert.ok(first.ok);
  const second = L.createEnrolment({ ...a, name: 'B', empId: 'EMP-2' }, courses, first.enrolments, now);
  assert.ok(!second.ok);
  assert.match(second.errors.join(' '), /full/i);
});
 
test('rejects duplicate active enrolment', () => {
  const first = L.createEnrolment(input, courses, [], now);
  const again = L.createEnrolment(input, courses, first.enrolments, now);
  assert.ok(!again.ok);
  assert.match(again.errors.join(' '), /already enrolled/i);
});
 
test('allows re-enrolment after cancellation', () => {
  const first = L.createEnrolment(input, courses, [], now);
  const cancelled = L.cancelEnrolment(first.enrolments, first.enrolment.ref);
  assert.ok(L.createEnrolment(input, courses, cancelled, now).ok);
});
 
test('references are unique', () => {
  const a = L.createEnrolment(input, courses, [], now);
  const b = L.createEnrolment({ ...input, empId: 'EMP-105' }, courses, a.enrolments, now);
  assert.notStrictEqual(a.enrolment.ref, b.enrolment.ref);
});
 
test('invalid stored data is handled gracefully', () => {
  assert.deepStrictEqual(L.loadEnrolments({ getItem: () => '{bad json' }), []);
  assert.deepStrictEqual(L.loadEnrolments({ getItem: () => '{"a":1}' }), []);
  assert.deepStrictEqual(L.loadEnrolments({ getItem: () => null }), []);
});