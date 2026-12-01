"""US-6.3 AC-7, AC-12: the Grader against human graders."""

import json
import shutil

import pytest
from evals_support import (
    EVALS_DATA,
    FakeBridge,
    ScriptedLLM,
    grader_script,
    grading_reply,
    pass_of,
    write_dataset,
)

from evals.dataset import DatasetError, load_dataset
from evals.domain_bridge import SCRIPT, NodeDomainBridge
from evals.grader import _overall, evaluate_grader
from evals.metrics import weighted_kappa
from evals.runtime import build_prompts

pytestmark = pytest.mark.anyio

script = grader_script


@pytest.fixture
def dataset():
    return load_dataset(EVALS_DATA)


async def test_gd6_mae_weighted_kappa_on_grader_fixture(dataset):
    report = await evaluate_grader(
        dataset, llm=ScriptedLLM(script), prompts=build_prompts(), bridge=FakeBridge()
    )
    [question] = report["per_question"]
    assert (question["max_points"], question["answers"], question["compared"]) == (8, 4, 4)
    # AI points: 7.5, 3.5, 0 (one pass only), 7 against human 8, 3, 0, 7.
    assert question["mae"] == pytest.approx((0.5 + 0.5 + 0 + 0) / 4)
    assert question["mae_share"] == pytest.approx(question["mae"] / 8)
    # Kappa uses the AI points rounded half up: 8, 4, 0, 7.
    assert question["weighted_kappa"] == pytest.approx(
        weighted_kappa([8, 4, 0, 7], [8, 3, 0, 7], 9)
    )
    assert report["overall"]["weighted_kappa"] == question["weighted_kappa"]
    # The two passes differ by 1, 3 and 0 on the three answers that have both.
    assert question["pass_gap"] == pytest.approx(4 / 3)


async def test_gd6_handoff_rate_follows_the_rule_and_a_refusal_does_not_stop_the_run(dataset):
    report = await evaluate_grader(
        dataset, llm=ScriptedLLM(script), prompts=build_prompts(), bridge=FakeBridge()
    )
    # a-02: the passes differ by 3 of 8 points; a-03: a pass has no grade.
    assert report["per_question"][0]["handoffs"] == 2
    assert report["per_question"][0]["handoff_rate"] == 0.5
    assert report["handoff_reasons"] == {"AI_FAILED": 1, "RUNS_DIVERGE": 1}
    assert report["failures"]["refused"] == 1


async def test_gd6_a_grade_outside_the_rubric_fails_the_pass_like_the_worker(dataset):
    def over_max(prompt):
        return grading_reply([4, 2, 3]) if pass_of(prompt) == 1 else script(prompt)

    report = await evaluate_grader(
        dataset, llm=ScriptedLLM(over_max), prompts=build_prompts(), bridge=FakeBridge()
    )
    codes = {case["code"] for case in report["failures"]["cases"]}
    assert "GRADING_OUT_OF_RANGE" in codes


async def test_br03_the_grader_prompt_holds_the_answer_text_and_nothing_of_a_student(dataset):
    llm = ScriptedLLM(script)
    await evaluate_grader(dataset, llm=llm, prompts=build_prompts(), bridge=FakeBridge())
    assert len(llm.prompts) == 8  # 4 answers, 2 passes
    for prompt in llm.prompts:
        assert "a-0" not in prompt.user  # the answer ids of the dataset stay out


@pytest.mark.skipif(
    shutil.which("node") is None
    or not (SCRIPT.parents[2] / "apps" / "api" / "dist" / "modules").is_dir(),
    reason="needs node and `pnpm --filter @srm/api build`",
)
async def test_gd6_the_real_typescript_rule_sends_a_diverging_answer_to_a_human(dataset):
    report = await evaluate_grader(
        dataset, llm=ScriptedLLM(script), prompts=build_prompts(), bridge=NodeDomainBridge()
    )
    assert report["handoff_reasons"] == {"AI_FAILED": 1, "RUNS_DIVERGE": 1}


async def test_gd6_a_blank_answer_stops_the_run_before_any_call(tmp_path):
    """The backend never sends a blank essay to the Grader: such an answer is a data error."""
    data = json.loads((EVALS_DATA / "essay" / "essay-001.answers.json").read_text("utf-8"))
    data["answers"][1]["text"] = "   "
    root = write_dataset(
        tmp_path,
        [{"id": "essay-x", "kind": "essay", "files": {"answers": "answers.json"}}],
        {"answers.json": json.dumps(data, ensure_ascii=False)},
    )
    llm = ScriptedLLM(script)
    with pytest.raises(DatasetError, match="blank"):
        await evaluate_grader(
            load_dataset(root), llm=llm, prompts=build_prompts(), bridge=FakeBridge()
        )
    assert llm.prompts == []


def test_gd6_the_overall_pass_gap_weighs_the_answers_graded_twice():
    def question(compared, two_pass, gap_share):
        return {
            "answers": compared,
            "compared": compared,
            "two_pass": two_pass,
            "mae_share": None,
            "weighted_kappa": None,
            "pass_gap_share": gap_share,
            "handoffs": 0,
        }

    overall = _overall([question(10, 2, 0.5), question(4, 4, 0.0)])
    assert overall["pass_gap_share"] == pytest.approx(2 * 0.5 / 6)
