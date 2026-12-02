from __future__ import annotations

from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

from src.risk.config import RouteRiskConfig


class RiskServiceError(ValueError):
    pass


_EPOCH = date(1970, 1, 1)

PREDICTION_COLUMNS = [
    "road_segment_id",
    "date",
    "anomaly_score",
    "risk_score",
    "risk_level",
]

# Only the feature columns that lookups return are loaded.
FEATURE_COLUMNS = [
    "road_segment_id",
    "date",
    "rainfall_1d",
    "rainfall_3d",
    "rainfall_7d",
    "slope",
    "landslides_5km",
]

FEATURE_VALUE_COLUMNS = FEATURE_COLUMNS[2:]


def _day_number(value: date) -> int:
    return (value - _EPOCH).days


def _day_to_date(day_number: int) -> date:
    return _EPOCH + timedelta(days=int(day_number))


def _optional_float(value: Any) -> float | None:
    return None if pd.isna(value) else float(value)


def _read_columns(path: Path, columns: list[str], label: str) -> pd.DataFrame:
    """Read only the needed columns, with compact segment ids and dates.

    road_segment_id becomes a pandas Categorical and date becomes an int32
    day number (days since 1970-01-01), instead of millions of Python
    string and date objects.
    """
    missing = set(columns) - set(pq.read_schema(path).names)
    if missing:
        raise RiskServiceError(f"{label} missing columns: {sorted(missing)}")

    table = pq.read_table(path, columns=columns)
    table = table.set_column(
        table.schema.get_field_index("date"),
        "date",
        table.column("date").cast(pa.date32()).cast(pa.int32()),
    )
    table = table.set_column(
        table.schema.get_field_index("road_segment_id"),
        "road_segment_id",
        table.column("road_segment_id").cast(pa.string()).dictionary_encode(),
    )
    return table.to_pandas()


class RiskService:
    def __init__(self, config: RouteRiskConfig | None = None) -> None:
        self.config = config or RouteRiskConfig.from_env()

        # Predictions joined with the returned feature columns, sorted by day.
        self._table: pd.DataFrame | None = None

        # day number -> (first row, end row) in self._table
        self._day_bounds: dict[int, tuple[int, int]] = {}

        self._available_dates: set[date] | None = None

    def load(self) -> None:
        """
        Load risk predictions and environmental features once and keep
        them in memory, organised so one day's rows can be sliced directly.
        """

        if self._table is not None:
            return

        predictions_path = self.config.predictions_path

        if not predictions_path.exists():
            raise RiskServiceError(
                f"Risk predictions file not found: {predictions_path}"
            )

        features_path = (
            predictions_path.parent / "risk_model_features.parquet"
        )

        if not features_path.exists():
            raise RiskServiceError(
                f"Risk model features file not found: {features_path}"
            )

        predictions = _read_columns(
            predictions_path, PREDICTION_COLUMNS, "Risk predictions"
        )
        predictions["risk_level"] = predictions["risk_level"].astype("category")

        features = _read_columns(
            features_path, FEATURE_COLUMNS, "Risk model features"
        )

        # Lookups only ever return features for segments that have a
        # prediction, so align the features to the prediction categories.
        segment_categories = predictions["road_segment_id"].cat.categories
        predictions["road_segment_id"] = predictions["road_segment_id"].cat.set_categories(segment_categories)
        features["road_segment_id"] = features["road_segment_id"].cat.set_categories(segment_categories)
        features = features[features["road_segment_id"].notna()]

        # The previous implementation used the first row when a
        # segment/date pair was duplicated; keep that behaviour.
        predictions = predictions.drop_duplicates(["date", "road_segment_id"], keep="first")
        features = features.drop_duplicates(["date", "road_segment_id"], keep="first")

        table = predictions.merge(
            features,
            on=["date", "road_segment_id"],
            how="left",
            sort=False,
        )
        del predictions, features

        # Stable sort keeps the file's row order within each day.
        table = table.sort_values("date", kind="stable").reset_index(drop=True)

        days = table["date"].to_numpy()
        unique_days, starts = np.unique(days, return_index=True)
        ends = np.append(starts[1:], len(days))

        self._day_bounds = {
            int(day): (int(start), int(end))
            for day, start, end in zip(unique_days, starts, ends)
        }
        self._available_dates = {_day_to_date(day) for day in self._day_bounds}
        self._table = table

    @property
    def available_date_range(self) -> tuple[date, date]:
        self.load()

        assert self._available_dates is not None

        return min(self._available_dates), max(self._available_dates)

    def parse_departure_date(self, departure_date: str) -> date:
        if not departure_date or not isinstance(departure_date, str):
            raise RiskServiceError(
                "departureDate is required and must be a string in YYYY-MM-DD format."
            )

        try:
            parsed = datetime.strptime(
                departure_date.strip(),
                "%Y-%m-%d"
            ).date()

        except ValueError as exc:
            raise RiskServiceError(
                f"Invalid departureDate format: expected YYYY-MM-DD, got '{departure_date}'."
            ) from exc

        self.load()

        assert self._available_dates is not None

        if parsed in self._available_dates:
            return parsed

        min_date, max_date = self.available_date_range

        # Prototype predictions cover a climatology year
        # (currently 2025).
        # Future planning dates reuse the same month/day
        # from that year.
        if parsed > max_date:
            try:
                analog = parsed.replace(year=max_date.year)
            except ValueError:
                analog = date(max_date.year, 2, 28)

            if analog in self._available_dates:
                return analog

        raise RiskServiceError(
            f"departureDate '{departure_date}' is not available in risk predictions. "
            f"Available range: {min_date.isoformat()} to {max_date.isoformat()}."
        )

    def _day_rows(self, departure_date: date) -> pd.DataFrame:
        """All rows for one date (a slice, not a scan of the whole year)."""
        assert self._table is not None

        bounds = self._day_bounds.get(_day_number(departure_date))
        if bounds is None:
            return self._table.iloc[0:0]

        start, end = bounds
        return self._table.iloc[start:end]

    def segment_ids_for_date(
        self,
        departure_date: date,
        limit: int | None = None,
    ) -> list[str]:
        """Segment ids that have a prediction on a date, in file order."""
        self.load()

        segment_ids = self._day_rows(departure_date)["road_segment_id"]
        if limit is not None:
            segment_ids = segment_ids.head(limit)

        return [str(segment_id) for segment_id in segment_ids]

    def lookup_segments(
        self,
        segment_ids: list[str],
        departure_date: date,
    ) -> dict[str, dict[str, Any] | None]:

        self.load()

        if not segment_ids:
            return {}

        day = self._day_rows(departure_date)

        # Each segment appears at most once per day, so the index is unique.
        positions = pd.Index(day["road_segment_id"]).get_indexer(
            pd.Index([str(segment_id) for segment_id in segment_ids])
        )

        anomaly_scores = day["anomaly_score"].to_numpy()
        risk_scores = day["risk_score"].to_numpy()
        risk_levels = day["risk_level"].to_numpy()
        feature_values = {
            column: day[column].to_numpy()
            for column in FEATURE_VALUE_COLUMNS
        }

        results: dict[str, dict[str, Any] | None] = {}

        for segment_id, position in zip(segment_ids, positions):

            if segment_id in results:
                continue

            # No risk prediction for this segment
            if position < 0:
                results[segment_id] = None
                continue

            result: dict[str, Any] = {
                "anomalyScore": float(anomaly_scores[position]),
                "riskScore": float(risk_scores[position]),
                "riskLevel": str(risk_levels[position]),
            }

            # Environmental features; None when missing for this segment.
            for column in FEATURE_VALUE_COLUMNS:
                result[column] = _optional_float(feature_values[column][position])

            results[segment_id] = result

        return results

    def get_segment_history(
        self,
        segment_id: str,
        start_date: date,
        end_date: date,
    ) -> list[dict[str, Any]]:

        self.load()

        assert self._table is not None

        if start_date > end_date:
            raise RiskServiceError(
                "startDate cannot be after endDate."
            )

        table = self._table

        history = table[
            (table["road_segment_id"] == segment_id)
            & (table["date"] >= _day_number(start_date))
            & (table["date"] <= _day_number(end_date))
        ]

        if history.empty:
            return []

        history = history.sort_values("date", kind="stable")

        return [
            {
                "date": _day_to_date(day_number).isoformat(),
                "riskScore": float(risk_score),
                "riskLevel": str(risk_level),
                "anomalyScore": float(anomaly_score),
            }
            for day_number, risk_score, risk_level, anomaly_score in zip(
                history["date"].to_numpy(),
                history["risk_score"].to_numpy(),
                history["risk_level"].to_numpy(),
                history["anomaly_score"].to_numpy(),
            )
        ]


_SERVICE: RiskService | None = None


def get_risk_service() -> RiskService:
    global _SERVICE

    if _SERVICE is None:
        _SERVICE = RiskService()
        _SERVICE.load()

    return _SERVICE
