"""Matching: the code verdicts, the Matching Agent's project score, the S_cv ranking and the check
of the agent's quotes (US-6.3 AC-4, AC-5, AC-12; Story refresh CONTEXT D42).

A `cv_jd_ranking` item holds one JD, the candidates for it and the rankings of 2–3 human raters
(best first), in its `pairs` file:

    {"jd": {"position_group": "BACKEND", "requirements": {…JdRequirements…}},
     "weights": {"scv_weight_must_have": 0.4, …},
     "ref_date": "2026-11-30",
     "candidates": [{"id": "cv-001", "student": {"major": "Công nghệ thông tin", "gpa4": 3.2},
                     "profile_masked": {…}, "masked_text": "…" | null,
                     "labels": {"skills": {"Java": "MET", "Docker": "PARTIAL"},
                                "project_score": 3},
                     "genuine_quotes": ["…"], "fabricated_quotes": ["…"]}],
     "rankings": {"rater-1": ["cv-003", "cv-001"], "rater-2": […]}}

`ref_date` is `intake_end` of the campaign; `student` is the school record (`core.students`).
`labels` (an expert's verdict per JD skill, and the project score 0–4) and the quotes are
optional.

Each pair goes through the backend's own `judgePair` (hard filter, then the verdicts of skills,
education and language) over the taxonomy built from the dataset's skill catalogue, through the
bridge; nothing of it is rewritten here. An eligible pair then gets the agent's own prompt,
rendered with MatchingAgent, and the answer is checked as MatchCompletion checks it. The AI
ranking orders candidates by S_cv from the TypeScript `pairScv` of US-3.1 (AD-2): the LLM
supplies only the project score. Only `profile_masked` and `masked_text` reach the prompt (BR-03,
AC-12).

A candidate the hard filter rejects is not sent to the agent, as in a run, and ranks below every
eligible one. A candidate the agent gave no answer for is left out of the AI ranking and of every
human ranking of that JD, so the correlations compare the same items; the report counts both.
"""

import importlib.util
import sys
from collections import Counter
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from itertools import combinations
from pathlib import Path
from typing import Any

from app.agents.matching import MatchingAgent
from app.agents.matching.agent import AGENT, CheckedMatchAssessment
from app.agents.matching.evidence import check_evidence, evidence_source
from app.agents.matching.source import CvRow, JdRow, PairRow
from app.llm.client import LLMClient
from app.llm.effort import EFFORT_BY_AGENT
from app.prompts.registry import PromptRegistry

from .common import Failures
from .dataset import Dataset, DatasetError
from .domain_bridge import DomainBridge
from .metrics import accuracy, mean, mean_absolute_error, ndcg_at_k, spearman, weighted_kappa
from .support import SYNTHETIC_JOB

DEFAULT_KS = (3, 5, 10)
CODE_CRITERIA = ("must_have", "nice_to_have", "education", "language")
SKILL_GROUPS = ("must_have", "nice_to_have")
VERDICTS = ("NOT_MET", "PARTIAL", "MET")
"""The three levels of a skill verdict, in order, for kappa."""
MATCH_KINDS = ("EXACT", "IMPLIED", "FAMILY", "NONE")
PROJECT_SCORES = 5
"""The project score runs 0–4."""
INELIGIBLE_SCV = -1
"""Below any S_cv × 100 (0–10 000): a candidate the hard filter rejects ranks last."""
US32_SUPPORT = (
    Path(__file__).resolve().parents[1] / "tests" / "agents" / "matching" / "matching_support.py"
)


@dataclass(frozen=True)
class EvidenceCase:
    quote: str
    source: str
    """The CV text the quote is looked for in, as `evidence_source` builds it."""
    genuine: bool


def evidence_rates(cases: Sequence[EvidenceCase]) -> dict[str, Any]:
    """AC-5: the share of fabricated quotes the check rejects (the verdict would drop to NOT_MET)
    and the share of genuine ones it rejects by mistake, at the RapidFuzz threshold of US-3.2."""
    rejected = {True: 0, False: 0}
    totals = {True: 0, False: 0}
    for case in cases:
        [check] = check_evidence([case.quote], case.source)
        totals[case.genuine] += 1
        rejected[case.genuine] += not check.matched
    return {
        "fabricated": totals[False],
        "fabricated_demoted_rate": _rate(rejected[False], totals[False]),
        "genuine": totals[True],
        "genuine_wrongly_demoted_rate": _rate(rejected[True], totals[True]),
    }


def _rate(count: int, total: int) -> float | None:
    return count / total if total else None


def us32_evidence_cases() -> list[EvidenceCase]:
    """The genuine and fabricated quotes of the US-3.2 tests, reused as AC-5 asks (one set, not
    two). Empty when the tests directory is not there, e.g. in an image without tests."""
    if not US32_SUPPORT.is_file():
        return []
    directory = str(US32_SUPPORT.parent)
    sys.path.insert(0, directory)
    try:
        spec = importlib.util.spec_from_file_location("matching_support_for_evals", US32_SUPPORT)
        assert spec and spec.loader
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
    finally:
        sys.path.remove(directory)
    source = evidence_source(module.MASKED_TEXT, module.PROFILE)
    return [
        EvidenceCase(module.TRUE_QUOTE, source, genuine=True),
        EvidenceCase(module.FABRICATED_QUOTE, source, genuine=False),
    ]


@dataclass(frozen=True)
class SkillVerdictRow:
    """One JD skill of one pair: the verdict code gave, how it matched, and the expert's."""

    match_kind: str
    code: str
    label: str


def skill_verdict_metrics(rows: Sequence[SkillVerdictRow]) -> dict[str, Any]:
    """Story refresh (D42): the code's skill verdicts against the expert's, overall and by match
    kind, so the report shows whether implied and family matches (US-2.7) help or mislead."""

    def judge(subset: Sequence[SkillVerdictRow]) -> dict[str, Any]:
        code = [VERDICTS.index(row.code) for row in subset]
        label = [VERDICTS.index(row.label) for row in subset]
        return {
            "compared": len(subset),
            "accuracy": accuracy(code, label),
            "kappa": weighted_kappa(code, label, len(VERDICTS), weights="none"),
        }

    confusion = Counter((row.code, row.label) for row in rows)
    return {
        **judge(rows),
        "by_match_kind": {
            kind: judge([row for row in rows if row.match_kind == kind])
            for kind in MATCH_KINDS
            if any(row.match_kind == kind for row in rows)
        },
        "confusion": {
            code: {label: confusion[(code, label)] for label in VERDICTS} for code in VERDICTS
        },
    }


def project_score_metrics(pairs: Sequence[tuple[int, int]]) -> dict[str, Any]:
    """Story refresh (D42): the agent's project score against the expert's, both 0–4."""
    ai = [score for score, _ in pairs]
    label = [score for _, score in pairs]
    return {
        "compared": len(pairs),
        "mae": mean_absolute_error(ai, label),
        "weighted_kappa": weighted_kappa(ai, label, PROJECT_SCORES),
    }


@dataclass
class _Scored:
    id: str
    scv_x100: int
    eligible: bool


@dataclass
class _Labels:
    skills: list[SkillVerdictRow]
    project_scores: list[tuple[int, int]]
    unjudged: int
    """Labelled candidates the hard filter rejected: code gave no skill verdicts."""


async def evaluate_matching(
    dataset: Dataset,
    *,
    llm: LLMClient,
    prompts: PromptRegistry,
    bridge: DomainBridge,
    ks: Sequence[int] = DEFAULT_KS,
    extra_evidence: Sequence[EvidenceCase] = (),
) -> dict[str, Any]:
    check_matching_items(dataset)
    items = dataset.of_kind("cv_jd_ranking")
    agent = MatchingAgent(sources=None, prompts=prompts, batches=None)  # type: ignore[arg-type]
    prompt_version = prompts.active_version(AGENT)
    catalogue = dataset.catalogue()
    failures = Failures()
    jds = []
    quote_stats = {"quotes": 0, "unmatched": 0, "scored_pairs": 0, "pairs_with_unmatched": 0}
    labels = _Labels([], [], 0)
    evidence_cases = list(extra_evidence)

    for item in items:
        data = dataset.json(item, "pairs")
        judgements = bridge.judge_pairs(
            catalogue, [_judge_call(data, candidate) for candidate in data["candidates"]]
        )
        scored = await _score_candidates(
            item.id,
            data,
            judgements,
            agent,
            llm,
            bridge,
            prompt_version,
            failures,
            quote_stats,
            labels,
        )
        evidence_cases += _dataset_evidence(data)
        jds.append(_judge_jd(item.id, data, scored, ks))

    return {
        "agent": AGENT,
        "rules_version": bridge.rules_version() if items else None,
        "jds": len(items),
        "ks": list(ks),
        "mean": _average_over_jds(jds, ks),
        "per_jd": jds,
        "skill_verdicts": {
            **skill_verdict_metrics(labels.skills),
            "unjudged_candidates": labels.unjudged,
        },
        "project_score": project_score_metrics(labels.project_scores),
        "quotes": {
            **quote_stats,
            "unmatched_quote_rate": _rate(quote_stats["unmatched"], quote_stats["quotes"]),
            "pairs_with_unmatched_quote_rate": _rate(
                quote_stats["pairs_with_unmatched"], quote_stats["scored_pairs"]
            ),
            "note": "CONTEXT D46: a pair with an unmatched quote keeps its project score; the "
            "rate is what would drop to NOT_MET were the check to demote it.",
        },
        "evidence_check": evidence_rates(evidence_cases),
        "failures": failures.as_json(),
        "counting_rules": [
            "Code verdicts come from the TypeScript judgePair over the dataset's catalogue; "
            "S_cv x100 from the TypeScript pairScv; the agent supplies the project score.",
            "AI ranking: S_cv descending, ties by candidate id; candidates the hard filter "
            "rejects rank last, tied. Human ranking: best first.",
            "Candidates without an agent answer are left out of every ranking of their JD.",
            "NDCG@k: relevance of a candidate = n - position (0-based) in the rater's ranking; "
            "for the mean rater, n - mean position.",
            "Inter-rater: mean Spearman over each pair of raters (the ceiling for the AI).",
            "Skill verdicts: each labelled JD skill of an eligible pair; kappa unweighted over "
            "NOT_MET, PARTIAL, MET; by match kind of the code verdict.",
            "Project score: labelled pairs the agent answered; kappa with quadratic weights.",
        ],
    }


def _judge_call(data: Mapping[str, Any], candidate: Mapping[str, Any]) -> dict[str, Any]:
    return {
        "profile": candidate["profile_masked"],
        "student": candidate["student"],
        "jd": {
            "requirements": data["jd"]["requirements"],
            "positionGroup": data["jd"].get("position_group"),
        },
        "refDate": data["ref_date"],
        "weights": data["weights"],
    }


async def _score_candidates(
    jd_id: str,
    data: Mapping[str, Any],
    judgements: Sequence[Mapping[str, Any]],
    agent: MatchingAgent,
    llm: LLMClient,
    bridge: DomainBridge,
    prompt_version: str,
    failures: Failures,
    quote_stats: dict[str, int],
    labels: _Labels,
) -> list[_Scored]:
    jd = JdRow(1, 1, data["jd"].get("position_group"), data["jd"]["requirements"])
    ineligible: list[_Scored] = []
    answered: list[tuple[Mapping[str, Any], Mapping[str, Any], CheckedMatchAssessment]] = []
    candidates = zip(data["candidates"], judgements, strict=True)
    for number, (candidate, judgement) in enumerate(candidates, start=1):
        label = candidate.get("labels", {})
        if not judgement["eligible"]:
            ineligible.append(_Scored(candidate["id"], INELIGIBLE_SCV, eligible=False))
            labels.unjudged += bool(label.get("skills"))
            continue
        criteria = judgement["criteria"]
        labels.skills += _skill_rows(criteria, label.get("skills", {}))
        cv = CvRow(number, 1, candidate["profile_masked"], candidate.get("masked_text"))
        pair = PairRow(number, 1, 1, 1, criteria)
        prompt = agent._render(pair, cv, jd, prompt_version)
        result = await failures.guard(
            f"{jd_id}/{candidate['id']}",
            llm.generate(
                prompt=prompt,
                output_model=CheckedMatchAssessment,
                effort=EFFORT_BY_AGENT[AGENT],
                job_id=SYNTHETIC_JOB,
            ),
        )
        if result is not None:
            answered.append((candidate, criteria, result.data))

    calls = [
        {
            "pair": {
                "criteria": {name: criteria[name] for name in CODE_CRITERIA},
                "assessment": {
                    "project_relevance": assessment.project_relevance.model_dump(mode="json")
                },
                "facts": {"gpa4": candidate["student"].get("gpa4")},
            },
            "requirements": data["jd"]["requirements"],
            "weights": data["weights"],
        }
        for candidate, criteria, assessment in answered
    ]
    scores = bridge.pair_scv(calls)
    scored = []
    for (candidate, _, assessment), scv in zip(answered, scores, strict=True):
        project_score = assessment.project_relevance.score_0_4
        label = candidate.get("labels", {}).get("project_score")
        if label is not None:
            labels.project_scores.append((project_score, label))
        source = evidence_source(candidate.get("masked_text"), candidate["profile_masked"])
        quotes = [quote.root for quote in assessment.project_relevance.evidence]
        matched = [check.matched for check in check_evidence(quotes, source)]
        quote_stats["quotes"] += len(matched)
        quote_stats["unmatched"] += matched.count(False)
        quote_stats["scored_pairs"] += 1
        quote_stats["pairs_with_unmatched"] += False in matched
        scored.append(_Scored(candidate["id"], scv, eligible=True))
    return scored + ineligible


def _skill_rows(criteria: Mapping[str, Any], labels: Mapping[str, str]) -> list[SkillVerdictRow]:
    return [
        SkillVerdictRow(verdict["match_kind"], verdict["verdict"], labels[verdict["skill"]])
        for group in SKILL_GROUPS
        for verdict in criteria[group]
        if verdict["skill"] in labels
    ]


def check_matching_items(dataset: Dataset) -> None:
    """Every `cv_jd_ranking` item, before the first call of the run."""
    for item in dataset.of_kind("cv_jd_ranking"):
        _check_item(item.id, dataset.json(item, "pairs"))


def _check_item(item_id: str, data: Mapping[str, Any]) -> None:
    """Before any call: every rater ranked exactly the candidates, each once, and every label
    names a skill of the JD with a verdict, or a project score of 0–4."""
    for key in ("jd", "weights", "ref_date", "candidates", "rankings"):
        if key not in data:
            raise DatasetError(f"item {item_id}: `{key}` is missing")
    ids = sorted(candidate["id"] for candidate in data["candidates"])
    if len(set(ids)) != len(ids) or not data["rankings"]:
        raise DatasetError(f"item {item_id}: candidate ids must be unique and rankings given")
    for rater, order in data["rankings"].items():
        if sorted(order) != ids:
            raise DatasetError(f"item {item_id}: ranking of {rater} is not the candidates once")
    requirements = data["jd"]["requirements"]
    jd_skills = {
        requirement["skill"] for group in SKILL_GROUPS for requirement in requirements[group]
    }
    for candidate in data["candidates"]:
        where = f"item {item_id}, candidate {candidate['id']}"
        if "student" not in candidate:
            raise DatasetError(f"{where}: `student` is missing")
        label = candidate.get("labels", {})
        for skill, verdict in label.get("skills", {}).items():
            if skill not in jd_skills:
                raise DatasetError(f"{where}: label for {skill}, not a skill of the JD")
            if verdict not in VERDICTS:
                raise DatasetError(f"{where}: label {verdict} for {skill} is not a verdict")
        score = label.get("project_score")
        if score is not None and (type(score) is not int or not 0 <= score < PROJECT_SCORES):
            raise DatasetError(f"{where}: project score {score} is not 0–4")


def _dataset_evidence(data: Mapping[str, Any]) -> list[EvidenceCase]:
    cases = []
    for candidate in data["candidates"]:
        source = evidence_source(candidate.get("masked_text"), candidate["profile_masked"])
        cases += [EvidenceCase(q, source, True) for q in candidate.get("genuine_quotes", [])]
        cases += [EvidenceCase(q, source, False) for q in candidate.get("fabricated_quotes", [])]
    return cases


def _judge_jd(
    jd_id: str, data: Mapping[str, Any], scored: Sequence[_Scored], ks: Sequence[int]
) -> dict[str, Any]:
    ai_order = sorted(scored, key=lambda s: (-s.scv_x100, s.id))
    kept = {s.id for s in scored}
    rankings = {
        rater: [cv for cv in order if cv in kept] for rater, order in data["rankings"].items()
    }
    size = len(scored)
    scv_by_id = {s.id: s.scv_x100 for s in scored}
    ids = sorted(scv_by_id)

    # Relevance of each candidate for one rater: the better the position, the higher.
    relevance = {
        rater: {cv: size - position for position, cv in enumerate(order)}
        for rater, order in rankings.items()
    }
    mean_position = {
        cv: mean(order.index(cv) for order in rankings.values() if cv in order) for cv in ids
    }
    mean_relevance = {cv: size - position for cv, position in mean_position.items()}

    def correlate(by_id: Mapping[str, float]) -> float | None:
        return spearman([scv_by_id[cv] for cv in ids], [by_id[cv] for cv in ids])

    def gain(by_id: Mapping[str, float], k: int) -> float | None:
        return ndcg_at_k([by_id[s.id] for s in ai_order], k)

    pairs = [
        spearman([relevance[a][cv] for cv in ids], [relevance[b][cv] for cv in ids])
        for a, b in combinations(sorted(relevance), 2)
    ]
    return {
        "id": jd_id,
        "candidates": len(data["candidates"]),
        "ranked": size,
        "ineligible": sum(not s.eligible for s in scored),
        "spearman": {rater: correlate(by_id) for rater, by_id in relevance.items()},
        "spearman_mean_rater": correlate(mean_relevance),
        "ndcg": {
            str(k): {
                **{rater: gain(by_id, k) for rater, by_id in relevance.items()},
                "mean_rater": gain(mean_relevance, k),
            }
            for k in ks
        },
        "inter_rater_spearman": mean(v for v in pairs if v is not None),
    }


def _average_over_jds(jds: Sequence[Mapping[str, Any]], ks: Sequence[int]) -> dict[str, Any]:
    def average(values: Sequence[float | None]) -> float | None:
        return mean(v for v in values if v is not None)

    raters = sorted({rater for jd in jds for rater in jd["spearman"]})
    return {
        "spearman": {rater: average([jd["spearman"].get(rater) for jd in jds]) for rater in raters},
        "spearman_mean_rater": average([jd["spearman_mean_rater"] for jd in jds]),
        "ndcg": {
            str(k): {
                name: average([jd["ndcg"][str(k)].get(name) for jd in jds])
                for name in [*raters, "mean_rater"]
            }
            for k in ks
        },
        "inter_rater_spearman": average([jd["inter_rater_spearman"] for jd in jds]),
    }
