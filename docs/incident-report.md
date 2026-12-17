
# Incident Report: Enrolment failure in v2.0.0
 
| Field | Detail |
|---|---|
| Incident ID | INC-001 |
| Severity | (for example Sev-2: valid intermediate-course enrolments fail) |
| Start time | (deploy time of v2.0.0) |
| Recovery time | (deploy time of v2.0.1 + verified) |
| Affected release | v2.0.0 (commit SHA: ) |
| Recovery release | v2.0.1 (commit SHA: ) |
 
## User impact
(Who could not enrol, which course type, how many failed attempts, what the user saw.)
 
## Evidence
(Dashboard screenshots, JS exception, failed trace, alert emails, failed smoke test. Say which file or screenshot.)
 
## Root cause
(The exact defect, file, function and line, and why syntax checks and the HTTP 200 probe passed.)
 
## Load-test findings (separate from the incident)
(Workload, duration, peak users, CPU, P95, errors. State if no spike occurred and why a browser-side exception does not raise CPU or HTTP 5xx.)
 
## Remediation
(Hotfix branch hotfix/enrolment-failure, what was changed, PR number and reviewer, pipeline run.)
 
## Regression tests
(Tests added, what they cover, result.)
 
## Preventive actions
(For example: end-to-end smoke test of an intermediate-course enrolment before marking a deploy healthy.)
 
## Owners
(M2 code, M4 pipeline, M5 monitoring and report, M3 infrastructure.)
 
## Closure approval
(Name, date.)
 
## Comparison record
| Indicator | v1.0.0 | v2.0.0 | v2.0.1 |
|---|---|---|---|
| HTTP probe | | | |
| Enrolment success (count and %) | | | |
| CPU and HTTP P95 (with workload) | | | |
| Unexpected JS errors (count, operation) | | | |
| Pipeline verification | pass | fail | pass |
| Alerts | normal | firing | resolved |
 
## Monitoring inventory
| Component | Version |
|---|---|
| Prometheus | v2.53.0 |
| Grafana | 11.1.0 |
| Loki | 3.1.0 |
| Tempo | 2.5.0 |
| Alloy | v1.3.0 |
| Blackbox Exporter | v0.25.0 |
| Node Exporter | v1.8.2 |
| Alertmanager | v0.27.0 |
| Mailpit | latest |
| k6 | v2.3.0 |
 