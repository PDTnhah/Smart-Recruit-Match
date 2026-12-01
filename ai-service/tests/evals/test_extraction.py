"""US-6.3 AC-3: field-level precision, recall and F1 of the CV Parser and the JD Analyzer."""

import pytest
from evals_support import EVALS_DATA, ScriptedLLM, cv_script, jd_script

from app.consumers.errors import NeedsHumanReview
from evals.dataset import load_dataset
from evals.extraction import evaluate_cv_parser, evaluate_jd_analyzer, single_value
from evals.runtime import build_prompts
from evals.support import skill_normalizer

pytestmark = pytest.mark.anyio


@pytest.fixture
def dataset():
    return load_dataset(EVALS_DATA)


async def test_gd2_field_level_prf1_with_skill_normalization(dataset):
    report = await evaluate_cv_parser(
        dataset,
        llm=ScriptedLLM(cv_script),
        prompts=build_prompts(),
        skills=skill_normalizer(dataset.catalogue()),
    )
    skills = report["fields"]["skills"]
    assert (skills["tp"], skills["fp"], skills["fn"]) == (6, 1, 1)
    assert skills["precision"] == pytest.approx(6 / 7)
    assert report["fields"]["gpa"]["tp"] == 1  # CV 1
    assert report["fields"]["gpa"]["fn"] == 1  # CV 2: labelled, not extracted
    assert report["fields"]["institutions"]["f1"] == 1.0
    assert report["fields"]["certificates"]["f1"] == 1.0
    assert report["micro"]["recall"] < 1.0
    assert report["counting_rules"]
    assert report["failures"]["failed"] == 0


async def test_gd2_a_refused_cv_counts_its_labels_as_missed_and_the_run_goes_on(dataset):
    def script(prompt):
        if "Mẫu B" in prompt.user:
            return NeedsHumanReview("refused", code="LLM_REFUSED")
        return cv_script(prompt)

    report = await evaluate_cv_parser(
        dataset,
        llm=ScriptedLLM(script),
        prompts=build_prompts(),
        skills=skill_normalizer(dataset.catalogue()),
    )
    assert report["failures"]["refused"] == 1
    assert report["failures"]["cases"][0]["id"] == "cv-002"
    # CV 2's three labelled skills are all missed.
    assert report["fields"]["skills"]["fn"] == 3


async def test_gd2_jd_fields_single_values_count_wrong_as_fp_and_fn(dataset):
    report = await evaluate_jd_analyzer(
        dataset,
        llm=ScriptedLLM(jd_script),
        prompts=build_prompts(),
        skills=skill_normalizer(dataset.catalogue()),
    )
    fields = report["fields"]
    assert fields["must_have"]["f1"] == 1.0
    assert fields["nice_to_have"]["f1"] == 1.0  # "Postgres" is the catalogue's PostgreSQL
    group = fields["position_group"]
    assert (group["tp"], group["fp"], group["fn"]) == (1, 1, 1)
    year = fields["min_study_year"]
    assert (year["tp"], year["fp"], year["fn"]) == (0, 0, 1)
    assert fields["min_gpa"]["tp"] == 1


@pytest.mark.parametrize(
    ("label", "predicted"),
    [(3, 3.0), (3, "3.0"), ("3.2/4", "3.2 / 4"), ("BACKEND", "backend")],
)
def test_gd2_single_fields_compare_numbers_by_value(label, predicted):
    assert single_value(label) == single_value(predicted)
    assert single_value("3.2/4") != single_value("3.4/4")
