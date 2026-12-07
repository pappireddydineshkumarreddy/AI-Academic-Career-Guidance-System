from .domain_enrichment import DOMAIN_ENRICHMENT

CAREER_DOMAINS = [
    {
        "slug": "ai-ml-engineer",
        "title": "AI/ML Engineer",
        "category": "AI & Data",
        "archetype": "Tech & AI",
        "package_lpa": "₹12 - ₹35 LPA",
        "cagr": "38% CAGR Growth",
        "summary": "Deep neural networks, transformer architectures, LLM fine-tuning & computer vision systems.",
        "core_skills": ["Python", "PyTorch", "Linear Algebra", "Scikit-learn", "SQL", "APIs"],
        "degrees": [
            "B.Tech CSE (AI & ML)",
            "B.Tech Artificial Intelligence & Data Science",
            "M.Tech / M.S. in Machine Learning"
        ],
        "exams": ["JEE Main & Advanced", "KREE (Kalasalingam)", "BITSAT", "VITEEE", "GATE"],
        "min_12th": 70.0,
        "required_stream": ["MPC", "Diploma"],
        "roadmap_7_stages": [
            ("Aptitude Assessment", "10th Standard", "Master Algebra, Coordinate Geometry, and introductory Python logic."),
            ("Stream Specialization", "11th - 12th Standard", "Choose MPC with Computer Science; target >=80% in Mathematics."),
            ("Competitive Exam Prep", "12th Standard", "Prepare for JEE Main, BITSAT, VITEEE, and KREE (Kalasalingam)."),
            ("Undergraduate Degree", "Years 1 - 4", "Pursue B.Tech CSE (AI & ML); build strong DSA and Linear Algebra foundations."),
            ("ML & Deep Learning Labs", "Years 2 - 3", "Train Scikit-learn, PyTorch, and Transformer models on real datasets."),
            ("Internships & Research", "Years 3 - 4", "Complete AI engineering internships and publish 2 production GitHub ML repos."),
            ("Career Launch", "Graduation+", "Target AI/ML Engineer roles (₹12-35 LPA) or M.Tech/MS specialization.")
        ]
    },
    {
        "slug": "data-scientist",
        "title": "Data Scientist",
        "category": "AI & Data",
        "archetype": "Tech & AI",
        "package_lpa": "₹10 - ₹28 LPA",
        "cagr": "32% CAGR Growth",
        "summary": "Predictive statistical modeling, big data pipelines, exploratory analytics & machine learning.",
        "core_skills": ["SQL", "Scikit-learn", "Statistics", "Python", "Data Visualization"],
        "degrees": ["B.Tech Data Science", "B.S. Data Science (IITM)", "M.Sc. Statistics / Data Science"],
        "exams": ["JEE Main", "IITM BS Qualifier", "KREE", "CUET"],
        "min_12th": 68.0,
        "required_stream": ["MPC", "MEC", "Diploma"],
        "roadmap_7_stages": [
            ("Aptitude Assessment", "10th Standard", "Strengthen statistics, probability, and spreadsheet analysis."),
            ("Stream Specialization", "11th - 12th Standard", "Choose MPC or MEC with strong Mathematics."),
            ("Competitive Exam Prep", "12th Standard", "Target JEE Main, IITM BS Qualifier, CUET, or KREE."),
            ("Undergraduate Degree", "Years 1 - 4", "Complete B.Tech Data Science or B.S. Data Science."),
            ("Statistical Modeling", "Years 2 - 3", "Master SQL window functions, Scikit-learn, and hypothesis testing."),
            ("Capstone & Internships", "Years 3 - 4", "Deliver A/B testing & forecasting internship projects."),
            ("Career Launch", "Graduation+", "Enter Data Scientist / Applied ML Scientist roles (₹10-28 LPA).")
        ]
    },
    {
        "slug": "software-developer",
        "title": "Software Developer",
        "category": "Tech & Eng",
        "archetype": "Tech & AI",
        "package_lpa": "₹8 - ₹24 LPA",
        "cagr": "25% CAGR Growth",
        "summary": "Full-stack engineering, cloud architecture, scalable distributed systems & algorithmic problem solving.",
        "core_skills": ["Algorithms", "TypeScript", "System Design", "React", "Python", "SQL"],
        "degrees": ["B.Tech Computer Science & Engineering", "B.E. Information Technology", "BCA + MCA"],
        "exams": ["JEE Main", "BITSAT", "KREE", "VITEEE", "NIMCET"],
        "min_12th": 65.0,
        "required_stream": ["MPC", "MEC", "Diploma"],
        "roadmap_7_stages": [
            ("Aptitude Assessment", "10th Standard", "Learn problem solving, flowcharts, and basic programming."),
            ("Stream Specialization", "11th - 12th Standard", "Choose MPC with Computer Science."),
            ("Competitive Exam Prep", "12th Standard", "Prepare for JEE Main, State CETs, BITSAT, or KREE."),
            ("Undergraduate Degree", "Years 1 - 4", "Pursue B.Tech CSE/IT; focus on OOP, DBMS, OS, and Networks."),
            ("Full-Stack & DSA", "Years 2 - 3", "Ship React + FastAPI/Node apps and solve 250+ DSA problems."),
            ("Summer Internships", "Years 3 - 4", "Intern with product engineering teams and learn CI/CD + testing."),
            ("Career Launch", "Graduation+", "Join software engineering roles (₹8-24 LPA).")
        ]
    },
    {
        "slug": "cloud-engineer",
        "title": "Cloud Engineer",
        "category": "Cloud",
        "archetype": "Tech & AI",
        "package_lpa": "₹9 - ₹25 LPA",
        "cagr": "26% CAGR Growth",
        "summary": "Cloud infrastructure (AWS/GCP/Azure), Kubernetes orchestration & automated CI/CD DevOps pipelines.",
        "core_skills": ["Docker", "Kubernetes", "Terraform", "Linux", "Cloud", "CI/CD"],
        "degrees": ["B.Tech CSE (Cloud Computing)", "B.Tech Information Technology", "M.Tech Distributed Systems"],
        "exams": ["JEE Main", "KREE", "VITEEE", "SRMJEEE"],
        "min_12th": 62.0,
        "required_stream": ["MPC", "Diploma"],
        "roadmap_7_stages": [
            ("Aptitude Assessment", "10th Standard", "Build curiosity in operating systems, networks, and automation."),
            ("Stream Specialization", "11th - 12th Standard", "Select MPC or Engineering Diploma."),
            ("Competitive Exam Prep", "12th Standard", "Clear JEE Main, State CETs, or KREE."),
            ("Undergraduate Degree", "Years 1 - 4", "Master Linux administration, computer networks, and cloud virtualization."),
            ("Containers & IaC", "Years 2 - 3", "Deploy multi-service apps using Docker, Kubernetes, and Terraform."),
            ("Cloud Certifications", "Years 3 - 4", "Earn AWS Solutions Architect Associate / CKA + SRE internship."),
            ("Career Launch", "Graduation+", "Launch as Cloud / DevOps / SRE Engineer (₹9-25 LPA).")
        ]
    },
    {
        "slug": "cybersecurity-specialist",
        "title": "Cybersecurity Specialist",
        "category": "Security",
        "archetype": "Tech & AI",
        "package_lpa": "₹9 - ₹26 LPA",
        "cagr": "31% CAGR Growth",
        "summary": "Ethical penetration testing, cloud security defense, cryptosystems & SIEM incident response.",
        "core_skills": ["Network Sec", "SIEM", "Cryptography", "Linux", "Python"],
        "degrees": ["B.Tech CSE (Cyber Security)", "B.Sc. Digital Forensics", "M.Tech Information Security"],
        "exams": ["JEE Main", "KREE", "VITEEE", "GATE"],
        "min_12th": 62.0,
        "required_stream": ["MPC", "Diploma"],
        "roadmap_7_stages": [
            ("Aptitude Assessment", "10th Standard", "Develop logical investigation and computer networking interest."),
            ("Stream Specialization", "11th - 12th Standard", "Choose MPC with Computer Science."),
            ("Competitive Exam Prep", "12th Standard", "Prepare for JEE Main, KREE, or State CETs."),
            ("Undergraduate Degree", "Years 1 - 4", "Study OS internals, TCP/IP, cryptography, and secure coding."),
            ("Labs & CTFs", "Years 2 - 3", "Practice OWASP Top 10, Wireshark, and CTF challenges."),
            ("Security Certifications", "Years 3 - 4", "Complete CompTIA Security+ and SOC/AppSec internship."),
            ("Career Launch", "Graduation+", "Join AppSec, SOC Analyst, or Cloud Security roles (₹9-26 LPA).")
        ]
    },
    {
        "slug": "data-analyst",
        "title": "Data Analyst",
        "category": "Analytics",
        "archetype": "Commerce & Finance",
        "package_lpa": "₹6 - ₹16 LPA",
        "cagr": "24% CAGR Growth",
        "summary": "Business intelligence dashboards, SQL data warehousing & strategic KPI analytics.",
        "core_skills": ["PowerBI", "SQL", "Tableau", "Excel", "Statistics"],
        "degrees": ["B.Tech Data Analytics", "B.Sc. Statistics / Mathematics", "BBA Business Analytics"],
        "exams": ["CUET", "IPMAT", "JEE Main", "KREE"],
        "min_12th": 60.0,
        "required_stream": ["MPC", "MEC", "CEC", "Humanities"],
        "roadmap_7_stages": [
            ("Aptitude Assessment", "10th Standard", "Excel in arithmetic, ratios, and chart interpretation."),
            ("Stream Specialization", "11th - 12th Standard", "Choose MEC, MPC, or CEC with Mathematics/Statistics."),
            ("Competitive Exam Prep", "12th Standard", "Prepare for CUET, IPMAT, or university entrance tests."),
            ("Undergraduate Degree", "Years 1 - 3/4", "Complete Data Analytics, Statistics, or BBA Analytics."),
            ("BI & SQL Mastery", "Years 2 - 3", "Build interactive PowerBI/Tableau dashboards backed by SQL."),
            ("Industry Internship", "Final Year", "Deliver executive reporting and cohort analysis in an internship."),
            ("Career Launch", "Graduation+", "Start as Business / Data Analyst (₹6-16 LPA).")
        ]
    },
    {
        "slug": "business-analyst",
        "title": "Business Analyst",
        "category": "Business",
        "archetype": "Commerce & Finance",
        "package_lpa": "₹7 - ₹18 LPA",
        "cagr": "20% CAGR Growth",
        "summary": "Enterprise requirements modeling, workflow optimization & digital product strategy.",
        "core_skills": ["Agile", "BPMN", "Analytics", "SQL", "Communication"],
        "degrees": ["BBA / BBM", "B.Tech + MBA", "B.Com (Hons) Analytics"],
        "exams": ["CUET", "IPMAT", "CAT", "SET"],
        "min_12th": 60.0,
        "required_stream": ["MEC", "CEC", "MPC", "Humanities"],
        "roadmap_7_stages": [
            ("Aptitude Assessment", "10th Standard", "Develop communication, structured thinking, and commerce interest."),
            ("Stream Specialization", "11th - 12th Standard", "Choose MEC, CEC, or MPC."),
            ("Competitive Exam Prep", "12th Standard", "Target CUET, IPMAT (IIM), or state management tests."),
            ("Undergraduate Degree", "Years 1 - 3/4", "Study economics, operations, product workflows, and SQL."),
            ("Case Competitions", "Years 2 - 3", "Solve product/business cases and master Agile/BPMN documentation."),
            ("Corporate Internship", "Final Year", "Shadow PM/BA teams on live software or operations rollouts."),
            ("Career Launch", "Graduation+", "Step into Business Analyst or Associate PM roles (₹7-18 LPA).")
        ]
    },
    {
        "slug": "mechanical-engineer",
        "title": "Mechanical Engineer",
        "category": "Core Eng",
        "archetype": "Core Engineering",
        "package_lpa": "₹5 - ₹15 LPA",
        "cagr": "15% CAGR Growth",
        "summary": "Robotics, EV drivetrains, finite element analysis & automated CAD manufacturing.",
        "core_skills": ["SolidWorks", "Thermodynamics", "CAD", "FEA", "Python"],
        "degrees": ["B.Tech Mechanical Engineering", "B.Tech Mechatronics & Robotics", "M.Tech EV & Thermal Systems"],
        "exams": ["JEE Main & Advanced", "KREE", "BITSAT", "GATE"],
        "min_12th": 60.0,
        "required_stream": ["MPC", "Diploma"],
        "roadmap_7_stages": [
            ("Aptitude Assessment", "10th Standard", "Identify spatial reasoning and physics/mechanics curiosity."),
            ("Stream Specialization", "11th - 12th Standard", "Choose MPC or Mechanical Diploma."),
            ("Competitive Exam Prep", "12th Standard", "Prepare for JEE Main, BITSAT, KREE, and State CETs."),
            ("Undergraduate Degree", "Years 1 - 4", "Master Statics, Dynamics, Thermodynamics, and Materials."),
            ("CAD & Robotics Labs", "Years 2 - 3", "Build SolidWorks/ANSYS simulations and SAE Baja/Robotics projects."),
            ("Manufacturing Internship", "Years 3 - 4", "Intern in EV, aerospace, or industrial automation plants."),
            ("Career Launch", "Graduation+", "Join Design, EV, or Robotics Engineering roles (₹5-15 LPA).")
        ]
    },
    {
        "slug": "electronics-engineer",
        "title": "Electronics Engineer",
        "category": "Hardware",
        "archetype": "Core Engineering",
        "package_lpa": "₹6 - ₹18 LPA",
        "cagr": "29% CAGR Growth",
        "summary": "Semiconductor VLSI microchips, embedded IoT firmware & telecom RF systems.",
        "core_skills": ["Verilog", "VLSI", "Embedded C", "Digital Logic", "RTOS"],
        "degrees": ["B.Tech Electronics & Communication (ECE)", "M.Tech VLSI Design", "B.E. Electrical & Electronics"],
        "exams": ["JEE Main & Advanced", "KREE", "VITEEE", "GATE EC"],
        "min_12th": 65.0,
        "required_stream": ["MPC", "Diploma"],
        "roadmap_7_stages": [
            ("Aptitude Assessment", "10th Standard", "Build foundation in electricity, magnetism, and logic gates."),
            ("Stream Specialization", "11th - 12th Standard", "Choose MPC with Physics & Mathematics focus."),
            ("Competitive Exam Prep", "12th Standard", "Target JEE Main, BITSAT, KREE, and State CETs."),
            ("Undergraduate Degree", "Years 1 - 4", "Master Analog/Digital Circuits, Signals, and Microprocessors."),
            ("RTL & Embedded Projects", "Years 2 - 3", "Implement Verilog FPGA cores and STM32/ESP32 IoT devices."),
            ("Semiconductor Internship", "Years 3 - 4", "Target Qualcomm/TI/Intel internships or GATE EC prep."),
            ("Career Launch", "Graduation+", "Enter VLSI Design, Verification, or Embedded roles (₹6-18 LPA).")
        ]
    },
    {
        "slug": "civil-engineer",
        "title": "Civil Engineer",
        "category": "Core Eng",
        "archetype": "Core Engineering",
        "package_lpa": "₹5 - ₹14 LPA",
        "cagr": "14% CAGR Growth",
        "summary": "High-speed transit, sustainable green skyscrapers & smart municipal infrastructure.",
        "core_skills": ["AutoCAD", "Structural Eng", "GIS", "STAAD.Pro", "Project Management"],
        "degrees": ["B.Tech Civil Engineering", "B.Arch Architecture", "M.Tech Structural Engineering"],
        "exams": ["JEE Main", "NATA", "KREE", "GATE CE"],
        "min_12th": 58.0,
        "required_stream": ["MPC", "Diploma"],
        "roadmap_7_stages": [
            ("Aptitude Assessment", "10th Standard", "Develop geometry, drafting, and infrastructure interest."),
            ("Stream Specialization", "11th - 12th Standard", "Choose MPC or Civil Engineering Diploma."),
            ("Competitive Exam Prep", "12th Standard", "Clear JEE Main, NATA, or State CETs."),
            ("Undergraduate Degree", "Years 1 - 4", "Study Structural Mechanics, Geotech, Hydrology, and Surveying."),
            ("BIM & Design Software", "Years 2 - 3", "Master AutoCAD, Revit BIM, STAAD.Pro, and GIS mapping."),
            ("Site & Infrastructure Internship", "Years 3 - 4", "Gain field exposure with L&T/infrastructure firms."),
            ("Career Launch", "Graduation+", "Start as Structural, BIM, or Infrastructure Engineer (₹5-14 LPA).")
        ]
    },
    {
        "slug": "healthcare-professional",
        "title": "Healthcare Professional",
        "category": "Medical",
        "archetype": "Medical & Bio",
        "package_lpa": "₹8 - ₹30 LPA",
        "cagr": "22% CAGR Growth",
        "summary": "Clinical patient diagnosis, surgical therapeutics, pharmaceuticals & biomedical informatics.",
        "core_skills": ["Biology", "Diagnostics", "Patient Care", "Anatomy", "Bioinformatics"],
        "degrees": ["MBBS / BDS", "B.Pharm / Pharm.D", "B.Tech Biotechnology & Bioinformatics"],
        "exams": ["NEET UG", "AIIMS / INI-CET", "GPAT", "KREE Bio"],
        "min_12th": 65.0,
        "required_stream": ["BiPC"],
        "roadmap_7_stages": [
            ("Aptitude Assessment", "10th Standard", "Assess empathy, memory retention, and life-sciences passion."),
            ("Stream Specialization", "11th - 12th Standard", "Choose BiPC (Biology, Physics, Chemistry)."),
            ("Competitive Exam Prep", "12th Standard", "Prepare rigorously for NEET UG and state medical/biotech exams."),
            ("Medical / Bio Degree", "Years 1 - 4.5", "Complete MBBS, Pharm.D, or B.Tech Biotechnology."),
            ("Clinical & Lab Rotations", "Years 3 - 5", "Build diagnostic, clinical, or genomic research proficiency."),
            ("Internship / Residency", "Final Year", "Complete mandatory clinical internship or biotech R&D placement."),
            ("Career Launch", "Graduation+", "Practice Medicine, Clinical Research, or HealthTech (₹8-30 LPA).")
        ]
    },
    {
        "slug": "finance-professional",
        "title": "Finance Professional",
        "category": "Finance",
        "archetype": "Commerce & Finance",
        "package_lpa": "₹8 - ₹25 LPA",
        "cagr": "21% CAGR Growth",
        "summary": "Chartered accountancy, equity research, portfolio risk & corporate wealth management.",
        "core_skills": ["Financial Modeling", "Accounting", "Valuation", "Excel", "Statistics"],
        "degrees": ["B.Com (Hons) / BBA Finance", "CA (ICAI) / CFA", "MBA Finance"],
        "exams": ["CUET", "CA Foundation", "IPMAT", "CAT"],
        "min_12th": 60.0,
        "required_stream": ["MEC", "CEC", "MPC"],
        "roadmap_7_stages": [
            ("Aptitude Assessment", "10th Standard", "Build numerical speed and economic awareness."),
            ("Stream Specialization", "11th - 12th Standard", "Select MEC or CEC (Economics, Commerce, Accountancy)."),
            ("Entrance & Foundation", "12th Standard", "Prepare for CUET, CA Foundation, or IPMAT."),
            ("Undergraduate / CA Track", "Years 1 - 3", "Master financial statements, taxation, and corporate finance."),
            ("Modeling & Certifications", "Years 2 - 3", "Build DCF valuation models and attempt CFA Level I / FRM."),
            ("Articleship / IB Internship", "Final Year", "Gain hands-on audit, equity research, or FinTech experience."),
            ("Career Launch", "Graduation+", "Step into Investment Banking, CA, or Risk Finance (₹8-25 LPA).")
        ]
    }
]

for _dom in CAREER_DOMAINS:
    _dom.update(DOMAIN_ENRICHMENT.get(_dom["slug"], {}))

ACADEMIC_STREAMS = {
    "MPC": {
        "code": "MPC",
        "badge": "Engineering, Tech & Physical Sciences",
        "title": "MPC (Mathematics, Physics, Chemistry)",
        "description": "The primary pathway for aspiring engineers, technologists, data scientists, architects, and quantitative analysts.",
        "core_subjects": ["Mathematics", "Physics", "Chemistry", "English", "Optional: Computer Science"],
        "top_degrees": [
            "B.Tech Computer Science & Engineering (CSE)",
            "B.Tech Artificial Intelligence & Data Science",
            "B.Tech Electronics & Communication (ECE)",
            "B.Tech Mechanical / Civil / Aerospace",
            "B.Arch Architecture",
            "Integrated M.Sc. Mathematics / Physics"
        ],
        "entrance_exams": [
            "JEE Main & Advanced",
            "BITSAT",
            "KREE (Kalasalingam)",
            "State CETs (MHT-CET, KCET, WBJEE, EAPCET)",
            "VITEEE / SRMJEEE"
        ]
    },
    "BiPC": {
        "code": "BiPC",
        "badge": "Medicine, Healthcare & Life Sciences",
        "title": "BiPC (Biology, Physics, Chemistry)",
        "description": "Designed for future doctors, pharmacists, biotechnologists, clinical researchers, and bioinformatics specialists.",
        "core_subjects": ["Biology (Botany & Zoology)", "Physics", "Chemistry", "English", "Optional: Biotechnology / Psychology"],
        "top_degrees": [
            "MBBS / BDS / BAMS / BHMS",
            "B.Tech Biotechnology & Bioinformatics",
            "B.Pharm / Pharm.D",
            "B.Sc. Nursing & Allied Health Sciences",
            "B.Sc. Genetics & Microbiology"
        ],
        "entrance_exams": [
            "NEET UG",
            "AIIMS Paramedical / Nursing",
            "KREE Bio-Engineering",
            "CUET UG (Life Sciences)",
            "State Agri & Pharma CETs"
        ]
    },
    "MEC": {
        "code": "MEC",
        "badge": "Quantitative Commerce, Economics & FinTech",
        "title": "MEC (Mathematics, Economics, Commerce)",
        "description": "Combines mathematical rigor with economics and commerce for careers in FinTech, Data Analytics, CA, and Management.",
        "core_subjects": ["Mathematics", "Economics", "Commerce / Accountancy", "English", "Optional: Computer Applications"],
        "top_degrees": [
            "B.Com (Hons) / BBA Financial Analytics",
            "B.A. (Hons) Quantitative Economics",
            "Chartered Accountancy (CA) + B.Com",
            "Integrated BBA + MBA (IPM)",
            "BCA / B.Sc. Actuarial Science"
        ],
        "entrance_exams": [
            "CUET UG",
            "IPMAT (IIM Indore / Rohtak)",
            "CA Foundation (ICAI)",
            "SET (Symbiosis) / NPAT (NMIMS)",
            "CAT (Post-grad)"
        ]
    },
    "CEC": {
        "code": "CEC",
        "badge": "Business, Law, Accounting & Management",
        "title": "CEC (Civics, Economics, Commerce)",
        "description": "Ideal for corporate law, chartered accountancy, public policy, business administration, and enterprise operations.",
        "core_subjects": ["Civics / Political Science", "Economics", "Commerce / Accountancy", "English", "Optional: Business Studies"],
        "top_degrees": [
            "B.Com (Hons) / BBA Management",
            "BA LLB (5-Year Integrated Law)",
            "Company Secretary (CS) / CMA",
            "B.A. Public Policy & Governance",
            "Bachelor of Hotel & Hospitality Management"
        ],
        "entrance_exams": [
            "CLAT / AILET (Law)",
            "CUET UG",
            "CA / CS Foundation",
            "IPMAT / JIPMAT",
            "NCHMCT JEE"
        ]
    },
    "Humanities": {
        "code": "Humanities",
        "badge": "Design, Psychology, Media & Civil Services",
        "title": "Humanities & Liberal Arts",
        "description": "Broad multidisciplinary track leading to UX Design, Psychology, Journalism, Law, Public Administration, and Policy.",
        "core_subjects": ["History / Sociology", "Psychology", "Political Science", "Economics", "English"],
        "top_degrees": [
            "B.Des (UX / Interaction Design)",
            "B.A. (Hons) Psychology / Sociology",
            "BA LLB / BBA LLB",
            "Bachelor of Journalism & Mass Communication"
        ],
        "entrance_exams": ["UCEED / NID DAT", "CUET UG", "CLAT", "TISS BAT"]
    },
    "Diploma": {
        "code": "Diploma",
        "badge": "Polytechnic & Applied Engineering",
        "title": "Polytechnic Diploma (After 10th)",
        "description": "3-year hands-on engineering diploma with direct Lateral Entry (ECET) into 2nd year B.Tech programs.",
        "core_subjects": ["Engineering Drawing", "Applied Mathematics", "Workshop & Lab Practice", "Core Branch Subjects"],
        "top_degrees": [
            "Diploma in Computer / AI Engineering",
            "Diploma in Electronics / Mechanical / Civil",
            "Lateral Entry B.Tech (2nd Year Direct)"
        ],
        "entrance_exams": ["POLYCET", "State Polytechnic Entrance", "ECET (Lateral Entry to B.Tech)"]
    },
    "Vocational": {
        "code": "Vocational",
        "badge": "Skill-First & Industry Apprenticeships",
        "title": "Vocational & Skill Certification Track",
        "description": "Job-ready technical trades, cloud support, CAD drafting, and healthcare technician pathways.",
        "core_subjects": ["Applied IT / Web Tools", "Digital Literacy", "Industry Apprenticeship", "Soft Skills"],
        "top_degrees": [
            "B.Voc (Bachelor of Vocation) in Software / Healthcare",
            "ITI + NSDC Skill Certification",
            "Associate Technical Certificates"
        ],
        "entrance_exams": ["NSDC Skill Assessment", "AITT", "University B.Voc Admission"]
    }
}

COURSES_SEED = [
  {
    "slug": "ml-scikit-learn",
    "title": "Machine Learning & Scikit-Learn Specialization",
    "provider": "DeepLearning.AI / Coursera",
    "domain": "AI & Data",
    "level": "Intermediate",
    "duration": "8 Weeks",
    "skills": ["Python", "Scikit-learn", "Linear Algebra"],
    "career_slug": "ai-ml-engineer",
    "url": "https://www.coursera.org/specializations/machine-learning-introduction"
  },
  {
    "slug": "pytorch-llm-systems",
    "title": "Deep Learning, PyTorch & LLM Engineering",
    "provider": "Hugging Face / DeepLearning.AI",
    "domain": "AI & Data",
    "level": "Advanced",
    "duration": "10 Weeks",
    "skills": ["Python", "PyTorch", "LLMs"],
    "career_slug": "ai-ml-engineer",
    "url": "https://huggingface.co/learn"
  },
  {
    "slug": "iitm-data-science",
    "title": "Statistical Modeling & SQL for Data Science",
    "provider": "IIT Madras NPTEL / Google",
    "domain": "AI & Data",
    "level": "Beginner - Intermediate",
    "duration": "10 Weeks",
    "skills": ["SQL", "Statistics", "Scikit-learn"],
    "career_slug": "data-scientist",
    "url": "https://nptel.ac.in/"
  },
  {
    "slug": "fullstack-ts-fastapi",
    "title": "Full-Stack TypeScript, React & FastAPI Engineering",
    "provider": "Full Stack Open / FastAPI",
    "domain": "Tech & Eng",
    "level": "Intermediate",
    "duration": "12 Weeks",
    "skills": ["Algorithms", "TypeScript", "System Design"],
    "career_slug": "software-developer",
    "url": "https://fullstackopen.com/"
  },
  {
    "slug": "cloud-k8s-terraform",
    "title": "AWS Cloud, Docker, Kubernetes & Terraform",
    "provider": "AWS Skill Builder & CNCF",
    "domain": "Cloud",
    "level": "Intermediate",
    "duration": "10 Weeks",
    "skills": ["Docker", "Kubernetes", "Terraform"],
    "career_slug": "cloud-engineer",
    "url": "https://explore.skillbuilder.aws/"
  },
  {
    "slug": "cybersecurity-soc-defense",
    "title": "Network Security, SIEM & Ethical Hacking Foundations",
    "provider": "CompTIA / TryHackMe",
    "domain": "Security",
    "level": "Intermediate",
    "duration": "8 Weeks",
    "skills": ["Network Sec", "SIEM", "Cryptography"],
    "career_slug": "cybersecurity-specialist",
    "url": "https://tryhackme.com/"
  },
  {
    "slug": "bi-powerbi-tableau",
    "title": "Data Analytics with PowerBI, SQL & Tableau",
    "provider": "Microsoft / Google",
    "domain": "Analytics",
    "level": "Beginner",
    "duration": "8 Weeks",
    "skills": ["PowerBI", "SQL", "Tableau"],
    "career_slug": "data-analyst",
    "url": "https://learn.microsoft.com/"
  },
  {
    "slug": "agile-business-analysis",
    "title": "Enterprise Business Analysis, Agile & BPMN",
    "provider": "IIBA / Coursera",
    "domain": "Business",
    "level": "Beginner - Intermediate",
    "duration": "6 Weeks",
    "skills": ["Agile", "BPMN", "Analytics"],
    "career_slug": "business-analyst",
    "url": "https://www.coursera.org/"
  },
  {
    "slug": "cad-ev-mechanics",
    "title": "SolidWorks CAD, Thermodynamics & EV Drivetrains",
    "provider": "NPTEL IIT Madras",
    "domain": "Core Eng",
    "level": "Intermediate",
    "duration": "12 Weeks",
    "skills": ["SolidWorks", "Thermodynamics", "CAD"],
    "career_slug": "mechanical-engineer",
    "url": "https://nptel.ac.in/"
  },
  {
    "slug": "vlsi-verilog-embedded",
    "title": "Semiconductor VLSI, Verilog & Embedded C",
    "provider": "NPTEL IIT Bombay",
    "domain": "Hardware",
    "level": "Intermediate",
    "duration": "12 Weeks",
    "skills": ["Verilog", "VLSI", "Embedded C"],
    "career_slug": "electronics-engineer",
    "url": "https://nptel.ac.in/"
  },
  {
    "slug": "autocad-gis-civil",
    "title": "Structural Engineering, AutoCAD & GIS Mapping",
    "provider": "NPTEL / Autodesk",
    "domain": "Core Eng",
    "level": "Intermediate",
    "duration": "10 Weeks",
    "skills": ["AutoCAD", "Structural Eng", "GIS"],
    "career_slug": "civil-engineer",
    "url": "https://nptel.ac.in/"
  },
  {
    "slug": "genomics-clinical-bio",
    "title": "Clinical Diagnostics, Genetics & Bioinformatics",
    "provider": "NPTEL / Coursera",
    "domain": "Medical",
    "level": "Intermediate",
    "duration": "8 Weeks",
    "skills": ["Biology", "Diagnostics", "Patient Care"],
    "career_slug": "healthcare-professional",
    "url": "https://nptel.ac.in/"
  },
  {
    "slug": "financial-modeling-valuation",
    "title": "Corporate Finance, Accounting & DCF Valuation",
    "provider": "CFA Institute / NISM",
    "domain": "Finance",
    "level": "Intermediate",
    "duration": "8 Weeks",
    "skills": ["Financial Modeling", "Accounting", "Valuation"],
    "career_slug": "finance-professional",
    "url": "https://www.nism.ac.in/"
  }
]
