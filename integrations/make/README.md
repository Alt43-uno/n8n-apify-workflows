# Make blueprints for five Apify Actors

Download one JSON file, connect an Apify keychain in Make and run the example once. Each scenario produces one review bundle in **Tools → Set multiple variables**. Inspect the bundle before adding any delivery step.

| Guide | Blueprint | Output | Apify cap per run |
| --- | --- | --- | ---: |
| [Supplier prices](./prices/) | [JSON](./prices/blueprint.json) | Changed, new and missing SKUs with before/after rows | $0.02 |
| [PDF extraction](./pdf/) | [JSON](./pdf/blueprint.json) | Text, page citations, OCR and skipped pages | $0.03 |
| [Feed digest](./rss/) | [JSON](./rss/blueprint.json) | Headlines, links, source checks and a checkpoint | $0.01 |
| [Bulk downloads](./zip/) | [JSON](./zip/blueprint.json) | ZIP, manifest, duplicate indexes and file hashes | $0.02 |
| [Video storyboard](./video/) | [JSON](./video/blueprint.json) | Contact sheet, timecodes and opening cut count | $0.024 |

The blueprints are free to download. We publish the linked Actors and earn a share of paid usage. **Running a sample can incur charges.** Each scenario starts one paid Actor run with an explicit `maxTotalChargeUsd` cap. Make credits are separate.

## First import

1. Open a JSON link above and choose **Download raw file** on GitHub. In a new, unscheduled scenario, use [Import blueprint](https://help.make.com/blueprints).
2. Open the first [HTTP v3 API Key Auth request](https://apps.make.com/http-legacy). In **Credentials**, add a keychain. Set placement to **Header**, parameter name to `Authorization`, and the key to `Bearer` followed by a space and your [Apify API token](https://console.apify.com/settings/integrations). Restrict the origin to `https://api.apify.com` where supported. Select this credential on every HTTP module. No credential ID is bundled.
3. Save the scenario with scheduling off. Select **Run once** and inspect the final Tools module. The [price example](./prices/) uses synthetic data and returns three differences.

For prices, PDF, RSS and ZIP, the scenario [starts an Actor](https://docs.apify.com/api/v2/actors-runs-post), [checks the same run](https://docs.apify.com/api/v2/actor-run-get) and reads results only on success. If the route stops after module 2, inspect its status and run ID. The video example reads the [synchronous output](https://docs.apify.com/api/v2/actor-run-sync-post). Check [Apify runs](https://console.apify.com/actors/runs) before repeating a timed-out request.

The RSS and ZIP templates return state you can copy into your next input. They do not configure persistent storage or a schedule. Keep signed download links, execution logs and input data private.

## Verification

The example inputs were checked against all five Actor input schemas. Local checks covered JSON structure, mapped results, request caps and credential handling. Import and execution inside an authenticated Make workspace remain unverified.
