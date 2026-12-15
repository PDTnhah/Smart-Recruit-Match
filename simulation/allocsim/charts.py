"""Charts of an experiment (US-6.4 AC-10, AC-11): static PNGs for the thesis report.

Five methods in categorical slots 1-5 (validated for adjacent pairs: CVD ΔE 11.8, normal 20.5);
four of them sit below 3:1 contrast on white, so each method also has its own marker shape and
the numbers are in report.md. Every figure carries the scenario id and the config hash.
"""

from collections.abc import Sequence
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.ticker import PercentFormatter  # noqa: E402

from allocsim.metrics import METRICS  # noqa: E402

METHODS = (
    "deferred_acceptance",
    "free_application",
    "greedy_pairs",
    "global_optimum",
    "global_assignment",
)
LABELS = {
    "deferred_acceptance": "Deferred Acceptance",
    "free_application": "Tự do ứng tuyển",
    "greedy_pairs": "Tham lam theo cặp",
    "global_optimum": "Tối ưu toàn cục (ILP)",
    "global_assignment": "Tối ưu toàn cục (engine)",
}
COLORS = {
    "deferred_acceptance": "#257de0",
    "free_application": "#f47230",
    "greedy_pairs": "#00b894",
    "global_optimum": "#f2a600",
    "global_assignment": "#ee7fac",
}
MARKERS = {
    "deferred_acceptance": "o",
    "free_application": "s",
    "greedy_pairs": "^",
    "global_optimum": "D",
    "global_assignment": "v",
}
TITLES = {
    "fill_rate_capacity": "Tỷ lệ lấp đầy (theo C_j)",
    "fill_rate_quota": "Tỷ lệ lấp đầy (theo chỉ tiêu)",
    "placed_rate": "Tỷ lệ SV có đề cử",
    "nv1_rate": "Tỷ lệ vào NV1",
    "top3_rate": "Tỷ lệ vào top-3",
    "received_ratio_std": "Độ lệch chuẩn hồ sơ / chỉ tiêu",
    "blocking_pairs": "Số cặp bất ổn định",
    "total_s_final": "Tổng S_final của các cặp được xếp",
}
PERCENT = {"fill_rate_capacity", "fill_rate_quota", "placed_rate", "nv1_rate", "top3_rate"}

TEXT = "#191919"
TEXT_SECONDARY = "#666666"
GRID = "#e7e7e7"
AXIS = "#c2c2c2"

plt.rcParams.update(
    {
        "font.family": "DejaVu Sans",  # ships with matplotlib: same glyphs, same bytes everywhere
        "font.size": 9,
        "text.color": TEXT,
        "axes.edgecolor": AXIS,
        "axes.labelcolor": TEXT_SECONDARY,
        "xtick.color": TEXT_SECONDARY,
        "ytick.color": TEXT_SECONDARY,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "figure.facecolor": "#ffffff",
        "axes.facecolor": "#ffffff",
    }
)


def format_value(metric: str, value: float) -> str:
    if metric in PERCENT:
        return f"{value:.1%}"
    return f"{value:.3f}" if metric == "received_ratio_std" else f"{value:g}"


def _style(ax, metric: str) -> None:
    ax.set_title(TITLES[metric], loc="left", fontsize=10, color=TEXT)
    ax.grid(axis="y", color=GRID, linewidth=0.8, linestyle="-")
    ax.set_axisbelow(True)
    if metric in PERCENT:
        ax.yaxis.set_major_formatter(PercentFormatter(xmax=1, decimals=0))


def _caption(fig, scenario_id: str, config_hash: str, note: str) -> None:
    fig.text(
        0.01,
        0.01,
        f"{scenario_id} · cấu hình {config_hash} · {note}",
        fontsize=7,
        color=TEXT_SECONDARY,
    )


def _lines(ax, summary: Sequence[dict], metric: str) -> None:
    for method in METHODS:
        points = sorted((row["skew"], row[metric]) for row in summary if row["method"] == method)
        ax.plot(
            [x for x, _ in points],
            [y for _, y in points],
            color=COLORS[method],
            linewidth=2,
            marker=MARKERS[method],
            markersize=7,
            markeredgecolor="#ffffff",
            markeredgewidth=1.5,
            solid_joinstyle="round",
            solid_capstyle="round",
            label=LABELS[method],
        )
    ax.set_xticks(sorted({row["skew"] for row in summary}))
    ax.set_xlabel("Mức lệch về JD hot (skew)")


def _bars(ax, summary: Sequence[dict], metric: str) -> None:
    values = {row["method"]: row[metric] for row in summary}
    positions = range(len(METHODS))
    bars = ax.bar(
        positions,
        [values[m] for m in METHODS],
        width=0.55,
        color=[COLORS[m] for m in METHODS],
        edgecolor="#ffffff",
        linewidth=2,
    )
    for bar, method in zip(bars, METHODS, strict=True):
        ax.annotate(
            format_value(metric, values[method]),
            (bar.get_x() + bar.get_width() / 2, bar.get_height()),
            xytext=(0, 2),
            textcoords="offset points",
            ha="center",
            fontsize=8,
            color=TEXT,
        )
    ax.set_xticks(list(positions), [LABELS[m] for m in METHODS], rotation=20, ha="right")


def draw(
    summary: Sequence[dict], out_dir: Path, scenario_id: str, config_hash: str, note: str
) -> list[str]:
    """One PNG per metric and one overview; lines over skew levels, bars for a single scenario."""
    out_dir.mkdir(parents=True, exist_ok=True)
    sweep = len({row["skew"] for row in summary}) > 1
    plot = _lines if sweep else _bars
    written = []

    for metric in METRICS:
        fig, ax = plt.subplots(figsize=(6.4, 4.2), dpi=150)
        plot(ax, summary, metric)
        _style(ax, metric)
        if sweep:  # below the axis, never over a line
            handles, labels = ax.get_legend_handles_labels()
            fig.legend(
                handles,
                labels,
                loc="lower center",
                bbox_to_anchor=(0.5, 0.05),
                ncol=3,
                frameon=False,
                fontsize=8,
                labelcolor=TEXT,
            )
        fig.tight_layout(rect=(0, 0.16 if sweep else 0.04, 1, 1))
        _caption(fig, scenario_id, config_hash, note)
        name = f"{metric}.png"
        fig.savefig(out_dir / name, metadata={"Software": None})
        plt.close(fig)
        written.append(name)

    fig, axes = plt.subplots(2, 4, figsize=(16, 7.5), dpi=120)
    for ax, metric in zip(axes.flat, METRICS, strict=True):
        plot(ax, summary, metric)
        _style(ax, metric)
    handles, labels = axes.flat[0].get_legend_handles_labels()
    if sweep:
        fig.legend(
            handles, labels, loc="upper center", ncol=len(METHODS), frameon=False, labelcolor=TEXT
        )
    fig.tight_layout(rect=(0, 0.03, 1, 0.95 if sweep else 1))
    _caption(fig, scenario_id, config_hash, note)
    fig.savefig(out_dir / "overview.png", metadata={"Software": None})
    plt.close(fig)
    written.append("overview.png")
    return written
