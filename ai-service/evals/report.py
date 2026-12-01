"""A run's report: `report.json` for machines, `summary.md` for the experiment chapter (AC-8)."""

import json
from collections.abc import Mapping, Sequence
from pathlib import Path
from typing import Any

REPORT_JSON = "report.json"
SUMMARY_MD = "summary.md"
RECORDING_DIR = "recording"


def write_report(directory: Path, report: Mapping[str, Any]) -> None:
    directory.mkdir(parents=True, exist_ok=True)
    (directory / REPORT_JSON).write_text(
        json.dumps(report, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    (directory / SUMMARY_MD).write_text(render_markdown(report), encoding="utf-8", newline="\n")


def read_report(directory: Path) -> dict[str, Any]:
    return json.loads((directory / REPORT_JSON).read_text(encoding="utf-8"))


def _f(value: Any) -> str:
    if value is None:
        return "—"
    if isinstance(value, float):
        return f"{value:.3f}"
    return str(value)


def _table(header: Sequence[str], rows: Sequence[Sequence[Any]]) -> list[str]:
    lines = ["| " + " | ".join(header) + " |", "|" + "---|" * len(header)]
    lines += ["| " + " | ".join(_f(cell) for cell in row) + " |" for row in rows]
    return [*lines, ""]


def render_markdown(report: Mapping[str, Any]) -> str:
    params, llm = report["params"], report["llm"]
    lines = [
        f"# Kết quả đánh giá AI — run `{report['run_id']}`",
        "",
        f"- Chế độ: **{report['mode']}**"
        + (f" (phát lại `{report['replay_of']}`)" if report.get("replay_of") else ""),
        f"- Thời điểm: {report['created_at']}",
        f"- Commit: `{report['git']['commit']}`"
        + (" (có thay đổi chưa commit)" if report["git"]["dirty"] else ""),
        f"- Tập dữ liệu: `{report['dataset_version']}`",
        f"- Tham số: k = {params['ks']}, ngưỡng RapidFuzz = {params['evidence_threshold']}",
        f"- Tổng: {llm['calls']} lượt gọi, {llm['tokens']['total']} token, "
        f"chi phí ≈ ${llm['cost_usd']} ({llm['calls_without_price']} lượt không có giá)",
        f"- Kết quả lượt gọi: {llm['outcomes']}",
        *([f"- **Lần chạy dừng giữa chừng**: {report['error']}"] if report.get("error") else []),
        "",
        "## Agent, model, prompt",
        "",
        *_table(
            ["Agent", "Model", "Prompt", "Effort", "Lượt", "Bị từ chối"],
            [
                [
                    name,
                    ", ".join(info["models"]),
                    ", ".join(info["prompt_versions"]),
                    ", ".join(info["efforts"]),
                    info["calls"],
                    info["refused"],
                ]
                for name, info in llm["agents"].items()
            ],
        ),
    ]
    metrics = report["metrics"]
    for name in ("cv_parser", "jd_analyzer"):
        if name in metrics:
            lines += _extraction(name, metrics[name])
    if "matching" in metrics:
        lines += _matching(metrics["matching"])
    if "grader" in metrics:
        lines += _grader(metrics["grader"])
    if "questions" in metrics:
        lines += _questions(metrics["questions"])
    return "\n".join(lines) + "\n"


def _skipped(name: str, section: Mapping[str, Any]) -> list[str]:
    return [f"## {name}", "", f"Bỏ qua: {section['skipped']}", ""]


def _failures(section: Mapping[str, Any]) -> list[str]:
    failures = section["failures"]
    return [f"Ca không có đáp án: {failures['failed']} (bị từ chối: {failures['refused']}).", ""]


def _extraction(name: str, section: Mapping[str, Any]) -> list[str]:
    if "skipped" in section:
        return _skipped(name, section)
    rows = [
        [field, v["precision"], v["recall"], v["f1"], v["tp"], v["fp"], v["fn"]]
        for field, v in section["fields"].items()
    ]
    for label in ("micro", "macro"):
        v = section[label]
        if v:
            rows.append([f"**{label}**", v["precision"], v["recall"], v["f1"], "", "", ""])
    return [
        f"## {name} — {section['cases']} ca",
        "",
        *_table(["Trường", "P", "R", "F1", "TP", "FP", "FN"], rows),
        *_failures(section),
        "Quy tắc đếm:",
        *[f"- {rule}" for rule in section["counting_rules"]],
        "",
    ]


def _matching(section: Mapping[str, Any]) -> list[str]:
    if "skipped" in section:
        return _skipped("matching", section)
    mean = section["mean"]
    raters = sorted(mean["spearman"])
    rows = [["Spearman ρ", *[mean["spearman"][r] for r in raters], mean["spearman_mean_rater"]]]
    for k, values in mean["ndcg"].items():
        rows.append([f"NDCG@{k}", *[values[r] for r in raters], values["mean_rater"]])
    quotes, evidence = section["quotes"], section["evidence_check"]
    skills, project = section["skill_verdicts"], section["project_score"]
    ineligible = sum(jd["ineligible"] for jd in section["per_jd"])
    return [
        f"## matching — {section['jds']} JD",
        "",
        f"Luật code: `{section['rules_version']}`. Ứng viên trượt điều kiện cứng (xếp cuối): "
        f"{ineligible}.",
        "",
        *_table(["Chỉ số (AI so với)", *raters, "người đánh giá trung bình"], rows),
        f"Spearman giữa các người đánh giá (mốc trần): {_f(mean['inter_rater_spearman'])}",
        "",
        "### Verdict kỹ năng của code so với chuyên gia",
        "",
        *_table(
            ["Kiểu khớp", "Số kỹ năng", "Accuracy", "Kappa (3 mức)"],
            [
                [kind, v["compared"], v["accuracy"], v["kappa"]]
                for kind, v in [*skills["by_match_kind"].items(), ("**tổng**", skills)]
            ],
        ),
        *_table(
            ["Code \\ Chuyên gia", *skills["confusion"]],
            [[code, *row.values()] for code, row in skills["confusion"].items()],
        ),
        f"Ứng viên có nhãn nhưng trượt điều kiện cứng: {skills['unjudged_candidates']}",
        "",
        "### Điểm dự án của LLM so với chuyên gia (0–4)",
        "",
        f"- {project['compared']} cặp; MAE {_f(project['mae'])}; kappa trọng số bậc hai "
        f"{_f(project['weighted_kappa'])}",
        "",
        "### Trích dẫn",
        "",
        f"- Bằng chứng bịa bị hạ về NOT_MET: {_f(evidence['fabricated_demoted_rate'])} "
        f"({evidence['fabricated']} mẫu)",
        f"- Bằng chứng đúng bị hạ nhầm: {_f(evidence['genuine_wrongly_demoted_rate'])} "
        f"({evidence['genuine']} mẫu)",
        f"- Trên đầu ra thật: {quotes['unmatched']}/{quotes['quotes']} trích dẫn không khớp; "
        f"{quotes['pairs_with_unmatched']}/{quotes['scored_pairs']} cặp có ít nhất một trích dẫn "
        "không khớp (điểm dự án vẫn giữ nguyên, CONTEXT D46)",
        "",
        *_failures(section),
        *[f"- {rule}" for rule in section["counting_rules"]],
        "",
    ]


def _grader(section: Mapping[str, Any]) -> list[str]:
    if "skipped" in section:
        return _skipped("grader", section)
    overall = section["overall"]
    rows = [
        [
            q["id"],
            q["max_points"],
            q["answers"],
            q["mae"],
            q["weighted_kappa"],
            q["pass_gap"],
            q["handoff_rate"],
        ]
        for q in section["per_question"]
    ]
    rows.append(
        [
            "**tổng**",
            "",
            overall["compared"],
            f"{_f(overall['mae_share'])} (theo % điểm)",
            overall["weighted_kappa"],
            f"{_f(overall['pass_gap_share'])} (theo % điểm)",
            overall["handoff_rate"],
        ]
    )
    return [
        f"## grader — {section['answers']} bài",
        "",
        *_table(
            ["Câu", "Điểm tối đa", "Bài", "MAE", "Kappa trọng số", "Lệch 2 lần", "Chuyển người"],
            rows,
        ),
        f"Lý do chuyển người chấm: {section['handoff_reasons']}",
        "",
        *_failures(section),
        *[f"- {rule}" for rule in section["counting_rules"]],
        "",
    ]


def _questions(section: Mapping[str, Any]) -> list[str]:
    if "skipped" in section:
        return _skipped("questions", section)
    validator = section["validator"]
    return [
        f"## Ngân hàng câu hỏi — {section['questions']} câu",
        "",
        f"- Tỷ lệ câu hợp lệ theo chuyên gia: {_f(section['valid_rate'])}",
        f"- Validator đồng thuận với chuyên gia: {_f(validator['agreement_with_expert'])} "
        f"(kappa {_f(validator['kappa'])}; lọt {validator['false_pass']}, loại nhầm "
        f"{validator['false_reject']})",
        f"- Độ phân biệt trung bình (câu trắc nghiệm): {_f(section['discrimination']['mean'])}",
        "",
        *_table(
            ["Mức khó gán", "Lượt làm", "Tỷ lệ làm đúng thực tế"],
            [
                [level, v["responses"], v["mean_score"]]
                for level, v in section["actual_difficulty"].items()
            ],
        ),
        *[f"- {rule}" for rule in section["counting_rules"]],
        "",
    ]
