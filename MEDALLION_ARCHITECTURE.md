# Medallion Architecture

The **medallion architecture** is a data design pattern used to organize data
in a lakehouse. It progressively improves the structure and quality of data as
it flows through three layers: **Bronze**, **Silver**, and **Gold**. Each layer
is often called a "medal" quality tier.

```
 ┌──────────┐      ┌──────────┐      ┌──────────┐
 │  BRONZE  │ ───▶ │  SILVER  │ ───▶ │   GOLD   │
 │   raw    │      │ cleaned  │      │ curated  │
 └──────────┘      └──────────┘      └──────────┘
```

## Bronze — Raw

- Landing zone for source data, ingested "as-is".
- Data is kept in its original format with little to no transformation.
- Acts as an immutable historical record you can always reprocess from.
- Typical contents: raw events, API dumps, CSV/JSON files, database extracts.

## Silver — Cleaned & Conformed

- Data is cleansed, deduplicated, and validated.
- Schemas are enforced and types are standardized.
- Tables from multiple sources are joined and conformed into a consistent model.
- Suitable for analysts and data scientists doing exploration.

## Gold — Curated & Business-Ready

- Aggregated, business-level tables optimized for consumption.
- Modeled for specific use cases: reporting, dashboards, ML features.
- High quality and trusted; feeds BI tools and downstream applications.

## Why Use It?

| Benefit | Description |
| --- | --- |
| **Incremental quality** | Each layer refines the data further. |
| **Reprocessability** | Raw data in Bronze can rebuild downstream layers. |
| **Separation of concerns** | Ingestion, cleaning, and business logic are decoupled. |
| **Clear lineage** | Easy to trace data from source to consumption. |

## Typical Flow

1. **Ingest** source data into **Bronze** with minimal changes.
2. **Transform** and clean it into **Silver** with enforced schemas.
3. **Aggregate** it into **Gold** tables tailored to business needs.
4. **Serve** Gold data to BI tools, reports, and ML models.
