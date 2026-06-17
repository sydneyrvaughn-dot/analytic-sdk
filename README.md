# Analytics Pipeline: Hybrid SDK & Inspector

This project implements a "Fast Lane, Safe Destination" analytics architecture. It bridges the gap between developer velocity and data integrity by combining static TypeScript enforcement with robust server-side runtime validation.

## Architecture Design

### 1. Hybrid Type Enforcement
* **Compile-Time (Developer UX):** Uses a "Loosely Strict" TypeScript pattern (`string & {}`). Developers get autocomplete for known events but retain the ability to track experimental events without compiler errors.
* **Run-Time (Data Integrity):** Every event is parsed against its schema via **Zod** at the server boundary. We guarantee that data landing in the Warehouse is 100% compliant.

### 2. Zero-Configuration DOM Context
We use the **HTML Data Attribute Pattern**:
* The SDK uses an event delegation listener to crawl the DOM.
* It automatically captures context from `data-analytics-location` and `data-analytics-label` attributes.
* *Benefit:* Business logic stays clean, and tracking context is enriched at the infrastructure level.

### 3. "Dead Letter Queue" (DLQ) Strategy
We use an "always-accepting" gateway pattern:
* Every event returns `200 OK` to ensure no data is dropped.
* **Valid events** are routed to the Production Warehouse.
* **Invalid/Unknown events** are routed to a Dead Letter Queue with schema validation errors and full debugging context.

### 4. Diagnostic Ergonomics
The built-in Inspector includes:
* **Session Isolation:** Filter the stream by `session_id` to trace user journeys.
* **Structured Filtering:** Status-based toggling (`all`, `valid`, `invalid`, `unknown`).
* **Visual Diffing:** Clear feedback on why a payload failed schema validation.

![Analytics Pipeline Diagram](https://your-diagram-url.com/pipeline-flow.png)