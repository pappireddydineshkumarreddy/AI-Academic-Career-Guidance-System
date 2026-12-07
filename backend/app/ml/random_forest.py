import json
from pathlib import Path
import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from ..config import get_settings
from ..data.careers_and_courses import CAREER_DOMAINS

ARTIFACT_DIR = Path(__file__).resolve().parent / "artifacts"
STREAM_MAP = {"MPC": 0, "BiPC": 1, "MEC": 2, "CEC": 3, "Humanities": 4, "Diploma": 5, "Vocational": 6}
CAREER_SLUGS = [c["slug"] for c in CAREER_DOMAINS]
CAREER_BY_SLUG = {c["slug"]: c for c in CAREER_DOMAINS}

FEATURE_NAMES = [
    "tenth_marks",
    "twelfth_marks",
    "stream_code",
    "math_score",
    "physics_score",
    "chemistry_score",
    "biology_score",
    "cs_score",
    "problem_solving",
    "int_ai",
    "int_data",
    "int_software",
    "int_cloud",
    "int_security",
    "int_analytics",
    "int_business",
    "int_mechanical",
    "int_electronics",
    "int_civil",
    "int_healthcare",
    "int_finance",
]

# Archetype feature centroids for reproducible 4,800-sample balanced training data
CENTROIDS = {
    "ai-ml-engineer": dict(stream=0, tenth=88, twelfth=90, math=92, phy=85, chem=80, bio=50, cs=94, ps=9.0, int_idx=0),
    "data-scientist": dict(stream=0, tenth=86, twelfth=87, math=90, phy=78, chem=76, bio=55, cs=86, ps=8.5, int_idx=1),
    "software-developer": dict(stream=0, tenth=83, twelfth=84, math=84, phy=76, chem=74, bio=50, cs=92, ps=8.6, int_idx=2),
    "cloud-engineer": dict(stream=0, tenth=80, twelfth=81, math=79, phy=75, chem=72, bio=50, cs=88, ps=8.0, int_idx=3),
    "cybersecurity-specialist": dict(stream=0, tenth=81, twelfth=82, math=80, phy=74, chem=72, bio=48, cs=89, ps=8.4, int_idx=4),
    "data-analyst": dict(stream=2, tenth=80, twelfth=82, math=82, phy=62, chem=60, bio=50, cs=76, ps=7.6, int_idx=5),
    "business-analyst": dict(stream=2, tenth=79, twelfth=81, math=75, phy=60, chem=58, bio=52, cs=70, ps=7.5, int_idx=6),
    "mechanical-engineer": dict(stream=0, tenth=78, twelfth=80, math=82, phy=88, chem=78, bio=48, cs=66, ps=7.8, int_idx=7),
    "electronics-engineer": dict(stream=0, tenth=82, twelfth=84, math=85, phy=89, chem=76, bio=48, cs=80, ps=8.2, int_idx=8),
    "civil-engineer": dict(stream=0, tenth=76, twelfth=77, math=78, phy=84, chem=76, bio=50, cs=60, ps=7.2, int_idx=9),
    "healthcare-professional": dict(stream=1, tenth=86, twelfth=88, math=62, phy=80, chem=87, bio=94, cs=55, ps=8.0, int_idx=10),
    "finance-professional": dict(stream=3, tenth=82, twelfth=85, math=84, phy=55, chem=55, bio=48, cs=64, ps=7.8, int_idx=11),
}


def generate_balanced_dataset(samples_per_class: int = 400, seed: int = 42):
    """Generates 4,800 reproducible student aptitude profiles (400 x 12 career tracks)."""
    rng = np.random.default_rng(seed)
    X_rows = []
    y_rows = []

    for slug in CAREER_SLUGS:
        c = CENTROIDS[slug]
        for _ in range(samples_per_class):
            interests = rng.uniform(1.8, 6.8, size=12)
            interests[c["int_idx"]] = rng.uniform(6.8, 10.0)
            # Realistic cross-domain secondary interests & noise
            if rng.random() < 0.16:
                interests[int(rng.integers(0, 12))] = rng.uniform(6.2, 8.8)
            interests = np.clip(interests, 1.0, 10.0)

            stream_code = c["stream"]
            if rng.random() < 0.18:
                stream_code = int(rng.integers(0, 6))

            row = [
                float(np.clip(rng.normal(c["tenth"], 8.5), 45, 99.5)),
                float(np.clip(rng.normal(c["twelfth"], 9.0), 45, 99.5)),
                float(stream_code),
                float(np.clip(rng.normal(c["math"], 10.5), 35, 100)),
                float(np.clip(rng.normal(c["phy"], 11.0), 35, 100)),
                float(np.clip(rng.normal(c["chem"], 11.0), 35, 100)),
                float(np.clip(rng.normal(c["bio"], 11.5), 35, 100)),
                float(np.clip(rng.normal(c["cs"], 11.0), 35, 100)),
                float(np.clip(rng.normal(c["ps"], 1.4), 1, 10)),
                *[float(v) for v in interests],
            ]
            X_rows.append(row)
            y_rows.append(slug)

    return np.array(X_rows, dtype=np.float64), np.array(y_rows)


def train_and_evaluate(force: bool = False):
    settings = get_settings()
    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
    model_path = ARTIFACT_DIR / f"career_rf_{settings.MODEL_VERSION}.joblib"
    meta_path = ARTIFACT_DIR / f"career_rf_{settings.MODEL_VERSION}.json"

    if model_path.exists() and meta_path.exists() and not force:
        pipeline = joblib.load(model_path)
        metadata = json.loads(meta_path.read_text(encoding="utf-8"))
        return pipeline, metadata

    X, y = generate_balanced_dataset(samples_per_class=400, seed=42)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    pipeline = Pipeline(
        [
            ("scaler", StandardScaler()),
            (
                "rf",
                RandomForestClassifier(
                    n_estimators=200,
                    max_depth=18,
                    min_samples_leaf=2,
                    random_state=42,
                    class_weight="balanced",
                    n_jobs=1,
                ),
            ),
        ]
    )
    pipeline.fit(X_train, y_train)

    y_pred = pipeline.predict(X_test)
    test_acc = float(accuracy_score(y_test, y_pred))
    macro_prec = float(precision_score(y_test, y_pred, average="macro"))
    macro_rec = float(recall_score(y_test, y_pred, average="macro"))
    macro_f1 = float(f1_score(y_test, y_pred, average="macro"))
    cm = confusion_matrix(y_test, y_pred, labels=list(pipeline.classes_)).tolist()
    cls_report = classification_report(y_test, y_pred, output_dict=True, zero_division=0)

    per_class_metrics = {
        str(cls): {
            "precision": round(float(cls_report[cls]["precision"]) * 100, 2),
            "recall": round(float(cls_report[cls]["recall"]) * 100, 2),
            "f1_score": round(float(cls_report[cls]["f1-score"]) * 100, 2),
            "support": int(cls_report[cls]["support"]),
        }
        for cls in pipeline.classes_
    }

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(pipeline, X, y, cv=cv, scoring="accuracy", n_jobs=1)

    metadata = {
        "model_version": settings.MODEL_VERSION,
        "classifier": "Scikit-Learn RandomForestClassifier (n_estimators=200)",
        "training_samples": int(len(X)),
        "train_split_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "feature_count": len(FEATURE_NAMES),
        "test_accuracy": round(test_acc * 100, 2),
        "macro_precision": round(macro_prec * 100, 2),
        "macro_recall": round(macro_rec * 100, 2),
        "macro_f1": round(macro_f1 * 100, 2),
        "cv_5fold_accuracy": round(float(np.mean(cv_scores)) * 100, 2),
        "classes": [str(c) for c in pipeline.classes_],
        "per_class_metrics": per_class_metrics,
        "confusion_matrix": cm,
        "dataset_limitations": (
            "Trained on 4,800 synthetic balanced aptitude records calibrated around Indian academic streams (MPC/BiPC/MEC/CEC). "
            "Predictions reflect statistical pattern similarity and should be combined with counselor review."
        ),
    }

    joblib.dump(pipeline, model_path)
    meta_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    return pipeline, metadata


_cached_bundle = None


def get_model_bundle():
    global _cached_bundle
    if _cached_bundle is None:
        _cached_bundle = train_and_evaluate(force=False)
    return _cached_bundle


_STREAM_ALIASES: dict[str, tuple[str, int, bool]] = {
    "mpc": ("MPC", 0, True),
    "pcm": ("MPC", 0, True),
    "mpc (mathematics, physics, chemistry)": ("MPC", 0, True),
    "bipc": ("BiPC", 1, True),
    "pcb": ("BiPC", 1, True),
    "bipc (biology, physics, chemistry)": ("BiPC", 1, True),
    "mec": ("MEC", 2, True),
    "commerce": ("MEC", 2, True),
    "mec (mathematics, economics, commerce)": ("MEC", 2, True),
    "cec": ("CEC", 3, True),
    "cec (civics, economics, commerce)": ("CEC", 3, True),
    "arts": ("Humanities", 4, False),
    "humanities": ("Humanities", 4, False),
    "humanities & liberal arts": ("Humanities", 4, False),
    "diploma": ("Diploma", 5, False),
    "polytechnic": ("Diploma", 5, False),
    "polytechnic diploma (after 10th)": ("Diploma", 5, False),
    "vocational": ("Vocational", 6, False),
    "vocational & skill certification track": ("Vocational", 6, False),
}


def normalize_stream(raw_stream: str, biology_score: float = 0.0, math_score: float = 0.0) -> tuple[str, float, bool, str]:
    raw_clean = (raw_stream or "").strip()
    key = raw_clean.lower()
    if key == "pcmb":
        if biology_score > math_score:
            return ("BiPC", 1.0, True, "PCMB dual-science profile mapped with Biology lead; also eligible for MPC engineering tracks.")
        return ("MPC", 0.0, True, "PCMB dual-science profile mapped with Mathematics lead; also eligible for BiPC health tracks.")
    if key in _STREAM_ALIASES:
        canonical, code, supported = _STREAM_ALIASES[key]
        note = ""
        if not supported:
            note = (
                f"Model training limitation: Random Forest rf-v2.1 lacks dedicated synthetic centroids for {canonical} tracks "
                "(calibrated primarily on MPC/BiPC/MEC/CEC). Treat career rankings as exploratory."
            )
        return canonical, float(code), supported, note
    return (
        "Unknown",
        2.5,
        False,
        f"Unrecognized stream '{raw_clean or 'N/A'}': cannot infer valid MPC/BiPC/MEC/CEC eligibility. Confirm subject prerequisites on official portals.",
    )


def build_feature_vector(payload: dict) -> np.ndarray:
    _, stream_code, _, _ = normalize_stream(
        str(payload.get("stream", "")),
        float(payload.get("biology_score", 0.0)),
        float(payload.get("math_score", 0.0)),
    )
    raw_interests = [str(x).lower() for x in payload.get("interests", [])]
    interest_ratings = payload.get("interest_ratings", {}) or {}

    def rating_for(key: str, keywords: tuple[str, ...], default: float = 4.5) -> float:
        if key in interest_ratings:
            return float(np.clip(float(interest_ratings[key]), 1.0, 10.0))
        if any(any(kw in item for kw in keywords) for item in raw_interests):
            return 8.8
        return default

    def _num(key: str, neutral: float, lo: float, hi: float) -> float:
        raw = payload.get(key)
        if raw is None or raw == "":
            return neutral
        return float(np.clip(float(raw), lo, hi))

    vec = [
        _num("tenth_marks", 65.0, 35, 100),
        _num("twelfth_marks", _num("tenth_marks", 65.0, 35, 100), 35, 100),
        float(stream_code),
        _num("math_score", 55.0, 0, 100),
        _num("physics_score", 55.0, 0, 100),
        _num("chemistry_score", 55.0, 0, 100),
        _num("biology_score", 55.0, 0, 100),
        _num("cs_score", 55.0, 0, 100),
        _num("problem_solving", 5.5, 1, 10),
        rating_for("ai", ("ai", "ml", "machine learning", "deep learning")),
        rating_for("data", ("data science", "statistics", "data")),
        rating_for("software", ("software", "coding", "web", "programming")),
        rating_for("cloud", ("cloud", "devops", "aws", "kubernetes")),
        rating_for("security", ("security", "cyber", "hacking")),
        rating_for("analytics", ("analytics", "powerbi", "tableau")),
        rating_for("business", ("business", "management", "product", "strategy")),
        rating_for("mechanical", ("mechanical", "robotics", "ev", "cad")),
        rating_for("electronics", ("electronics", "vlsi", "embedded", "hardware")),
        rating_for("civil", ("civil", "architecture", "construction")),
        rating_for("healthcare", ("healthcare", "medical", "biology", "medicine")),
        rating_for("finance", ("finance", "accounting", "banking", "investing")),
    ]
    return np.array([vec], dtype=np.float64)


def predict_careers(payload: dict) -> dict:
    pipeline, metadata = get_model_bundle()
    X_vec = build_feature_vector(payload)
    probs = pipeline.predict_proba(X_vec)[0]
    classes = list(pipeline.classes_)

    user_skills = {s.strip().lower() for s in payload.get("skills", []) if str(s).strip()}
    grade_level = str(payload.get("grade_level", "12th")).strip() or "12th"
    is_class10 = grade_level.lower() == "10th"
    tenth_marks = float(payload.get("tenth_marks") or 65.0)
    raw_12 = payload.get("twelfth_marks")
    twelfth_marks = float(raw_12 if raw_12 is not None and raw_12 != "" else tenth_marks)
    eval_marks = tenth_marks if is_class10 else twelfth_marks
    raw_stream = str(payload.get("stream", "")).strip() or "Unknown"
    canonical_stream, _, stream_supported, stream_limitation_note = normalize_stream(
        raw_stream,
        float(payload.get("biology_score") or 0.0),
        float(payload.get("math_score") or 0.0),
    )
    is_pcmb = raw_stream.strip().lower() == "pcmb"

    ranked = []
    prob_map = {}
    for slug, p in zip(classes, probs):
        pct = round(float(p) * 100, 2)
        prob_map[slug] = pct
        domain = CAREER_BY_SLUG[slug]
        matched = [s for s in domain["core_skills"] if any(s.lower() in u or u in s.lower() for u in user_skills)]
        missing = [s for s in domain["core_skills"] if s not in matched]

        req_streams = domain["required_stream"]
        min_req = domain["min_12th"]
        stream_ok = (canonical_stream in req_streams) or (is_pcmb and bool({"MPC", "BiPC"} & set(req_streams)))

        if canonical_stream == "Unknown":
            eligible = False
            eligibility_status = "uncertain"
            eligibility_note = (
                f"Uncertain eligibility: unrecognized stream '{raw_stream}'. Verify subject prerequisites on official admissions portals."
            )
        elif is_class10:
            if not stream_ok:
                eligible = False
                eligibility_status = "uncertain"
                eligibility_note = (
                    f"Exploratory Class 10 view: entering this track after 12th requires selecting {', '.join(req_streams)} in Class 11–12."
                )
            elif eval_marks >= min_req:
                eligible = True
                eligibility_status = "probable"
                eligibility_note = (
                    f"Class 10 exploratory fit ({eval_marks:.1f}%): maintain >= {min_req}% across Class 11–12 in {', '.join(req_streams)}."
                )
            else:
                eligible = False
                eligibility_status = "uncertain"
                eligibility_note = (
                    f"Exploratory Class 10 option ({eval_marks:.1f}%): requires choosing {', '.join(req_streams)} and targeting >= {min_req}% in Class 12."
                )
        elif not stream_ok:
            eligible = False
            eligibility_status = "ineligible"
            eligibility_note = (
                f"Ineligible via {raw_stream}: this track typically requires {', '.join(req_streams)} in Class 11–12."
            )
        elif twelfth_marks >= min_req + 3:
            eligible = True
            eligibility_status = "eligible"
            eligibility_note = (
                f"Meets baseline via {raw_stream} ({twelfth_marks:.1f}% >= {min_req}% guideline; final admission depends on entrance cutoffs)."
            )
        elif twelfth_marks >= min_req:
            eligible = True
            eligibility_status = "probable"
            eligibility_note = (
                f"Probable baseline via {raw_stream} ({twelfth_marks:.1f}% is near {min_req}% cutoff; confirm institute reservation/round norms)."
            )
        elif twelfth_marks >= min_req - 5:
            eligible = False
            eligibility_status = "uncertain"
            eligibility_note = (
                f"Uncertain / borderline marks via {raw_stream} ({twelfth_marks:.1f}% vs typical {min_req}% cutoff); consider category norms, CUET, or bridge options."
            )
        else:
            eligible = False
            eligibility_status = "ineligible"
            eligibility_note = (
                f"Below typical {min_req}% cutoff via {raw_stream} (current: {twelfth_marks:.1f}%); explore foundation bridge, diploma, or skill tracks."
            )

        is_meaningful_match = pct >= 1.0
        match_tier = (
            "strong"
            if pct >= 45.0
            else "moderate"
            if pct >= 15.0
            else "low"
            if is_meaningful_match
            else "exploratory_low"
        )
        if not is_meaningful_match:
            eligibility_note = (
                f"Low similarity ({pct}%): displayed only as distant comparison context — check Rank #1–#2 or Career Comparison. "
                + eligibility_note
            )

        ranked.append(
            {
                "slug": slug,
                "title": domain["title"],
                "category": domain["category"],
                "archetype": domain["archetype"],
                "confidence_pct": pct,
                "is_meaningful_match": is_meaningful_match,
                "match_tier": match_tier,
                "package_lpa": domain["package_lpa"],
                "cagr": domain["cagr"],
                "summary": domain["summary"],
                "matched_skills": matched,
                "missing_skills": missing,
                "degrees": domain["degrees"],
                "exams": domain["exams"],
                "eligible": eligible,
                "eligibility_status": eligibility_status,
                "eligibility_note": eligibility_note,
            }
        )

    ranked.sort(key=lambda r: r["confidence_pct"], reverse=True)
    top3 = ranked[:3]
    top1_conf = top3[0]["confidence_pct"]
    top2_conf = top3[1]["confidence_pct"] if len(top3) > 1 else 0.0
    spread = round(top1_conf - top2_conf, 2)
    all_ineligible = all(not r["eligible"] for r in top3)

    if all_ineligible or (not is_class10 and eval_marks < 60.0):
        confidence_tier = "low_uncertain_fit"
    elif top1_conf >= 45.0:
        confidence_tier = "high_pattern_fit"
    elif top1_conf >= 25.0:
        confidence_tier = "moderate_pattern_fit"
    else:
        confidence_tier = "low_uncertain_fit"

    uncertainty_parts: list[str] = []
    if is_class10:
        uncertainty_parts.append(
            f"Class 10 exploratory guidance (10th: {eval_marks:.1f}%): use these rankings to compare Class 11–12 streams (MPC/BiPC/MEC/Arts), not as final eligibility outcomes."
        )
    if stream_limitation_note:
        uncertainty_parts.append(stream_limitation_note)
    if all_ineligible or (not is_class10 and eval_marks < 60.0):
        uncertainty_parts.append(
            f"Academic eligibility notice ({eval_marks:.1f}%): standard >=60%–75% degree cutoffs may not be met. "
            "Focus on accessible state AICTE/CUET 45%–50% thresholds, BCA/B.Sc IT, Polytechnic Diploma, or board improvement options."
        )
    if top1_conf < 25.0 or spread < 4.0:
        uncertainty_parts.append(
            f"Low confidence separation (#1 at {top1_conf}% vs #2 at {top2_conf}%): profile signals span multiple tracks or use neutral ratings. "
            "Compare Plan-B alternatives and consult the AI Counselor rather than treating Rank #1 as definitive."
        )
    uncertainty_warning = " ".join(uncertainty_parts)

    readiness = round(
        min(
            98.0,
            max(
                42.0,
                twelfth_marks * 0.42
                + float(payload.get("problem_solving", 8.0)) * 3.2
                + min(len(user_skills), 6) * 2.5
                + top1_conf * 0.25,
            ),
        ),
        1,
    )

    return {
        "model_metadata": metadata,
        "predicted_career": top3[0]["title"],
        "predicted_slug": top3[0]["slug"],
        "readiness_score": readiness,
        "stream_normalized": canonical_stream,
        "stream_supported": stream_supported,
        "stream_limitation": stream_limitation_note,
        "confidence_tier": confidence_tier,
        "uncertainty_warning": uncertainty_warning,
        "model_honesty_disclosure": (
            "Random Forest confidence reflects statistical pattern similarity against 4,800 synthetic student profiles "
            "(not real-world admission odds, exam cutoff percentiles, or guaranteed job outcomes)."
        ),
        "top_recommendations": top3,
        "all_ranked": ranked,
        "probabilities": prob_map,
    }
