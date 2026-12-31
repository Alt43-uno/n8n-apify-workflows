# Supplier price changes by SKU

Match two exports by SKU even when the row order changes. Review added, missing and repriced products in separate lists and keep the original rows for an audit.

[Get the Make blueprint](./blueprint.json) · [Actor details](https://apify.com/mndgns/dataset-diff-price-changes) · [Current prices](https://apify.com/mndgns/dataset-diff-price-changes/pricing)

**Running this example can incur charges.** The three example changes cost **$0.0012** at $0.40 per 1,000 returned rows. The request sets `maxTotalChargeUsd` to **$0.02** per Actor run. Make credits are separate. We publish the Actor and earn a share of paid usage.

## Run once

1. Download the raw [blueprint.json](./blueprint.json) file. In a new Make scenario, open **⋯ → Import blueprint**, choose the file and keep scheduling off.
2. Open **Compare supplier lists**. In **Credentials**, add a keychain for the built-in [HTTP v3 API Key Auth request](https://apps.make.com/http-legacy). Set **Key** to `Bearer`, one space and your [Apify token](https://console.apify.com/settings/integrations). Choose **Header** for placement and `Authorization` for the parameter name. If offered, restrict the allowed origin to `https://api.apify.com`. Keep the token only in the keychain.
3. Select the same credential on HTTP modules 1 through 4. Leave the sample in **Request content** and save the scenario.
4. Click **Run once**. Inspect the output bubble above **Price review**. The final Tools module prepares variables for this execution. No message is sent.

The first module starts the Actor. The second checks that same run. Each request can wait up to 60 seconds. The Actor timeout is 110 seconds. A filter stops the route unless the second response reports `SUCCEEDED`. If the final report is missing, check module 2 under **Data → data → status** and look up the run ID before starting another run. A stopped route may still appear successful in Make.

## What to look for

| SKU | Previous | Current | Report |
| --- | ---: | ---: | --- |
| A42 | 25.00 | 20.00 | `changedSkus` and a −20% price delta |
| B18 | 14.00 | 14.01 | Omitted by the 0.05 threshold |
| C27 | 50.00 | — | `missingSkus` |
| D35 | — | 18.00 | `newSkus` |

Use `reviewRows` with a Make Iterator to review each difference. Changed prices have `before.price`, `after.price` and `deltas.price.percent`. A previous price of zero has no percentage. Use `csvUrl` or `jsonUrl` to download this batch.

## Use your own exports

Replace `previousRows` and `currentRows` in the first module. Keep the field names `sku` and `price` or update both the comparison settings and the final mappings. The sample rejects duplicate keys. If you include extra columns, a change to one of them can also put the SKU in `changedSkus`. Check `changedFields` before acting on a price.

The summary counts all eligible differences. The lists only cover this batch of up to 50. If `truncated` is true, use `nextOffset` as the new `offset` with the same input snapshots. A missing offset on a truncated report calls for a budget review. Verify that the current export is complete before treating a missing SKU as discontinued.

## Troubleshooting and privacy

Check all credential selections if you see 401 or 403. A timeout can leave a paid run in progress. Check [Apify runs](https://console.apify.com/actors/runs) before retrying. Each retry can incur a separate charge.

The first module sends the input to Apify. Use only data you have permission to process. Avoid secrets in URLs, keep Make execution history private and treat download links as private. Save any required files before storage expires.

[Make import guide](https://help.make.com/blueprints) · [All five Make scenarios](../)
