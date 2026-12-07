"""Phase 13 Module 2 deterministic seed data for Projects & Official Internship Portals.

Important integrity rule:
- Internship listings strictly reference verified official national internship / fellowship portals
  (AICTE, PMIS MCA, NATS 2.0, IASc-INSA-NASI, NPTEL, Skill India Digital Hub).
- No corporate internship openings, salaries, or private application links are fabricated.
"""

PROJECTS_SEED = [
    {
        "slug": "iris-career-classifier-starter",
        "title": "Tabular ML Classifier & Feature Importance Explorer",
        "domain": "AI & Data",
        "career_slug": "ai-ml-engineer",
        "level": "Beginner",
        "objective": "Train a clean Scikit-learn Random Forest pipeline with stratified train-test split, confusion matrix, and feature importance plot.",
        "required_skills": ["Python", "Scikit-learn", "Statistics"],
        "tech_stack": ["Python 3.12", "Scikit-learn", "Pandas", "Matplotlib"],
        "implementation_steps": [
            "Load an open tabular dataset and inspect class balance & missing values.",
            "Split dataset using stratified 80/20 split BEFORE fitting scalers or encoders.",
            "Train RandomForestClassifier with 100-200 estimators and evaluate macro F1.",
            "Visualize top feature importances and export model via joblib."
        ],
        "resources": [
            {"label": "Scikit-learn Supervised Learning Guide", "url": "https://scikit-learn.org/stable/supervised_learning.html"},
            {"label": "Python Data Handling Docs", "url": "https://docs.python.org/3/library/csv.html"}
        ],
        "estimated_duration": "1-2 Weeks",
    },
    {
        "slug": "fastapi-student-planner-app",
        "title": "Full-Stack Student Academic Planner (React + FastAPI)",
        "domain": "Tech & Eng",
        "career_slug": "software-developer",
        "level": "Intermediate",
        "objective": "Design and build a responsive REST application with SQLite persistence, JWT authentication, and automated Playwright smoke checks.",
        "required_skills": ["TypeScript", "React", "Python", "SQL"],
        "tech_stack": ["React", "TypeScript", "Tailwind CSS", "FastAPI", "SQLAlchemy"],
        "implementation_steps": [
            "Design relational schema for users, tasks, and milestones with foreign keys.",
            "Expose authenticated CRUD endpoints using FastAPI Pydantic schemas.",
            "Build responsive React client with explicit loading, empty, and retry states.",
            "Write pytest API integration tests for authorization and CRUD persistence."
        ],
        "resources": [
            {"label": "FastAPI Official Tutorial", "url": "https://fastapi.tiangolo.com/tutorial/"},
            {"label": "React Official Docs", "url": "https://react.dev/learn"}
        ],
        "estimated_duration": "3-4 Weeks",
    },
    {
        "slug": "rag-academic-notes-assistant",
        "title": "Grounded Document Q&A System with Evaluation Harness",
        "domain": "AI & Data",
        "career_slug": "ai-ml-engineer",
        "level": "Advanced",
        "objective": "Implement retrieval-augmented generation over verified study notes with citation checks, hallucination guards, and latency benchmarks.",
        "required_skills": ["Python", "PyTorch", "LLMs", "APIs"],
        "tech_stack": ["Python", "FastAPI", "Embeddings / Vector Search", "Pytest"],
        "implementation_steps": [
            "Chunk verified markdown/PDF documents with overlapping metadata headers.",
            "Index chunks and implement hybrid keyword + dense similarity retrieval.",
            "Force structured citation generation referencing chunk filenames.",
            "Build an offline evaluation set verifying zero fabricated citations."
        ],
        "resources": [
            {"label": "Hugging Face NLP Course", "url": "https://huggingface.co/learn"},
            {"label": "PyTorch Tutorials", "url": "https://pytorch.org/tutorials/"}
        ],
        "estimated_duration": "4-5 Weeks",
    },
    {
        "slug": "sql-cohort-analytics-dashboard",
        "title": "E-Commerce & Higher-Ed Cohort KPI Analytics Pipeline",
        "domain": "Analytics",
        "career_slug": "data-analyst",
        "level": "Beginner",
        "objective": "Write analytical SQL window queries (CTE, RANK, rolling averages) and build a clear KPI summary dashboard.",
        "required_skills": ["SQL", "Excel", "Statistics"],
        "tech_stack": ["SQLite / PostgreSQL", "SQL Window Functions", "PowerBI / Charting"],
        "implementation_steps": [
            "Clean raw transactional CSV rows and normalize date dimensions.",
            "Write cohort retention and category revenue SQL queries using CTEs.",
            "Publish clean visual charts showing month-over-month trends."
        ],
        "resources": [
            {"label": "PostgreSQL Window Functions Tutorial", "url": "https://www.postgresql.org/docs/current/tutorial-window.html"}
        ],
        "estimated_duration": "2 Weeks",
    },
    {
        "slug": "docker-ci-cd-microservice",
        "title": "Containerized Multi-Service App with CI Pipeline & Health Checks",
        "domain": "Cloud",
        "career_slug": "cloud-engineer",
        "level": "Intermediate",
        "objective": "Package backend & frontend services into reproducible Docker containers with non-root users, health endpoints, and automated test CI.",
        "required_skills": ["Docker", "Linux", "CI/CD", "Cloud"],
        "tech_stack": ["Docker", "Docker Compose", "GitHub Actions", "Nginx"],
        "implementation_steps": [
            "Author multi-stage Dockerfiles with minimal runtime images and non-root users.",
            "Configure compose networking and `/api/health` readiness probes.",
            "Automate pytest and frontend type-check builds in CI."
        ],
        "resources": [
            {"label": "Docker Getting Started Guide", "url": "https://docs.docker.com/get-started/"},
            {"label": "Kubernetes Basics", "url": "https://kubernetes.io/docs/tutorials/kubernetes-basics/"}
        ],
        "estimated_duration": "2-3 Weeks",
    },
    {
        "slug": "web-appsec-audit-lab",
        "title": "OWASP Top 10 Security Audit & Auth Hardening Lab",
        "domain": "Security",
        "career_slug": "cybersecurity-specialist",
        "level": "Intermediate",
        "objective": "Identify and patch common web vulnerabilities (IDOR, weak JWT handling, injection) inside an isolated local testbench.",
        "required_skills": ["Network Sec", "Python", "Linux"],
        "tech_stack": ["Python", "FastAPI", "OWASP Testing Checklist", "Pytest"],
        "implementation_steps": [
            "Audit authentication endpoints for token tampering and IDOR leaks.",
            "Add parameterized queries, strict headers, and sliding rate limits.",
            "Document reproducible security regression tests."
        ],
        "resources": [
            {"label": "OWASP Top 10 Official Project", "url": "https://owasp.org/www-project-top-ten/"}
        ],
        "estimated_duration": "2-3 Weeks",
    },
    {
        "slug": "bioinformatics-sequence-qc",
        "title": "Genomic FASTA Sequence Quality & Alignment Explorer",
        "domain": "Medical",
        "career_slug": "healthcare-professional",
        "level": "Intermediate",
        "objective": "Parse biological sequence records, compute GC-content distribution, and analyze mutation annotations reproducibly.",
        "required_skills": ["Biology", "Python", "Bioinformatics"],
        "tech_stack": ["Python", "Biopython Docs", "Jupyter / Pandas"],
        "implementation_steps": [
            "Parse open FASTA reference sequences cleanly without external leaks.",
            "Compute GC ratio, ORF counts, and sequence similarity summaries.",
            "Summarize clinical bioinformatics limitations responsibly."
        ],
        "resources": [
            {"label": "NCBI Education & Tools Portal", "url": "https://www.ncbi.nlm.nih.gov/"}
        ],
        "estimated_duration": "2-3 Weeks",
    },
    {
        "slug": "dcf-financial-valuation-model",
        "title": "Discounted Cash Flow (DCF) & Ratio Sensitivity Model",
        "domain": "Finance",
        "career_slug": "finance-professional",
        "level": "Intermediate",
        "objective": "Build a structured 5-year free-cash-flow projection model with WACC sensitivity tables and balance sheet checks.",
        "required_skills": ["Financial Modeling", "Accounting", "Valuation", "Excel"],
        "tech_stack": ["Spreadsheets / Python", "Financial Statement Ratios"],
        "implementation_steps": [
            "Extract historical revenue, EBITDA margin, and capex from public annual filings.",
            "Project unlevered free cash flows and terminal value cleanly.",
            "Build a 2-way sensitivity matrix over WACC and terminal growth."
        ],
        "resources": [
            {"label": "NISM Investor & Finance Education Portal", "url": "https://www.nism.ac.in/"}
        ],
        "estimated_duration": "2 Weeks",
    },
    {
        "slug": "embedded-iot-telemetry-node",
        "title": "RTL Verilog ALU + Embedded Sensor Telemetry Simulation",
        "domain": "Hardware",
        "career_slug": "electronics-engineer",
        "level": "Advanced",
        "objective": "Design and simulate a parameterized 16-bit ALU in Verilog along with UART/I2C testbenches.",
        "required_skills": ["Verilog", "Digital Logic", "Embedded C"],
        "tech_stack": ["Verilog HDL", "Icarus Verilog / GTKWave", "C"],
        "implementation_steps": [
            "Write modular RTL combinational and clocked ALU blocks.",
            "Author self-checking testbenches covering overflow and edge opcodes.",
            "Inspect timing waveforms and synthesize resource estimates."
        ],
        "resources": [
            {"label": "NPTEL VLSI & Embedded Courses", "url": "https://nptel.ac.in/"}
        ],
        "estimated_duration": "3-4 Weeks",
    },
    {
        "slug": "ev-battery-thermal-cad-study",
        "title": "EV Battery Enclosure CAD & Steady-State Thermal Analysis",
        "domain": "Core Eng",
        "career_slug": "mechanical-engineer",
        "level": "Intermediate",
        "objective": "Model a lightweight aluminum battery pack housing and evaluate thermal dissipation safety factors.",
        "required_skills": ["CAD", "Thermodynamics", "FEA"],
        "tech_stack": ["FreeCAD / SolidWorks", "Thermal Finite Element Workflow"],
        "implementation_steps": [
            "Create parametric 3D cell module and cooling channel geometry.",
            "Apply realistic heat flux boundary conditions cleanly.",
            "Iterate rib thickness to reduce mass while holding peak temperature below threshold."
        ],
        "resources": [
            {"label": "NPTEL Mechanical Engineering", "url": "https://nptel.ac.in/"}
        ],
        "estimated_duration": "3 Weeks",
    },
]

INTERNSHIPS_SEED = [
    {
        "slug": "aicte-national-internship-portal",
        "title": "AICTE National Internship Portal — Engineering, Tech & Polytechnic Roles",
        "organization": "All India Council for Technical Education (AICTE)",
        "domain": "Tech & Eng",
        "career_slug": "software-developer",
        "location": "Pan-India / Remote & On-site Listings",
        "mode": "Official National Portal",
        "duration": "4 Weeks – 6 Months (Varies by Posting)",
        "eligibility_summary": "AICTE-approved institute students (B.E./B.Tech, Diploma, MCA, Management); check individual posting eligibility on portal.",
        "skills": ["Python", "SQL", "AutoCAD", "Cloud", "Domain Fundamentals"],
        "stipend_or_type": "Official Portal — Stipend & Unpaid Credit Internships (Verify Per Listing)",
        "application_url": "https://internship.aicte-india.org/",
        "source_reference": "AICTE Official Internship Portal (Government of India)",
        "verification_status": "verified",
        "expires_at": "",
        "verified_at": "2026-11-29",
    },
    {
        "slug": "pm-internship-scheme-mca",
        "title": "Prime Minister's Internship Scheme (PMIS) — MCA National Portal",
        "organization": "Ministry of Corporate Affairs, Govt. of India",
        "domain": "Business",
        "career_slug": "business-analyst",
        "location": "Across India (Registered Participating Organizations)",
        "mode": "On-site / National Portal",
        "duration": "12 Months (Check Current Cycle Guidelines)",
        "eligibility_summary": "Indian youth aged 21–24 not in full-time employment or full-time education (Class 10/12/ITI/Diploma/Graduates); check current cycle rules.",
        "skills": ["Communication", "Analytics", "Operations", "Technical Trade"],
        "stipend_or_type": "Government Scheme Allowance — Verify active cycle terms on pminternship.mca.gov.in",
        "application_url": "https://pminternship.mca.gov.in/",
        "source_reference": "Ministry of Corporate Affairs — PM Internship Portal",
        "verification_status": "verified",
        "expires_at": "",
        "verified_at": "2026-11-29",
    },
    {
        "slug": "nats-national-apprenticeship-portal",
        "title": "NATS 2.0 — National Apprenticeship Training Scheme",
        "organization": "Ministry of Education / BOAT / AICTE",
        "domain": "Core Eng",
        "career_slug": "mechanical-engineer",
        "location": "Pan-India Industrial & PSU Establishments",
        "mode": "On-site Apprenticeship",
        "duration": "1 Year Statutory Apprenticeship",
        "eligibility_summary": "Engineering Graduates, Engineering Diploma holders, and General Stream Graduates within statutory eligibility window.",
        "skills": ["Core Engineering", "CAD", "VLSI", "Software Eng", "Operations"],
        "stipend_or_type": "Statutory Apprenticeship Stipend (DBT Support — Verify on NATS Portal)",
        "application_url": "https://nats.education.gov.in/",
        "source_reference": "Ministry of Education — NATS Official Portal",
        "verification_status": "verified",
        "expires_at": "",
        "verified_at": "2026-11-29",
    },
    {
        "slug": "nptel-iitm-research-internship",
        "title": "NPTEL IIT Madras Course-Topper Summer/Winter Internship Initiative",
        "organization": "NPTEL (IITs & IISc)",
        "domain": "AI & Data",
        "career_slug": "ai-ml-engineer",
        "location": "IIT Campuses / Faculty-Guided Research",
        "mode": "Research Internship",
        "duration": "4–12 Weeks",
        "eligibility_summary": "Learners achieving top percentile / Elite+Gold scores in eligible NPTEL certification exams are invited per NPTEL guidelines.",
        "skills": ["Python", "Scikit-learn", "Statistics", "VLSI", "Mathematics"],
        "stipend_or_type": "Academic Research Initiative — Check current term notice on NPTEL",
        "application_url": "https://nptel.ac.in/",
        "source_reference": "NPTEL Official Initiative Page",
        "verification_status": "verified",
        "expires_at": "",
        "verified_at": "2026-11-29",
    },
    {
        "slug": "iasc-insa-nasi-srfp-past-cycle",
        "title": "Science Academies' Summer Research Fellowship Program (SRFP Annual Portal)",
        "organization": "IASc Bengaluru / INSA New Delhi / NASI Prayagraj",
        "domain": "Medical",
        "career_slug": "healthcare-professional",
        "location": "National Research Labs & Universities",
        "mode": "Research Fellowship",
        "duration": "8 Weeks (Summer Cycle)",
        "eligibility_summary": "UG/PG Science & Engineering students/teachers matching academy academic criteria during open annual call window.",
        "skills": ["Biology", "Chemistry", "Physics", "Mathematics", "Research"],
        "stipend_or_type": "Fellowship — Verify next open application window (Previous 2025 cycle closed)",
        "application_url": "https://www.ias.ac.in/",
        "source_reference": "Indian Academy of Sciences (IASc) Official Portal",
        "verification_status": "expired",
        "expires_at": "2025-11-30",
        "verified_at": "2026-11-29",
    },
    {
        "slug": "skill-india-digital-hub-internships",
        "title": "Skill India Digital Hub (SIDH) Virtual & Sectoral Internships",
        "organization": "Ministry of Skill Development & Entrepreneurship (MSDE)",
        "domain": "Analytics",
        "career_slug": "data-analyst",
        "location": "Online / Pan-India",
        "mode": "Virtual / Hybrid",
        "duration": "Varies by Listed Partner Program",
        "eligibility_summary": "Requires student registration & KYC verification on skillindiadigital.gov.in to view live partner eligibility.",
        "skills": ["Digital Literacy", "SQL", "Analytics", "Cloud"],
        "stipend_or_type": "Unverified active slots — Check live dashboard after portal sign-in",
        "application_url": "https://www.skillindiadigital.gov.in/home",
        "source_reference": "Skill India Digital Hub Official Portal",
        "verification_status": "unverified",
        "expires_at": "",
        "verified_at": "",
    },
]
