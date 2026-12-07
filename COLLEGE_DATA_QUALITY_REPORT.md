# CareerAI — College Directory Data Quality & Official URL Audit Report

**Audit Date:** 2026-11-29  
**Dataset Scope:** All **513** institutions (`id` `1..513`) across all **28 Indian states**  
**Non-Destructive Guarantee:** Zero college records deleted; all existing primary keys (`1..513`), slugs, student bookmarks (`saved_items`), predictions, and recommendations preserved.

---

## 1. Executive Summary

A full database, backend schema, official URL, and UI audit was completed across CareerAI's 513-college dataset (`backend/app/data/colleges_513.py` and `backend/data/careerai.db`). Every institution record was audited for canonical naming, institutional category, state/city alignment, data source attribution, official website URLs, official admissions URLs, and safe UI presentation.

Key outcomes:
- **513 / 513** unique institution names and unique slugs (`0` duplicate names, `0` combined slash names).
- **238** institutions verified live via HTTP/HTTPS against official domains (`238` `website_url`, `137` `admissions_url`).
- **275** institutions without a live-verified official domain (`19` named institutions whose servers timed out or failed DNS during live probe + `256` AICTE/UGC state registry campus entries) explicitly keep `website_url = ""` and display `"Official website not verified."` instead of guessed URLs.
- Alembic migration `0003_college_urls_and_audit_fields.py` applied cleanly, SQLite synced non-destructively, **13/13 backend pytest tests passed**, **TypeScript + Vite production build passed**, and **Playwright headless Chromium UI verification** confirmed external links (`target="_blank" rel="noopener noreferrer"`), fallbacks, search, filters, modal details, and college comparison with **0 console/page errors**.

---

## 2. Audit Methodology

1. **Database & Code Inspection:** Inspected `backend/data/careerai.db`, `backend/app/models.py`, `backend/app/seed.py`, `backend/app/data/colleges_513.py`, `backend/app/routers/catalog.py`, `backend/app/routers/admin.py`, and `client/src/components/CollegesPage.tsx`.
2. **Authoritative Discovery (`search_web`):** Queried official institution websites and admissions portals for all **257** named institutions across Autonomous (`1`), Deemed (`47`), Government (`102`), and Private (`107`) cohorts in `backend/app/data/college_urls.py`.
3. **Live HTTP/HTTPS Verification:** Probed all 257 candidate official websites and extracted admissions pages directly using asynchronous HTTP requests (`httpx` with redirect following, TLS verification, and `SECLEVEL=1` retry for legacy institutional TLS endpoints).
4. **Honesty Policy Enforcement:** Any website or admissions URL returning `404`, DNS `getaddrinfo failed`, or `ConnectTimeout` was cleared to `""` (`verified_at = ""`). Zero URLs were fabricated or guessed.

---

## 3. Institution Breakdown by Category

Measured directly from live SQLite (`backend/data/careerai.db` -> `colleges`):

| Institution Type | Total Records | Verified Official Websites | Verified Admissions URLs | `verification_status == "verified"` | Website Pending (`""`) |
| --- | ---: | ---: | ---: | ---: | ---: |
| **Autonomous** | 1 | 1 | 0 | 1 | 0 |
| **Deemed** | 47 | 45 | 30 | 45 | 2 |
| **Government** | 145 | 95 | 60 | 96* | 50 |
| **Private** | 320 | 97 | 47 | 98* | 223 |
| **Total** | **513** | **238** | **137** | **240** | **275** |

*\*`nit-surat` (SVNIT Surat, ID `82`) and `pict-pune` (PICT Pune, ID `202`) retain `verification_status = "verified"` for their verified NIRF/academic fee and placement records while keeping `website_url = ""` (`"Official website not verified."`) because their live endpoints timed out during verification.*

### Data Source Breakdown (`source_reference`)

| Source Reference | Record Count |
| --- | ---: |
| AICTE / UGC State Private Institution Registry | 295 |
| AICTE / UGC / State Higher Education Registry | 99 |
| UGC Section 3 Deemed-to-be-University Registry | 47 |
| NIRF / MoE Public Institution Registry | 46 |
| NIRF / AICTE Verified Private Institution | 25 |
| NIRF & Anna University Autonomous Registry | 1 |

---

## 4. Data Quality Issues Found & Fixed

### A. Combined / Ambiguous Institution Names Cleaned (5 Records)
Replaced multi-institution slash strings with the single verified official institution name corresponding to its location and official domain:
- `amity-jaipur`: `"IIHMR University / Banasthali Vidyapith"` → **`"Banasthali Vidyapith"`** (`https://www.banasthali.org/`)
- `charusat-anand`: `"Gujarat Vidyapith / Vidyashilp Deemed Registry"` → **`"Gujarat Vidyapith"`** (`https://www.gujaratvidyapith.org/`)
- `symbiosis-nagpur`: `"Symbiosis Skills & Professional / Deemed Pune-II (GIPE)"` → **`"Gokhale Institute of Politics and Economics (GIPE)"`** (`https://gipe.ac.in/`)
- `priv-mbu-tirupati`: `"Sree Vidyanikethan / Mohan Babu University"` (and derived campus entries) → **`"Mohan Babu University (MBU Tirupati)"`**
- `gov-gce-karad`: `"Institute of Science / Govt College of Engineering Karad"` → **`"Government College of Engineering, Karad"`** (`https://www.gcekarad.ac.in/`)

### B. Duplicate Government Campus Names Resolved (43 Records → 0 Duplicates)
- **Root Cause:** In `backend/app/data/colleges_513.py`, `cycle = idx // len(GOVERNMENT_REGIONAL_BASES)` stayed `1` for all `43` template indices (`56..98`), while `(idx * 7) % 28` stepped by `gcd(7, 28) = 7`, repeating the exact same `(full_name, short_name)` across Vijayawada (`11x`), Gurugram (`11x`), Imphal (`11x`), and Gangtok (`10x`).
- **Fix:** Preserved every existing `slug` (`gov-<city>-<idx>`) and primary key `id` (`1..513`), while appending distinct `(Unit #<n>)` labels and rotating across all 3 `branch_titles` by `idx`. Live SQLite post-sync check confirmed `DUP_NAMES: {}` and `DUP_SLUGS: {}`.

---

## 5. Unverified & Unreachable Institutions (Kept Empty `""`)

Out of 257 named institutions probed live, **19** failed reachability checks (`ConnectTimeout` or DNS failure) and were intentionally left with `website_url = ""` (`verified_at = ""`), displaying `"Official website not verified."` in the UI:
1. `datta-meghe-wardha` (`https://www.dmims.edu.in/` — ConnectTimeout)
2. `shobhit-meerut` (`https://www.shobhituniversity.ac.in/` — ConnectTimeout)
3. `nit-surat` (`https://www.svnit.ac.in/` — ConnectTimeout)
4. `priv-rcoem-nagpur` (`https://rbunagpur.in/` — ConnectTimeout)
5. `gov-jntuk` (`https://jntuk.edu.in/` — ConnectTimeout)
6. `gov-bmcri` (`https://bmcribengaluru.karnataka.gov.in/` — ConnectTimeout)
7. `gov-vjti-mumbai` (`https://www.vjti.ac.in/` — ConnectTimeout)
8. `gov-gcoe-amravati` (`https://www.gcoea.ac.in/` — DNS `getaddrinfo failed`)
9. `gov-aec-guwahati` (`https://aec.ac.in/` — ConnectTimeout)
10. `gov-gbpiet-pauri` (`https://gbpiet.ac.in/` — ConnectTimeout)
11. `pict-pune` (`https://pict.edu/` — ConnectTimeout)
12. `priv-rec` (`https://www.rajalakshmi.org/` — ConnectTimeout)
13. `priv-kct` (`https://www.kct.ac.in/` — ConnectTimeout)
14. `priv-skcet` (`https://skcet.ac.in/` — ConnectTimeout)
15. `priv-vec-chennai` (`https://www.velammal.edu.in/` — ConnectTimeout)
16. `priv-vvit` (`https://www.vvitu.ac.in/` — ConnectTimeout)
17. `priv-jecrc-jaipur` (`https://www.jecrcuniversity.edu.in/` — ConnectTimeout)
18. `priv-aitr-indore` (`https://www.acropolis.in/` — ConnectTimeout)
19. `priv-kalinga-raipur` (`https://www.kalingauniversity.ac.in/` — ConnectTimeout)

Plus **256** state higher-education registry campus entries (`43` Government + `213` Private) which remain `website_url = ""` (`"Official website not verified."`).

---

## 6. Architecture, Schema & UI Changes Made

- **Database Model & Migration:**
  - `backend/app/models.py`: Added `website_url`, `admissions_url`, `contact_info`, and `verified_at` to `College`.
  - `backend/alembic/versions/0003_college_urls_and_audit_fields.py`: Migrates `colleges` table forward from `0002_constraints_and_indexes` cleanly.
- **Seed & API Layer:**
  - `backend/app/data/college_urls.py`: Stores the verified `slug -> (website_url, admissions_url)` mapping.
  - `backend/app/data/colleges_513.py`: Attaches URLs and `verified_at` (`"2026-11-29"` when live-verified) without altering slugs or IDs.
  - `backend/app/seed.py`: Non-destructively syncs updated names, URLs, and verification metadata onto existing SQLite rows by `slug`.
  - `backend/app/routers/catalog.py`, `backend/app/routers/admin.py`, `backend/app/schemas.py`: Serialize and accept `website_url`, `admissions_url`, `contact_info`, and `verified_at`.
- **Frontend (`client/src/types/index.ts`, `client/src/components/CollegesPage.tsx`):**
  - Directory cards display clickable `Official Site` links (`target="_blank" rel="noopener noreferrer"`) when verified or `"Official website not verified."` when missing.
  - College Detail Modal displays clickable **Official Website** and **Admissions Page** external links, **College Type**, **Location**, **Verified Information**, **Eligibility**, **Entrance Exams**, **Contact** (`"Not available"` fallback), **Data Source**, **Last Verification Date**, **Annual Fee / CTCs**, and **Courses**.
  - Compare table adds **Official Website**, **Admissions Page**, and **Last Verified** rows with safe external links.

---

## 7. Verification Summary

- **Alembic Migration:** `alembic upgrade head` -> `0003_college_urls_audit` (`exit code 0`).
- **Live DB Audit:** `TOTAL: 513`, `ID_MIN_MAX: 1..513`, `DUP_NAMES: {}`, `DUP_SLUGS: {}`, `SLASH_NAMES: []`, `WEB_VERIFIED: 238`, `ADM_VERIFIED: 137`.
- **Backend Automated Tests (`pytest tests -v`):** **13 passed in 3.23s** (including expanded 513-college serialization, unique names/slugs, verified URL format, and unverified fallback checks in `backend/tests/test_colleges_and_workflows.py`).
- **Frontend Production Build (`tsc -b && vite build`):** Passed cleanly in `5.89s`.
- **Playwright Live UI Verification:** Verified College Directory (`http://localhost:5173/colleges`), external links (`target="_blank"`, `rel="noopener noreferrer"`), verified modal (`Kalasalingam Academy of Research and Education (KARE)`), unverified modal (`SVNIT` showing `"Official website not verified."` and `"Not available"`), Government filter, Compare tab, and **0 console/page errors**.
