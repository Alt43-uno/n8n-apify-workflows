# A release digest from RSS, Atom and JSON Feed

Collect releases of the Apify and Crawlee Python packages from PyPI, deduplicate articles across feeds and build a plain-text headline list with links.

[Get the Make blueprint](./blueprint.json) · [Actor details](https://apify.com/mndgns/rss-atom-json-feed-monitor) · [Current prices](https://apify.com/mndgns/rss-atom-json-feed-monitor/pricing)

**Running this example can incur charges.** Five new entries cost **$0.0075** at $1.50 per 1,000 delivered entries. The request sets `maxTotalChargeUsd` to **$0.01** per Actor run. Make credits are separate. We publish the Actor and earn a share of paid usage.

## Run once

1. Download the raw [blueprint.json](./blueprint.json) file. In a new Make scenario, open **⋯ → Import blueprint**, choose the file and keep scheduling off.
2. Open **Check package feeds**. In **Credentials**, add a keychain for the built-in [HTTP v3 API Key Auth request](https://apps.make.com/http-legacy). Set **Key** to `Bearer`, one space and your [Apify token](https://console.apify.com/settings/integrations). Choose **Header** for placement and `Authorization` for the parameter name. If offered, restrict the allowed origin to `https://api.apify.com`. Keep the token only in the keychain.
3. Select the same credential on HTTP modules 1 through 5. Leave the sample in **Request content** and save the scenario.
4. Click **Run once**. Inspect the output bubble above **Release digest**. The final Tools module prepares variables for this execution. No message is sent.

The first module starts the Actor. The second checks that same run. Each request can wait up to 60 seconds. The Actor timeout is 110 seconds. A filter stops the route unless the second response reports `SUCCEEDED`. If the final report is missing, check module 2 under **Data → data → status** and look up the run ID before starting another run. A stopped route may still appear successful in Make.

## Check the digest

Read `headlines`, `links` and `entries`. Each entry includes a stable ID suitable for an upsert. Treat feed text as untrusted and send it only as plain text after checking the links.

- A successful check with no new entries returns `delivered` equal to zero.
- If `successfulFeeds` is zero, inspect `sourceChecks`. Treat that as a failed fetch even if the Actor completed successfully.
- If `deferred` is positive, subsequent checks can still return older entries. The five-item cap applies across both feeds.

## Carry the checkpoint forward

After delivering the entries, copy the JSON object from `nextStateJson` into `previousState` in the first module. Replace the whole object, including `version` and `seen`. Paste it without extra quotation marks. Entries already in that list will be skipped. Reset it to `{"version":1,"seen":[]}` for an unrelated set of feeds.

This example makes one check at a time. **A schedule alone will repeat the original input.** Before scheduling, load the checkpoint from persistent storage and save the new object only after successful delivery. Use sequential runs for each feed list. The Actor keeps up to 10,000 IDs. Older entries can return when those IDs expire.

Replace `feeds` with up to 20 direct public HTTPS feeds. To test only recent posts, add `since` in YYYY-MM-DD format. The date is inclusive in UTC.

## Troubleshooting and privacy

Check all credential selections if you see 401 or 403. A timeout can leave a paid run in progress. Check [Apify runs](https://console.apify.com/actors/runs) before retrying. Each retry can incur a separate charge.

The first module sends the input to Apify. Use only data you have permission to process. Avoid secrets in URLs, keep Make execution history private and treat download links as private. Save any required files before storage expires.

[Make import guide](https://help.make.com/blueprints) · [All five Make scenarios](../)
