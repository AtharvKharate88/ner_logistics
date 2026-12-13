"""Shrink an existing road_graph.joblib to the edge fields routing uses.

Older graphs store 11 fields per edge (osm_id, highway, surface, speed_kmh,
duplicate distance/weight values and a two-point geometry list). Routing only
reads road_segment_id, length_km and travel_time_h; edge geometry is rebuilt
from the node ids. This rewrites the graph without rebuilding it from
roads.geojson. node_index.parquet is unchanged.

Usage (from route-engine/):
    python scripts/slim_graph.py
The original file is kept as data/graph/road_graph.full.joblib.
"""
from __future__ import annotations

import shutil
import sys
import time
from pathlib import Path

import joblib
import networkx as nx

ROOT = Path(__file__).resolve().parents[1]
GRAPH_PATH = ROOT / "data" / "graph" / "road_graph.joblib"
BACKUP_PATH = ROOT / "data" / "graph" / "road_graph.full.joblib"

KEEP_FIELDS = ("road_segment_id", "length_km", "travel_time_h")


def slim_edges(graph: nx.DiGraph) -> int:
    """Drop every edge field except KEEP_FIELDS, in place. Returns edges changed."""
    changed = 0
    for _, _, data in graph.edges(data=True):
        missing = [field for field in KEEP_FIELDS if field not in data]
        if missing:
            raise ValueError(f"Edge is missing required fields: {missing}")
        if len(data) == len(KEEP_FIELDS):
            continue
        kept = {field: data[field] for field in KEEP_FIELDS}
        data.clear()
        data.update(kept)
        changed += 1
    return changed


def main() -> None:
    if not GRAPH_PATH.exists():
        sys.exit(f"Graph not found: {GRAPH_PATH}")

    if not BACKUP_PATH.exists():
        print(f"Backing up original graph to {BACKUP_PATH.name}")
        shutil.copy2(GRAPH_PATH, BACKUP_PATH)

    started = time.perf_counter()
    print("Loading graph...")
    graph = joblib.load(GRAPH_PATH)
    print(f"Loaded {graph.number_of_nodes():,} nodes, {graph.number_of_edges():,} edges "
          f"in {time.perf_counter() - started:.0f}s")

    changed = slim_edges(graph)
    print(f"Slimmed {changed:,} edges")

    print("Saving...")
    joblib.dump(graph, GRAPH_PATH, compress=3)
    print(f"Saved {GRAPH_PATH} ({GRAPH_PATH.stat().st_size / 1e6:.0f} MB)")


if __name__ == "__main__":
    main()
