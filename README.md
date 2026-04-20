Requirement

Attached is a JSON file containing deliveries and VAT invoices.
The task is simple: write code to match the VAT invoices to deliveries.
There are many more VAT invoices than deliveries; most invoices don't match any of the included deliveries.
An important aspect of this problem is a low token budget.
Please try to explore the data and determine: where (if at all) do we need to use LLMs?

## Implementation

### Matching Strategy (No LLM Required)

The matching uses deterministic algorithms based on structured data fields:

1. **Dropoff Location ID** (40% weight) - Exact match on `dropoff_location_id`
2. **Pickup Location ID** (20% weight) - Exact match on `location_id` to `pickup_location_id`
3. **Date** (15% weight) - Matches invoice date OR release date against pickup OR dropoff date (±2 days tolerance)
4. **Truck Plate** (15% weight) - Normalized string matching (removes spaces, dots, dashes)
5. **Company** (5% weight) - Fuzzy string matching on company names
6. **Weight** (5% weight) - Tolerance-based matching (±10%)

### Results

- **680 VAT invoices** vs **10 deliveries**
- **3 matched** with 70% average confidence
- **677 unmatched** (expected - most invoices are for other deliveries not in dataset)

### Why No LLM Needed?

All matching criteria use structured fields:
- Location IDs are exact numeric matches
- Dates are parsed and compared arithmetically
- Truck plates and company names use deterministic normalization
- Weight comparisons are simple arithmetic

LLMs would add cost and latency without improving accuracy for this structured matching problem.

### Matching Effectiveness

**Working criteria:**
- Dropoff location: 3/3 matches (100%)
- Truck plate: 3/3 matches (100%)
- Date: 3/3 matches (100%)

**Non-contributing criteria:**
- Pickup location: 0 matches (location_id doesn't map to pickup_location_id)
- Company: 0 matches (invoice customer ≠ delivery broker company)
- Weight: 0 matches (invoice net_weight often NaN or 0)

## Usage

```bash
bun install
bun start
```

## Files

- `types.ts` (632B) - Minimal type definitions with only required fields
- `matcher.ts` (3.3KB) - Core matching logic with multi-date support
- `index.ts` (876B) - Main script and reporting
- `matches.json` - Output with matched invoice-delivery pairs
