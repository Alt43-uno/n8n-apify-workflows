# Compare supplier prices by SKU without delisting missing products

Yesterday a supplier listed three products. Today one price fell 20%, another rose by a cent and a third SKU disappeared. A buyer needs a shortlist of price changes. The inventory team needs evidence that the export was complete before it removes anything.

We publish the paid comparison Actor and earn from usage. The n8n workflow is free to download. Running either example sends the supplied snapshots to Apify.

## Reproduce the buying decision

The [paid price comparison example](https://apify.com/mndgns/dataset-diff-price-changes/examples/compare-supplier-price-lists) uses two small snapshots. Paste this input into the Actor to reproduce it.

```json
{
  "previousRows": [
    {"sku": "A42", "price": 25},
    {"sku": "B18", "price": 14},
    {"sku": "C27", "price": 50}
  ],
  "currentRows": [
    {"sku": "A42", "price": 20},
    {"sku": "B18", "price": 14.01},
    {"sku": "D35", "price": 18}
  ],
  "keyFields": ["sku"],
  "numericFields": ["price"],
  "minAbsoluteDelta": 0.05
}
```

The report contains three changes.

| SKU | Evidence | Suggested action |
| --- | --- | --- |
| A42 | `deltas.price.absolute` is −5 and `deltas.price.percent` is −20 | Review the buying opportunity |
| C27 | `removed` means absent from today’s snapshot | Check export coverage |
| D35 | `added` means absent from yesterday’s snapshot | Review a possible new product |

B18 contributes to the unchanged count. Its 0.01 move is smaller than the 0.05 threshold. A move of exactly 0.05 counts. The threshold is measured in the same units as the prices, so normalize currency and package size before comparing.

## Try breaking the input

Delete D35 from the current list and compare the output. The result still looks plausible. The Actor has no way to infer that the last line of your inline list was lost. A report can cover every supplied row while the supplier export itself is incomplete.

For a real job, keep the supplier’s expected count from a separate manifest. Check the export date, region and number of unique SKUs as well. A repeated page can make the total look correct.

For public CSV downloads, replace the two arrays with `previousUrl` and `currentUrl` and supply `previousExpectedRows` and `currentExpectedRows`. Exclude the CSV header. Mismatched counts stop the comparison. Keep leading zeros in SKUs by using strings. Use a composite key such as `["market", "sku"]` when the same SKU is sold in multiple markets.

## Separate price alerts from inventory review

Save the [supplier workflow JSON](https://raw.githubusercontent.com/Alt43-uno/n8n-apify-workflows/main/flows/prices/workflow.json) and manually select **Import from File** in n8n. Set up one Header Auth credential with header name `Authorization` and value `Bearer`, a space and your Apify token. Assign it to **Compare price lists** and **Fetch changed rows**.

Execute the manual trigger, then open **Supplier price report**. The workflow only outputs a report. To flag discounts of at least 10%, add an IF node after it, use the following expression and select **is true**.

```js
{{ $json.complete && $json.priceDrops.some(item => item.percent !== null && item.percent <= -10) }}
```

The percentage is undefined for a previous price of zero. Route these rows to a reviewer. Keep `missingProducts` separate from buying alerts.

If `complete` is false, read `page.nextOffset`. When a continuation is available, keep both snapshots fixed and repeat with the returned offset. Combine the pages before ranking the entire list. Each page starts a separate comparison.

## Check the economics

The [base price](https://apify.com/mndgns/dataset-diff-price-changes/pricing) is $0.40 per 1,000 returned rows. The sample costs **$0.0012**. The template sets a 50-row limit and a $0.02 event cap per run. Each snapshot is limited to 20,000 rows. URL downloads have an 8 MiB limit per side.

If you already hold two small tables in n8n and only need a list of differences, try its built-in [Compare Datasets node](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.comparedatasets/). The extra service earns its place when you need price tolerances, percentage changes and a downloadable change file together.
