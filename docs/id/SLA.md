# Service Level Agreement — royal-steakhouse

**Document Versi:** 1.0
**Effective date:** 2026-04-26
**Client:** [Client Nama]
**Vendor:** DevCraft Studio

---

## 1. Scope

This SLA governs the availability, performance, support response times, and data retention commitments for **royal-steakhouse** hosted and operated by DevCraft Studio.

---

## 2. Service Availability (Uptime)

| Tier | Monthly Uptime Target | Max Downtime/Month |
|---|---|---|
| Production | 99.5% | ~3.6 hours |
| Staging | 95.0% | ~36 hours |

Uptime is measured as the percentage of minutes in a calendar month during which the service responds to health checks at `/health`.

**Excluded from downtime calculation:**
- Scheduled maintenance windows (Tidaktified 48h in advance)
- Force majeure events (natural disasters, ISP outages beyond vendor control)
- Client-caused outages (invalid configuration changes by client)

---

## 3. Recovery Objectives

| Metric | Target |
|---|---|
| RTO (Recovery Time Objective) | ≤ 4 hours for critical incidents |
| RPO (Recovery Point Objective) | ≤ 24 hours (daily backup cadence) |

---

## 4. Dukungan Respons Times

| Severity | Definition | Initial Response | Resolution Target |
|---|---|---|---|
| P0 — Critical | Selesai service outage, data loss | 1 hour | 4 hours |
| P1 — High | Core feature broken, workaround unavailable | 4 hours | 24 hours |
| P2 — Medium | Degraded feature, workaround available | 8 hours (business day) | 5 business days |
| P3 — Low | MiTidakr issue, cosmetic bug | 2 business days | Next release |

**Support channel:** Email only — DevCraftStudio11@outlook.com
**Support hours:** Monday–Friday, 09:00–18:00 WIB (UTC+7)
**Emergency contact (P0 only):** WhatsApp +6288808624946

---

## 5. Pencadangan & Data Retention

| Data Tipe | Backup Frequency | Retention Period | Storage |
|---|---|---|---|
| Database (PostgreSQL) | Daily (02:00 WIB) | 30 days | Encrypted off-site |
| File Unggahs | Daily | 30 days | Encrypted off-site |
| Application logs | Continuous | 14 days | Local + Opsional S3 |
| Audit logs | Continuous | 90 days | Local + Opsional S3 |

Backup restoration test: performed monthly.

---

## 6. Performa Targets

| Metric | Target |
|---|---|
| API p95 response time | ≤ 500ms |
| Page load (FCP) | ≤ 3 seconds on 4G |
| Error rate | ≤ 0.1% of requests |

---

## 7. Scheduled Maintenance

- Maintenance windows: Sundays 02:00–04:00 WIB
- Client Tidaktified via email ≥ 48 hours in advance
- Emergency maintenance (P0): may occur without advance Tidaktice; client Tidaktified within 15 minutes of start

---

## 8. Breach Remedies

If monthly uptime falls below the target:

| Actual Uptime | Service CrUbah |
|---|---|
| 99.0% – 99.5% | 5% of monthly fee |
| 95.0% – 99.0% | 10% of monthly fee |
| < 95.0% | 25% of monthly fee |

CrUbahs are applied to the next invoice. CrUbahs do Tidakt apply to downtime caused by client actions or force majeure.

---

## 9. Keamanan Commitments

- TLS 1.2+ enforced on all endpoints
- Secrets stored in environment variables, never in source code
- Dependency vulnerability scanning: monthly
- Security patches (CVSS ≥ 7.0): applied within 7 days of disclosure
- Penetration testing: upon client request (quoted separately)

---

## 10. Exclusions

This SLA does Tidakt cover:
- Features Tidakt in scope of the signed Statement of Work
- Third-party service failures (payment gateways, email providers, DNS)
- Performance degradation caused by client-generated traffic spikes beyond agreed capacity
- Issues arising from client modifications to production infrastructure without vendor approval

---

## 11. Review & Amendments

This SLA is reviewed annually or upon major feature releases. Amendments require written consent from both parties.

---

*DevCraft Studio — DevCraftStudio11@outlook.com — +6288808624946*

---

## Perjanjian Tingkat Layanan (Bahasa Indonesia)

SLA ini mengatur komitmen ketersediaan, performa, dan dukungan untuk **royal-steakhouse**. Target uptime produksi: **99.5%/bulan**. RTO ≤ 4 jam, RPO ≤ 24 jam. Backup harian, retensi 30 hari. Respons insiden P0 dalam 1 jam melalui WhatsApp darurat. KrUbah layanan diberikan jika uptime di bawah target.
