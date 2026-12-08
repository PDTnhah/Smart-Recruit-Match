"""Runs notebooks/compare_allocation.ipynb headless (US-6.4 AC-11): `python -m allocsim.notebook`.

Every cell must run without error; outputs are not written back, since the results directory
already holds the numbers and charts.
"""

import nbformat
from nbclient import NotebookClient

from allocsim.engine import SIMULATION_DIR

NOTEBOOK = SIMULATION_DIR / "notebooks" / "compare_allocation.ipynb"


def main() -> None:
    notebook = nbformat.read(NOTEBOOK, as_version=4)
    client = NotebookClient(
        notebook,
        timeout=1800,
        kernel_name="python3",
        resources={"metadata": {"path": str(NOTEBOOK.parent)}},
    )
    client.execute()
    print(f"{NOTEBOOK.name}: {len(notebook.cells)} cells ran without error")


if __name__ == "__main__":
    main()
