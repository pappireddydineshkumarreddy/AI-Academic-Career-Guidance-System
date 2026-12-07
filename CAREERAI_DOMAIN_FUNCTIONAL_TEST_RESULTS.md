# CareerAI — Domain Functional Test Results

**Date:** 2026-12-01  
**Test Script:** `verify_all_12_domains.py` (Playwright Chromium against live `http://127.0.0.1:5173` + `http://127.0.0.1:8001`)

---

## 1. Defects Discovered & Fixed During Testing

1. **`GET /api/catalog/careers/{slug}` `AttributeError: College.is_featured`** → Fixed to `College.is_featured_premier`.
2. **`GET /api/catalog/careers/{slug}` `AttributeError: College.courses_offered`** → Fixed to `College.courses_json`.
3. **`GET /api/catalog/careers/{slug}` `KeyError: 'streams'`** → Fixed to `ex.get("eligible_streams", [])`.
4. **TypeScript `College` property names in `CareerDomainsPage.tsx`** → Fixed `college_type` → `institution_type` and `website` → `website_url`, plus imported `Briefcase` in `Layout.tsx`.

## 2. Final Playwright Results (All 12 Domains)

- `/careers` Directory: `12` domain cards, `12/12` images loaded, `no_horiz_overflow: true`.
- `/careers/<slug>` (all 12 slugs): **12/12 PASS**, `all_imgs_loaded: true`, `desktop_no_overflow: true` (`1440x900`), `mobile_no_overflow: true` (`360x800`), `0` `pageerror`, `0` HTTP `5xx`.
- Screenshots: `domain_qa_shots/careers_directory.png`, `domain_qa_shots/domain_ai-ml-engineer.png`, `domain_qa_shots/domain_healthcare-professional.png`, `domain_qa_shots/domain_finance-professional.png`, `domain_qa_shots/mobile_domain_ai_ml.png`.
