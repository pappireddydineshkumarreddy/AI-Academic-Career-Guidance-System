"""Rich per-domain academic, career, specialization, and limitation metadata for all 12 CareerAI domains."""

DOMAIN_ENRICHMENT: dict[str, dict] = {
    "ai-ml-engineer": {
        "overview": "AI & Machine Learning Engineering focuses on designing, training, evaluating, and deploying statistical learning models, deep neural networks, and LLM-backed systems into production software.",
        "specializations": [
            {"title": "Applied Machine Learning", "focus": "Tabular modeling, feature engineering, ensemble methods, and MLOps pipelines."},
            {"title": "NLP & Large Language Models", "focus": "Transformer architectures, RAG grounding, evaluation harnesses, and prompt safety."},
            {"title": "Computer Vision", "focus": "Image classification, object detection, OCR, and medical/industrial visual inspection."},
            {"title": "MLOps & Inference Systems", "focus": "Model quantization, serving latency optimization, and drift monitoring."}
        ],
        "industry_applications": ["Healthcare Diagnostics & Triage", "FinTech Fraud & Risk Scoring", "EdTech Adaptive Tutoring", "Autonomous & Industrial Vision"],
        "job_roles": [
            {"role": "Junior ML Engineer", "responsibility": "Prepare datasets, train baseline models, and build evaluation scripts."},
            {"role": "AI/ML Engineer", "responsibility": "Architect deep learning / LLM pipelines and deploy production inference APIs."},
            {"role": "Applied AI Scientist", "responsibility": "Research domain-specific model improvements, fine-tuning, and safety benchmarks."},
            {"role": "Lead ML Systems Architect", "responsibility": "Scale distributed training/serving infrastructure and model governance."}
        ],
        "certifications": ["DeepLearning.AI Machine Learning Specialization", "AWS Certified Machine Learning – Specialty", "TensorFlow / PyTorch Developer Portfolio", "GATE CS/DA Qualification"],
        "diploma_and_pg_options": ["Diploma in Computer Engineering (lateral entry to B.Tech)", "M.Tech in AI / Machine Learning", "M.S. in Computer Science / AI"],
        "advantages": ["Strong demand across software, research, and product organizations", "High interdisciplinary applicability across healthcare, finance, and robotics"],
        "limitations": ["Requires solid Linear Algebra, Calculus, and Probability foundations", "Rapidly evolving tooling demands continuous upskilling; entry roles are competitive"]
    },
    "data-scientist": {
        "overview": "Data Science combines statistical inference, experimental design, SQL/Python data engineering, and predictive modeling to extract actionable decisions from complex structured and unstructured datasets.",
        "specializations": [
            {"title": "Predictive & Statistical Modeling", "focus": "Regression, classification, time-series forecasting, and Bayesian inference."},
            {"title": "Experimentation & Causal Inference", "focus": "A/B testing, uplift modeling, and product metric attribution."},
            {"title": "Big Data & Lakehouse Analytics", "focus": "Spark/SQL pipelines, feature stores, and distributed data processing."},
            {"title": "Quantitative Decision Science", "focus": "Optimization, pricing elasticity, and supply-chain forecasting."}
        ],
        "industry_applications": ["E-Commerce Personalization", "Banking & Credit Risk", "Telecom Churn & Network Planning", "Public Policy & Health Epidemiology"],
        "job_roles": [
            {"role": "Associate Data Scientist", "responsibility": "Clean datasets, run EDA, and build validated predictive prototypes."},
            {"role": "Data Scientist", "responsibility": "Design A/B experiments, productionize forecasting models, and brief stakeholders."},
            {"role": "Senior Decision Scientist", "responsibility": "Own end-to-end experimentation frameworks and revenue/risk modeling."},
            {"role": "Principal Data Scientist", "responsibility": "Define enterprise data science strategy and statistical governance."}
        ],
        "certifications": ["IIT Madras BS Data Science Foundations", "Google Advanced Data Analytics", "AWS Data Engineer / ML Associate", "Microsoft Azure Data Scientist"],
        "diploma_and_pg_options": ["PG Diploma in Data Science & Analytics", "M.Sc. in Statistics / Data Science", "M.Tech in Data Science"],
        "advantages": ["Bridges mathematics, coding, and business strategy", "Accessible from MPC, MEC, and quantitative science degrees"],
        "limitations": ["Requires rigorous statistics to avoid spurious correlations", "Often overlaps with Data Engineering and ML Engineering in smaller teams"]
    },
    "software-developer": {
        "overview": "Software Development encompasses designing, coding, testing, securing, and maintaining reliable web, mobile, backend, and distributed applications across the full software lifecycle.",
        "specializations": [
            {"title": "Full-Stack Web Engineering", "focus": "React/TypeScript frontends paired with FastAPI, Node.js, or Java/Spring backends."},
            {"title": "Backend & Distributed Systems", "focus": "High-throughput APIs, relational/NoSQL databases, caching, and message queues."},
            {"title": "Mobile App Engineering", "focus": "Cross-platform or native Android/iOS client architectures."},
            {"title": "Platform & Developer Tooling", "focus": "CI/CD automation, testing frameworks, and observability."}
        ],
        "industry_applications": ["SaaS & Enterprise Software", "Digital Payments & UPI Infrastructure", "Consumer Web & Mobile Platforms", "EdTech & HealthTech Systems"],
        "job_roles": [
            {"role": "Software Development Engineer I", "responsibility": "Implement tested API endpoints, UI components, and bug fixes."},
            {"role": "Full-Stack Engineer", "responsibility": "Own end-to-end feature delivery across database, backend, and frontend."},
            {"role": "Senior Systems Engineer", "responsibility": "Lead service architecture, performance tuning, and code reviews."},
            {"role": "Staff / Principal Engineer", "responsibility": "Set technical architecture across multiple product teams."}
        ],
        "certifications": ["Meta Front-End / Back-End Developer", "Oracle Java SE / Spring Professional", "AWS Certified Developer – Associate", "Open-Source & GitHub Portfolio"],
        "diploma_and_pg_options": ["Diploma in CSE / IT (lateral B.Tech)", "BCA + MCA", "M.Tech in Computer Science & Engineering"],
        "advantages": ["Largest volume of entry-level engineering roles in India", "Clear skill-based progression via DSA, system design, and shipped projects"],
        "limitations": ["Strong competition at entry level requires verifiable projects beyond coursework", "Requires continuous adaptation to modern security and testing practices"]
    },
    "cloud-engineer": {
        "overview": "Cloud & DevOps Engineering focuses on automating infrastructure, container orchestration, CI/CD pipelines, network reliability, and cost-efficient cloud deployments across AWS, Azure, and GCP.",
        "specializations": [
            {"title": "Cloud Infrastructure & IaC", "focus": "Terraform, VPC networking, IAM least-privilege, and multi-region resilience."},
            {"title": "Kubernetes & Containers", "focus": "Docker image hardening, Kubernetes scheduling, Helm, and service meshes."},
            {"title": "Site Reliability Engineering (SRE)", "focus": "SLOs/SLIs, Prometheus/Grafana observability, and incident response."},
            {"title": "DevSecOps Automation", "focus": "Automated vulnerability scanning, secret management, and zero-downtime releases."}
        ],
        "industry_applications": ["Cloud SaaS Hosting", "FinTech High-Availability Systems", "E-Commerce Peak Traffic Scaling", "Enterprise Digital Modernization"],
        "job_roles": [
            {"role": "Junior Cloud / DevOps Engineer", "responsibility": "Maintain CI/CD pipelines, Dockerfiles, and staging environments."},
            {"role": "Cloud Infrastructure Engineer", "responsibility": "Provision Terraform stacks, managed databases, and IAM policies."},
            {"role": "Site Reliability Engineer", "responsibility": "Improve uptime, latency, capacity planning, and automated recovery."},
            {"role": "Cloud Architect", "responsibility": "Design multi-account governance, FinOps, and disaster-recovery blueprints."}
        ],
        "certifications": ["AWS Certified Solutions Architect – Associate", "Certified Kubernetes Administrator (CKA)", "HashiCorp Certified: Terraform Associate", "Linux Foundation LFCS"],
        "diploma_and_pg_options": ["Diploma in Networking / Cloud Systems", "B.Tech CSE (Cloud Computing)", "M.Tech in Distributed / Cloud Systems"],
        "advantages": ["High operational impact across every modern software company", "Clear, globally recognized hands-on certification paths"],
        "limitations": ["On-call incident responsibilities in production SRE roles", "Requires strong Linux, networking, and security fundamentals before specialization"]
    },
    "cybersecurity-specialist": {
        "overview": "Cybersecurity Engineering protects networks, applications, cloud workloads, and institutional data against unauthorized access through defensive architecture, threat detection, and ethical testing.",
        "specializations": [
            {"title": "Application Security (AppSec)", "focus": "OWASP Top 10 remediation, secure code review, and API authentication hardening."},
            {"title": "SOC & Threat Detection", "focus": "SIEM log correlation, incident triage, and endpoint telemetry analysis."},
            {"title": "Penetration Testing & Red Teaming", "focus": "Authorized vulnerability assessment, network auditing, and exploit validation."},
            {"title": "Cloud & Identity Security", "focus": "Zero-trust IAM, TLS/PKI, secrets governance, and compliance."}
        ],
        "industry_applications": ["Banking & Payment Gateways", "Government & Critical Infrastructure", "Cloud SaaS Security Operations", "Healthcare Data Privacy"],
        "job_roles": [
            {"role": "SOC Analyst (Tier 1/2)", "responsibility": "Monitor SIEM alerts, investigate anomalies, and escalate incidents."},
            {"role": "Security Engineer", "responsibility": "Harden APIs, containers, IAM policies, and vulnerability pipelines."},
            {"role": "Penetration Tester", "responsibility": "Conduct authorized security audits and write remediation reports."},
            {"role": "Principal Security Architect", "responsibility": "Lead enterprise threat modeling and zero-trust architecture."}
        ],
        "certifications": ["CompTIA Security+", "ISC2 Certified in Cybersecurity (CC)", "eJPT / PNPT Practical Pentesting", "AWS Certified Security – Specialty"],
        "diploma_and_pg_options": ["Diploma in Cyber Security", "B.Tech CSE (Cyber Security)", "M.Tech in Information Security / Cyber Forensics"],
        "advantages": ["Growing regulatory and enterprise demand for defensive security talent", "Rewarding investigative and systems-level problem solving"],
        "limitations": ["High responsibility and strict ethical/legal boundaries", "Requires solid networking, OS, and web fundamentals first"]
    },
    "data-analyst": {
        "overview": "Data & Business Intelligence Analysis turns operational databases into clear dashboards, cohort analyses, and KPI reports that guide product, marketing, and operations teams.",
        "specializations": [
            {"title": "SQL & Warehouse Modeling", "focus": "Window functions, CTEs, star schemas, and query optimization."},
            {"title": "BI Dashboarding & Storytelling", "focus": "PowerBI, Tableau, Looker Studio, and executive KPI design."},
            {"title": "Product & Funnel Analytics", "focus": "Retention cohorts, conversion diagnostics, and user segmentation."},
            {"title": "Operations & Supply Chain Analytics", "focus": "Inventory turnover, SLA tracking, and bottleneck analysis."}
        ],
        "industry_applications": ["Retail & D2C E-Commerce", "EdTech Cohort Retention", "Logistics & Quick-Commerce", "SaaS Revenue Operations"],
        "job_roles": [
            {"role": "Junior Data Analyst", "responsibility": "Write SQL queries, clean spreadsheets, and update weekly KPI dashboards."},
            {"role": "Business Intelligence Analyst", "responsibility": "Build automated PowerBI/Tableau models and self-serve reporting."},
            {"role": "Product Analyst", "responsibility": "Analyze user funnels, feature adoption, and experiment outcomes."},
            {"role": "Analytics Manager", "responsibility": "Lead BI governance and cross-functional metric definitions."}
        ],
        "certifications": ["Google Data Analytics Professional Certificate", "Microsoft Power BI Data Analyst (PL-300)", "Tableau Desktop Specialist", "SQL & Excel Advanced Portfolio"],
        "diploma_and_pg_options": ["BBA / B.Com (Business Analytics)", "B.Sc. Statistics / Computer Applications", "MBA / PGDM in Business Analytics"],
        "advantages": ["Accessible from MPC, MEC, and CEC academic backgrounds", "Fastest entry pathway into data-driven tech and business roles"],
        "limitations": ["Routine reporting roles are increasingly automated; SQL + domain insight is key", "Lower initial salary ceiling than specialized ML roles unless paired with product/data engineering"]
    },
    "business-analyst": {
        "overview": "Business & Product Analysis bridges stakeholder needs and engineering execution by mapping workflows, writing clear product requirements, analyzing unit economics, and measuring process outcomes.",
        "specializations": [
            {"title": "Product & Requirements Analysis", "focus": "User stories, PRDs, wireframes, and acceptance criteria."},
            {"title": "Process & BPMN Optimization", "focus": "Workflow mapping, bottleneck removal, and ERP/CRM implementation."},
            {"title": "Strategy & Market Intelligence", "focus": "Competitive benchmarking, unit economics, and GTM sizing."},
            {"title": "FinTech / Operations Consulting", "focus": "Regulatory workflow design and client transformation delivery."}
        ],
        "industry_applications": ["IT Consulting & Enterprise Delivery", "FinTech & InsurTech Product Teams", "E-Commerce Operations", "Management Consulting"],
        "job_roles": [
            {"role": "Associate Business Analyst", "responsibility": "Document requirements, run UAT tests, and track KPIs."},
            {"role": "Business Analyst", "responsibility": "Lead stakeholder workshops, BPMN flows, and SQL/Excel analysis."},
            {"role": "Product Analyst / Associate PM", "responsibility": "Prioritize feature roadmaps using user research and funnel data."},
            {"role": "Senior Consultant / Product Manager", "responsibility": "Own P&L metrics, cross-team strategy, and enterprise launches."}
        ],
        "certifications": ["IIBA ECBA / CBAP", "Microsoft Power BI / Excel Modeling", "Agile & Scrum Product Owner (PSPO I)", "Google Project Management"],
        "diploma_and_pg_options": ["BBA / BMS / B.Com (Hons)", "B.Tech + MBA", "PGDM / MBA (Strategy, Product, or Operations)"],
        "advantages": ["Open to MEC, CEC, MPC, and engineering graduates", "Strong pathway into Product Management and Management Consulting"],
        "limitations": ["Requires strong written/verbal communication alongside SQL/data fluency", "Success depends heavily on domain knowledge and stakeholder alignment"]
    },
    "mechanical-engineer": {
        "overview": "Mechanical & Robotics Engineering applies thermodynamics, mechanics, CAD/FEA simulation, and mechatronics to design machines, EV powertrains, manufacturing systems, and industrial robots.",
        "specializations": [
            {"title": "CAD / CAE & Product Design", "focus": "SolidWorks, CATIA, GD&T, and finite-element structural/thermal simulation."},
            {"title": "Automotive & EV Powertrains", "focus": "Battery thermal management, drivetrain kinematics, and vehicle dynamics."},
            {"title": "Robotics & Mechatronics", "focus": "Actuators, kinematics, PLC/ROS integration, and factory automation."},
            {"title": "Manufacturing & Quality Systems", "focus": "CNC machining, additive manufacturing, Lean Six Sigma, and supply quality."}
        ],
        "industry_applications": ["Automotive & Electric Vehicles", "Aerospace & Defense Manufacturing", "Industrial Robotics & Automation", "Energy & HVAC Systems"],
        "job_roles": [
            {"role": "Graduate Engineer Trainee (GET)", "responsibility": "Support CAD drafting, shop-floor quality checks, and BOM documentation."},
            {"role": "Mechanical Design Engineer", "responsibility": "Model assemblies in SolidWorks/NX and run FEA/thermal validation."},
            {"role": "Mechatronics / EV Systems Engineer", "responsibility": "Integrate sensors, actuators, and thermal/mechanical subsystems."},
            {"role": "Lead R&D / Plant Engineering Manager", "responsibility": "Direct product engineering releases and manufacturing quality."}
        ],
        "certifications": ["CSWA / CSWP SolidWorks Certification", "ANSYS FEA / CFD Fundamentals", "Six Sigma Green Belt", "GATE Mechanical (ME) Qualification"],
        "diploma_and_pg_options": ["Diploma in Mechanical Engineering (lateral B.Tech)", "B.Tech Mechanical / Mechatronics", "M.Tech in Design, Thermal, or Robotics"],
        "advantages": ["Tangible physical engineering across EV, aerospace, and manufacturing growth", "Strong PSU and GATE higher-study pathways"],
        "limitations": ["Core R&D roles often prefer hands-on CAD/simulation portfolios or M.Tech", "Initial core-sector packages vary widely between OEMs and MSMEs"]
    },
    "electronics-engineer": {
        "overview": "Electronics, Embedded & VLSI Engineering designs integrated circuits, microcontroller firmware, PCB hardware, and communication systems powering semiconductors, IoT, telecom, and EVs.",
        "specializations": [
            {"title": "VLSI & Semiconductor Design", "focus": "Verilog/SystemVerilog RTL, FPGA prototyping, synthesis, and physical verification."},
            {"title": "Embedded Systems & Firmware", "focus": "ARM Cortex/ESP32 C/C++ firmware, RTOS, I2C/SPI/CAN protocols."},
            {"title": "PCB & Power Electronics", "focus": "Multi-layer schematic capture, signal integrity, and EV motor/BMS controllers."},
            {"title": "5G/RF & Signal Processing", "focus": "Wireless communication links, DSP, and radar/satellite telemetry."}
        ],
        "industry_applications": ["Semiconductor Chip Design (India Semiconductor Mission)", "Automotive BMS & ADAS Electronics", "IoT & Industrial Telemetry", "Telecom 5G & Aerospace Avionics"],
        "job_roles": [
            {"role": "Embedded Firmware Engineer", "responsibility": "Write bare-metal/RTOS C drivers and debug hardware interfaces."},
            {"role": "RTL Design / Verification Engineer", "responsibility": "Implement digital blocks in Verilog/SystemVerilog and run testbenches."},
            {"role": "Hardware / PCB Design Engineer", "responsibility": "Design schematics, PCB layouts, and lab bring-up validation."},
            {"role": "Principal VLSI / Systems Architect", "responsibility": "Lead SoC architecture, tape-out signoff, and power/timing closure."}
        ],
        "certifications": ["ARM / Embedded C Certification", "NPTEL VLSI & Digital System Design", "Altium / KiCad PCB Design Portfolio", "GATE ECE Qualification"],
        "diploma_and_pg_options": ["Diploma in ECE (lateral B.Tech)", "B.Tech ECE / EEE / VLSI", "M.Tech in VLSI Design or Embedded Systems"],
        "advantages": ["Direct beneficiary of semiconductor and EV hardware expansion in India", "High entry barrier creates strong long-term specialization value"],
        "limitations": ["Core VLSI design roles heavily favor M.Tech or specialized RTL/verification projects", "Requires lab hardware/simulator practice beyond textbook theory"]
    },
    "civil-engineer": {
        "overview": "Civil & Infrastructure Engineering plans, designs, and supervises resilient buildings, bridges, metro rail, highways, water systems, and sustainable urban infrastructure.",
        "specializations": [
            {"title": "Structural Engineering", "focus": "Reinforced concrete/steel design, seismic analysis (STAAD.Pro/ETABS), and bridges."},
            {"title": "Transportation & Metro Infrastructure", "focus": "Highway pavements, metro corridors, and traffic simulation."},
            {"title": "Geotechnical & Water Resources", "focus": "Foundation engineering, soil mechanics, and hydrology."},
            {"title": "BIM & Construction Management", "focus": "Revit BIM coordination, Primavera scheduling, and cost estimation."}
        ],
        "industry_applications": ["Smart Cities & Metro Rail", "Highways, Bridges & Airports", "Commercial & Industrial Real Estate", "Renewable Energy & Water Infrastructure"],
        "job_roles": [
            {"role": "Site / Junior Civil Engineer", "responsibility": "Supervise structural execution, QA/QC testing, and quantity surveying."},
            {"role": "Structural Design Engineer", "responsibility": "Model seismic/wind loads in ETABS/STAAD.Pro and detail drawings."},
            {"role": "BIM / Planning Engineer", "responsibility": "Coordinate 3D BIM clashes in Revit and track Primavera schedules."},
            {"role": "Project Manager / Chief Engineer", "responsibility": "Lead multi-crore infrastructure execution, safety, and contracts."}
        ],
        "certifications": ["Autodesk Revit BIM / AutoCAD Certified", "STAAD.Pro / ETABS Structural Modeling", "Primavera P6 Project Planning", "GATE Civil (CE) Qualification"],
        "diploma_and_pg_options": ["Diploma in Civil Engineering (lateral B.Tech)", "B.Tech Civil Engineering", "M.Tech in Structural / Construction Management"],
        "advantages": ["Strong public-sector, PSU, and infrastructure capex demand", "Clear pathway to independent structural consultancy or contracting"],
        "limitations": ["Early-career site roles involve field travel and outdoor conditions", "Design-office roles often require M.Tech Structural or strong BIM/ETABS skills"]
    },
    "healthcare-professional": {
        "overview": "Healthcare, Clinical Medicine & Biotechnology spans direct patient care (MBBS, BDS, Allied Health, Nursing), pharmaceutical sciences, and molecular/diagnostic biotechnology.",
        "specializations": [
            {"title": "Clinical Medicine & Surgery (MBBS / BDS / AYUSH)", "focus": "Patient diagnosis, clinical rotations, and medical/dental specialization."},
            {"title": "Pharmacy & Clinical Research", "focus": "Drug formulation, pharmacovigilance, regulatory affairs, and clinical trials."},
            {"title": "Allied Health & Rehabilitation", "focus": "Physiotherapy (BPT), Medical Lab Technology (MLT), Optometry, and Radiology."},
            {"title": "Biotechnology & Bioinformatics", "focus": "Molecular genetics, bioprocessing, and genomic data analysis."}
        ],
        "industry_applications": ["Hospitals & Clinical Care", "Pharmaceutical R&D & Clinical Trials", "Diagnostic Laboratories & MedTech", "Bioprocessing & Genomics"],
        "job_roles": [
            {"role": "Clinical Intern / Junior Resident (MBBS/BDS)", "responsibility": "Conduct supervised patient histories, diagnostics, and ward care."},
            {"role": "Pharmacist / Clinical Research Associate", "responsibility": "Oversee medication safety, trial protocols, and regulatory docs."},
            {"role": "Physiotherapist / Allied Health Specialist", "responsibility": "Deliver rehabilitation therapy or diagnostic imaging/lab workflows."},
            {"role": "Biotech Research / Bioinformatics Associate", "responsibility": "Run wet-lab assays or genomic/proteomic data pipelines."}
        ],
        "certifications": ["NMC / PCI / State Council Registration (mandatory for clinical practice)", "Good Clinical Practice (GCP) Certification", "Biostatistics & Bioinformatics Training", "NEET UG / GPAT / CUET"],
        "diploma_and_pg_options": ["B.Pharm / Pharm.D / BPT / B.Sc. Nursing / B.Sc. Biotechnology", "MD / MS / MDS / M.Pharm / M.Sc. Biotech", "MPH (Master of Public Health)"],
        "advantages": ["Deeply meaningful societal impact and resilient healthcare demand", "Diverse BiPC alternatives (B.Pharm, BPT, Biotechnology, Nursing) beyond MBBS"],
        "limitations": ["Clinical degrees (MBBS/MD) require long study durations and competitive NEET cutoffs", "Clinical practice requires statutory council licensing; verify college NMC/PCI recognition"]
    },
    "finance-professional": {
        "overview": "Finance & Quantitative Analysis encompasses corporate financial planning, equity valuation, auditing/taxation, banking risk modeling, and capital-markets analytics.",
        "specializations": [
            {"title": "Corporate Finance & FP&A", "focus": "Three-statement modeling, budgeting, working capital, and capital allocation."},
            {"title": "Investment Banking & Valuation", "focus": "DCF modeling, M&A comparable analysis, and capital raising."},
            {"title": "Chartered Accountancy, Audit & Tax", "focus": "IndAS/IFRS reporting, statutory audit, GST, and corporate compliance."},
            {"title": "Risk & Quantitative Finance", "focus": "Credit risk, portfolio optimization, derivatives, and Python/SQL quant tools."}
        ],
        "industry_applications": ["Commercial & Investment Banking", "Big-4 Audit, Tax & Advisory", "Corporate Treasury & FP&A", "FinTech & Asset Management"],
        "job_roles": [
            {"role": "Financial Analyst", "responsibility": "Build Excel valuation models, variance analyses, and investor decks."},
            {"role": "Audit / Tax Associate (CA Track)", "responsibility": "Execute statutory audits, financial statement reviews, and tax filings."},
            {"role": "Risk / Credit Analyst", "responsibility": "Evaluate borrower creditworthiness and portfolio exposure."},
            {"role": "VP Finance / Portfolio Manager / CFO", "responsibility": "Lead capital strategy, M&A, and institutional risk governance."}
        ],
        "certifications": ["Chartered Accountant (ICAI CA)", "CFA Level I–III", "FRM (Financial Risk Manager)", "NISM Capital Markets Certifications"],
        "diploma_and_pg_options": ["B.Com (Hons) / BBA Finance / B.A. Economics", "MBA in Finance (CAT / XAT)", "M.Sc. Quantitative Finance"],
        "advantages": ["Open to CEC, MEC, and MPC students with strong quantitative aptitude", "Globally portable credentials (CA, CFA, FRM) with strong mid-career growth"],
        "limitations": ["Professional exams (CA, CFA) have rigorous pass rates and multi-year commitment", "Peak audit/deal cycles involve demanding hours"]
    }
}
