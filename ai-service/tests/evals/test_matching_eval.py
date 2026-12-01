"""US-6.3 AC-4, AC-5, AC-12: ranking quality of the Matching Agent and the check of its quotes."""

import json
import shutil

import pytest
from evals_support import (
    EVALS_DATA,
    FakeBridge,
    ScriptedLLM,
    match_script,
    write_dataset,
)

from app.consumers.errors import NeedsHumanReview
from evals.dataset import DatasetError, load_dataset
from evals.domain_bridge import SCRIPT, NodeDomainBridge
from evals.matching import (
    EvidenceCase,
    SkillVerdictRow,
    evaluate_matching,
    evidence_rates,
    skill_verdict_metrics,
    us32_evidence_cases,
)
from evals.metrics import weighted_kappa
from evals.runtime import build_prompts

pytestmark = pytest.mark.anyio

script = match_script


@pytest.fixture
def dataset():
    return load_dataset(EVALS_DATA)


async def run(dataset, llm=None, bridge=None, **options):
    return await evaluate_matching(
        dataset,
        llm=llm or ScriptedLLM(script),
        prompts=build_prompts(),
        bridge=bridge or FakeBridge(),
        extra_evidence=(),
        **options,
    )


async def test_gd3_ranking_uses_scv_from_ts_formula(dataset):
    """The AI order comes from the bridge's S_cv, which the LLM's own numbers never replace."""
    calls = []

    class Spy(FakeBridge):
        def pair_scv(self, batch):
            calls.extend(batch)
            return [9000, 5000, 100]  # a, b, c: the bridge decides, not the project score

    report = await run(dataset, bridge=Spy())
    assert len(calls) == 3
    # Only the project score is read from the agent; the other criteria are the code's verdicts.
    assert set(calls[0]["pair"]["assessment"]) == {"project_relevance"}
    assert calls[0]["pair"]["criteria"]["education"] == {
        "major_match": "EXACT",
        "major_unrecognized": False,
    }
    assert calls[0]["weights"]["scv_weight_must_have"] == 0.4
    assert report["per_jd"][0]["spearman"]["rater-1"] == pytest.approx(1.0)


async def test_gd3_spearman_ndcg_against_each_rater(dataset):
    report = await run(dataset)
    jd = report["per_jd"][0]
    # AI: a > b > c. Raters 1 and 2 agree; rater 3 swaps a and b.
    assert jd["spearman"] == {
        "rater-1": pytest.approx(1.0),
        "rater-2": pytest.approx(1.0),
        "rater-3": pytest.approx(0.5),
    }
    assert jd["spearman_mean_rater"] == pytest.approx(1.0)
    assert jd["ndcg"]["3"]["rater-1"] == pytest.approx(1.0)
    assert jd["ndcg"]["3"]["rater-3"] < 1.0
    # The ceiling: how much the raters agree among themselves.
    assert jd["inter_rater_spearman"] == pytest.approx((1.0 + 0.5 + 0.5) / 3)
    assert report["mean"]["spearman"]["rater-3"] == pytest.approx(0.5)
    assert report["ks"] == [3, 5, 10]
    assert set(report["mean"]["ndcg"]) == {"3", "5", "10"}


async def test_gd3_a_refused_candidate_leaves_every_ranking_and_the_run_goes_on(dataset):
    def refuse_b(prompt):
        if "console quản lý sinh viên" in prompt.user:
            return NeedsHumanReview("refused", code="LLM_REFUSED")
        return script(prompt)

    report = await run(dataset, llm=ScriptedLLM(refuse_b))
    assert report["failures"]["refused"] == 1
    assert report["per_jd"][0]["ranked"] == 2
    # Over a and c alone, rater 3 agrees with the AI.
    assert report["per_jd"][0]["spearman"]["rater-3"] == pytest.approx(1.0)


async def test_gd3_fabricated_evidence_demoted_rate(dataset):
    report = await run(dataset)
    check = report["evidence_check"]
    assert (check["fabricated"], check["genuine"]) == (1, 1)
    assert check["fabricated_demoted_rate"] == 1.0
    assert check["genuine_wrongly_demoted_rate"] == 0.0
    # On the agent's own output: 1 of 3 quotes does not match; 1 of 3 scored pairs has one.
    quotes = report["quotes"]
    assert (quotes["quotes"], quotes["unmatched"]) == (3, 1)
    assert (quotes["scored_pairs"], quotes["pairs_with_unmatched"]) == (3, 1)


def test_gd3_evidence_rates_have_no_division_by_zero():
    assert evidence_rates([])["fabricated_demoted_rate"] is None
    only_genuine = evidence_rates([EvidenceCase("abc def", "abc def ghi", genuine=True)])
    assert only_genuine["genuine_wrongly_demoted_rate"] == 0.0
    assert only_genuine["fabricated_demoted_rate"] is None


def test_gd3_the_quotes_of_the_us32_tests_are_reused_not_copied():
    cases = us32_evidence_cases()
    assert [case.genuine for case in cases] == [True, False]
    rates = evidence_rates(cases)
    assert rates["fabricated_demoted_rate"] == 1.0
    assert rates["genuine_wrongly_demoted_rate"] == 0.0


async def test_br03_matching_eval_reads_profile_masked_only(tmp_path):
    """The candidate carries an unmasked profile and personal data besides `profile_masked`; no
    prompt of the evaluation holds any of it."""
    pairs = json.loads((EVALS_DATA / "ranking" / "rank-001.pairs.json").read_text("utf-8"))
    for candidate in pairs["candidates"]:
        candidate["pii"] = {"full_name": "Nguyễn Văn BÍMẬT"}
        candidate["profile"] = {"summary": "Họ tên thật BÍMẬT, sinh ngày 01/01/2003"}
    root = write_dataset(
        tmp_path,
        [{"id": "rank-x", "kind": "cv_jd_ranking", "files": {"pairs": "pairs.json"}}],
        {"pairs.json": json.dumps(pairs, ensure_ascii=False)},
    )
    llm = ScriptedLLM(script)
    await evaluate_matching(
        load_dataset(root),
        llm=llm,
        prompts=build_prompts(),
        bridge=FakeBridge(),
        extra_evidence=(),
    )
    assert len(llm.prompts) == 3
    for prompt in llm.prompts:
        assert "BÍMẬT" not in f"{prompt.system}{prompt.shared}{prompt.user}"


def _break_ranking(pairs):
    pairs["rankings"]["rater-1"] = ["cand-a", "cand-b"]


def _label_a_skill_outside_the_jd(pairs):
    pairs["candidates"][0]["labels"]["skills"]["Kotlin"] = "MET"


@pytest.mark.parametrize(
    ("spoil", "message"),
    [(_break_ranking, "rater-1"), (_label_a_skill_outside_the_jd, "Kotlin")],
)
async def test_gd3_a_bad_ranking_or_label_stops_before_any_call(tmp_path, spoil, message):
    pairs = json.loads((EVALS_DATA / "ranking" / "rank-001.pairs.json").read_text("utf-8"))
    spoil(pairs)
    root = write_dataset(
        tmp_path,
        [{"id": "rank-x", "kind": "cv_jd_ranking", "files": {"pairs": "pairs.json"}}],
        {"pairs.json": json.dumps(pairs)},
    )
    llm = ScriptedLLM(script)
    with pytest.raises(DatasetError, match=message):
        await evaluate_matching(
            load_dataset(root), llm=llm, prompts=build_prompts(), bridge=FakeBridge()
        )
    assert llm.prompts == []


async def test_d42_code_skill_verdicts_and_project_score_against_expert_labels(dataset):
    report = await run(dataset)
    skills = report["skill_verdicts"]
    # FakeBridge: MET only for a skill the profile names. Wrong: Java of a (the profile names
    # only Spring Boot), Docker of a (expert: PARTIAL), PostgreSQL of b (expert: PARTIAL).
    assert (skills["compared"], skills["accuracy"]) == (12, pytest.approx(9 / 12))
    assert skills["by_match_kind"]["EXACT"] == {
        "compared": 3,
        "accuracy": pytest.approx(2 / 3),
        "kappa": pytest.approx(0.0),
    }
    assert skills["confusion"]["NOT_MET"] == {"NOT_MET": 7, "PARTIAL": 1, "MET": 1}
    # The agent scored the projects 4, 2, 0; the expert 3, 2, 0.
    project = report["project_score"]
    assert project["compared"] == 3
    assert project["mae"] == pytest.approx(1 / 3)
    assert project["weighted_kappa"] == pytest.approx(weighted_kappa([4, 2, 0], [3, 2, 0], 5))
    assert report["rules_version"] == "fake-rules/v1"


def test_d42_skill_verdicts_split_by_match_kind():
    rows = [
        SkillVerdictRow("EXACT", "MET", "MET"),
        SkillVerdictRow("IMPLIED", "MET", "MET"),
        SkillVerdictRow("IMPLIED", "MET", "PARTIAL"),
        SkillVerdictRow("FAMILY", "PARTIAL", "NOT_MET"),
        SkillVerdictRow("NONE", "NOT_MET", "NOT_MET"),
    ]
    metrics = skill_verdict_metrics(rows)
    assert metrics["accuracy"] == pytest.approx(3 / 5)
    assert {kind: v["accuracy"] for kind, v in metrics["by_match_kind"].items()} == {
        "EXACT": 1.0,
        "IMPLIED": 0.5,
        "FAMILY": 0.0,
        "NONE": 1.0,
    }
    assert metrics["confusion"]["MET"] == {"NOT_MET": 0, "PARTIAL": 1, "MET": 2}
    assert skill_verdict_metrics([])["accuracy"] is None


async def test_gd3_an_ineligible_candidate_is_not_sent_and_ranks_last(dataset):
    """As in a run: a pair the hard filter rejects never reaches the agent; it ranks last."""

    class RejectA(FakeBridge):
        def judge_pairs(self, catalogue, calls):
            judged = super().judge_pairs(catalogue, calls)
            judged[0] = {"eligible": False, "ineligibleReasons": [{"code": "MIN_GPA"}]}
            return judged

    llm = ScriptedLLM(script)
    report = await run(dataset, llm=llm, bridge=RejectA())
    assert len(llm.prompts) == 2
    jd = report["per_jd"][0]
    assert (jd["ranked"], jd["ineligible"]) == (3, 1)
    # AI: b > c > a; rater 1: a > b > c.
    assert jd["spearman"]["rater-1"] == pytest.approx(-0.5)
    assert report["skill_verdicts"]["compared"] == 8
    assert report["skill_verdicts"]["unjudged_candidates"] == 1


@pytest.mark.skipif(
    shutil.which("node") is None
    or not (SCRIPT.parents[2] / "apps" / "api" / "dist" / "modules").is_dir(),
    reason="needs node and `pnpm --filter @srm/api build`",
)
async def test_gd3_real_typescript_verdicts_and_scv_order_the_candidates(dataset):
    """Through the real bridge: judgePair gives the verdicts over the sample catalogue (Java of a
    through what Spring Boot implies, PostgreSQL of b through MySQL of its family), and better
    verdicts with a higher project score give a higher S_cv."""
    report = await run(dataset, bridge=NodeDomainBridge())
    assert report["per_jd"][0]["spearman"]["rater-1"] == pytest.approx(1.0)
    assert report["rules_version"].startswith("matching-rules/")
    skills = report["skill_verdicts"]
    assert {kind: v["compared"] for kind, v in skills["by_match_kind"].items()} == {
        "EXACT": 3,
        "IMPLIED": 1,
        "FAMILY": 1,
        "NONE": 7,
    }
    # Only Docker of a differs: code MET (one project), the expert PARTIAL.
    assert skills["accuracy"] == pytest.approx(11 / 12)
    assert skills["confusion"]["MET"]["PARTIAL"] == 1
