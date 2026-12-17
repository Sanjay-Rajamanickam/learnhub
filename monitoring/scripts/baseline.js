import http from 'k6/http';
import { check, sleep } from 'k6';
export const options = {
  stages: [
    { duration: '30s', target: 5 },
    { duration: '1m', target: 10 },
    { duration: '30s', target: 0 },
  ],
  thresholds: { http_req_failed: ['rate<0.01'], http_req_duration: ['p(95)<500'] },
};
const BASE = __ENV.BASE_URL || 'http://localhost:8081';
export default function () {
  ['/', '/css/styles.css', '/js/catalog.js', '/data/courses.json'].forEach(function (p) {
    check(http.get(BASE + p), { 'status 200': function (r) { return r.status === 200; } });
  });
  sleep(1);
}