# Track Python package releases in Google Sheets with n8n

A small automation team can keep one shared log of Apify SDK and Crawlee releases from PyPI. Each manual check reads the IDs already in the sheet and appends up to five new releases across both feeds. Filtering the log by package makes it easy to spot which client projects need a compatibility review.

[Download the workflow](workflow.json) · [Get the header row](sample.csv) · [Inspect the PyPI example on Apify](https://apify.com/mndgns/rss-atom-json-feed-monitor/examples/track-python-package-releases)

**Cost and disclosure.** We publish the [paid RSS, Atom and JSON Feed Monitor](https://apify.com/mndgns/rss-atom-json-feed-monitor) and earn from its use. Importing this file does not start a run. Each full manual execution can start one Actor run with `maxTotalChargeUsd=0.01`. Five delivered entries at the [base rate](https://apify.com/mndgns/rss-atom-json-feed-monitor/pricing) of $0.0015 cost $0.0075 in item charges. An empty batch generates no item charges. Check current pricing before use. The Actor cap applies per run and excludes external service costs.

## Set up a release log

1. Create a blank, private Google spreadsheet with a dedicated tab named **Releases**. Import [sample.csv](sample.csv) into this tab starting at A1 using a comma separator. It contains only the header. Keep all seven columns together and leave the rest of the tab empty.
2. Save [workflow.json](workflow.json) locally. In n8n, choose **Import from File**. The workflow has only a manual trigger and uses built-in nodes.
3. In **Feed settings**, paste the spreadsheet ID between the quotes for `spreadsheetId`. In a Google Sheets URL this is the part between `/d/` and `/edit`. To skip older releases, set `since` to a UTC date in `YYYY-MM-DD` format. That filter also excludes undated entries.
4. Select a Google Sheets OAuth2 API credential with edit access in **Read Releases** and **Append Releases**. Both are HTTP Request nodes using a predefined credential.
5. Create one n8n Header Auth credential with name `Authorization` and value `Bearer` followed by a space and your Apify token. Select it on **Start feed monitor**, **Wait for same run**, **Read source report**, **Read state.json** and **Read new entries**. Keep tokens out of the JSON, sheet and URLs.
6. Execute the entire workflow once. Inspect **Delivery report** and verify that column G matches its `runId`. Run again only after the first execution finishes.

## Read the result

- `saved` means Sheets acknowledged the [append request](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/append) and returned matching cell values. Within each batch, older entries appear first. A later batch can contain earlier releases.
- `no_new_rows` skips the append. Check `successfulFeeds` against the two configured sources and read `warnings` before concluding there were no releases. If every source fails, the workflow stops.
- `deferred` counts additional matches in the current feed snapshots. A second run can deliver those entries if the publishers still list them. New runs each have their own budget.

## How the sheet prevents repeats

Column A stores `rss:` followed by the Actor's 64-character entry ID. Each run reconstructs `previousState.seen` from this column. The workflow checks the dataset against the Actor's counts and `state.json` before writing. This works during manual testing because the sheet holds the history. The workflow sends feed settings and previous IDs to Apify. It keeps spreadsheet contents and the spreadsheet ID out of the Actor input.

Keep **one writer** per tab. Concurrent executions can both read the same old IDs. Use a separate tab for analysis or annotations. Blank rows, repeated IDs, missing run IDs and formula-like cells in the log can stop the workflow before the Actor call. If the next batch could exceed 10,000 IDs, archive older rows first. Keep IDs for entries still visible in any monitored feed. Removing their rows can make them billable again.

If a request times out, inspect the Apify run, its dataset and the existing sheet first. A failed Sheets write can follow a successful paid Actor run. Retrying the append alone can duplicate rows. If the entries were never saved, a fresh execution may incur charges for them again.

## Adapt to another publisher

In **Feed settings**, supply 1–20 authorized public HTTPS feeds with simple paths. Avoid private data, credentials, query strings and fragments. Set `maxItems` between 1 and 5. The optional `include` and `exclude` lists match plain text across titles, summaries and tags. Start a separate spreadsheet when histories need to stay independent.

Only plain HTTPS release links on exact hosts in `allowedLinkHosts` reach column E. The default is `pypi.org`. Use an empty list to suppress release links. The workflow never visits the article URLs. It writes [RAW cell values](https://developers.google.com/workspace/sheets/api/reference/rest/v4/ValueInputOption), neutralizes common formula prefixes and breaks up web URL schemes in publisher text. Review links before opening them.

## Verification

Tested import and export with n8n 2.50.22. Local API fixtures covered two new releases, a disallowed URL, formula-like text, a repeat with zero new rows and a malformed log blocked before the Actor request. These checks used local endpoints with authentication disabled on the test copy. Live Google OAuth and paid Actor execution remain unverified.
