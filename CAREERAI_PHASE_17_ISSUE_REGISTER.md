# CareerAI — Phase 17 Pilot Issue Classification Register

**Date Prepared:** 2026-11-30  
**Pilot Findings Status:** **`0 Real Participant Issues Logged Yet (Awaiting Pilot Execution)`**

---

## 1. Severity Classification Standard

| Severity | Definition | Required Gate Action |
|---|---|---|
| **P0** | Security leak, PII exposure, data loss, auth/RBAC bypass, or critical incorrect career/medical/eligibility guidance | **Immediate fix & verification** before any production readiness sign-off |
| **P1** | Major functional bug, broken workflow, or misleading guidance/eligibility UX | Must fix before student-facing release |
| **P2** | Usability friction, unclear copy, navigation hesitation, or accessibility defect | Schedule targeted UX polish sprint |
| **P3** | Minor layout refinement, aesthetic tweak, or optional student suggestion | Backlog for incremental polish |

---

## 2. Live Pilot Findings Log (`P01–P08`) *(Empty — Populate During/After Real Pilot)*

| Issue ID | Severity (`P0–P3`) | Source Participant(s) & Task(s) | Observed Problem (Fact vs Opinion) | Module / Route | Status | Recommended Fix |
|---|---|---|---|---|---|---|
| *(None yet)* | — | — | Awaiting real student pilot execution (`P01–P08`) | — | Open Template | — |

---

## 3. Pre-Pilot Technical Carryover Watchlist *(From Verified Phase 15–16 Baseline — Monitor During Pilot)*

*These items come strictly from verified Phase 15–16 engineering audits, NOT fabricated pilot runs:*

| Watch ID | Priority | Verified Pre-Pilot Item | What Facilitators Should Watch During Pilot |
|---|---|---|---|
| **W-01** | **P1 / Ops** | Live Gemini Key (`GEMINI_API_KEY`) absent in local workspace (`backend/.env` unset) | Confirm before pilot whether sessions test Live Gemini (with key configured) or Grounded Fallback (`gemini-grounded-fallback`). Record mode clearly in Observation Sheet. |
| **W-02** | **P2 / Data** | Incomplete catalog curation (`273/513` registry colleges unverified fees/URLs; `13/13` courses unverified; `513/513` Stage C hostel/ranking-year fields `NULL`) | Observe whether students understand `"Unverified"` and `"Not available — verify on official website"` labels (`T06`, `T08`) cleanly or mistake them for missing features. |
| **W-03** | **P3 / UI** | Landing pill label `"Career Compare"` slightly ellipsizes (`"Career Comp..."`) at `1440px` (`AuthView.tsx`) | Check whether first-time students (`T01`) recognize `"Career Comp..."` at a glance or hesitate. |
| **W-04** | **P3 / UI** | Inline filter pills & helper links on `360x800` mobile measure `<32px` vertically (while primary header/nav buttons are `>=38–40px`) | Watch mobile participants (`P01`/`P04`/`P07`) for mis-taps on compact filter chips or inline `"Inspect Breakdown"` links. |
