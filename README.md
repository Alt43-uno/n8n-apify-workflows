# Workflow Lab · Apify examples for n8n, Make and AI agents

**[Try the browser demos](https://alt43-uno.github.io/n8n-apify-workflows/)** · [Workflow downloads](https://alt43-uno.github.io/n8n-apify-workflows/resources.html) · [Release archive](https://github.com/Alt43-uno/n8n-apify-workflows/releases/latest)

Start with a local example. Try a supplier ZIP, compare prices by SKU, export video markers, inspect OCR citations or deduplicate an RSS feed. The browser demos run on your device with no API key. Live Apify runs can cost money.

| Task | Browser guide | Make | n8n with Google | Agent skill |
| --- | --- | --- | --- | --- |
| Pack new supplier images | [ZIP demo and video](https://alt43-uno.github.io/n8n-apify-workflows/supplier-images-to-zip.html) | [ZIP](integrations/make/zip/) | [Catalog to Drive](integrations/n8n/catalog/) | [Supplier](skills/apify-supplier-asset-delta/) |
| Compare supplier prices | [Price changes](https://alt43-uno.github.io/n8n-apify-workflows/compare-prices-by-sku.html) | [SKU comparison](integrations/make/prices/) | [Catalog to Drive](integrations/n8n/catalog/) | [Supplier](skills/apify-supplier-asset-delta/) |
| Cite scanned documents | [PDF demo and video](https://alt43-uno.github.io/n8n-apify-workflows/pdf-ocr-to-markdown.html) | [PDF](integrations/make/pdf/) | [Sheets to Markdown](integrations/n8n/pdf/) | [Citations](skills/apify-pdf-citation-audit/) |
| Find video cuts | [Shots demo and video](https://alt43-uno.github.io/n8n-apify-workflows/video-contact-sheet.html) | [Storyboard](integrations/make/video/) | [Sheets to contact sheet](integrations/n8n/video/) | [Opening review](skills/apify-video-opening-review/) |
| Log new releases | [Feed deduplication](https://alt43-uno.github.io/n8n-apify-workflows/rss-feed-deduplication.html) | [RSS](integrations/make/rss/) | [Feed to Sheets](integrations/n8n/rss/) | — |

See the [Google workflow setup](integrations/n8n/), [Make import notes](integrations/make/) and [offline skill previews](skills/). The five [written guides](guides/) include example inputs, results and budget calculations. Use fictional data on the first run. The new Google workflows were tested using local API substitutes. Make Cloud import and live Google OAuth remain unverified.

## Five standalone n8n workflows

Compare supplier price lists, turn scanned PDFs into searchable passages, collect new feed entries, audit a ZIP download or review the first three seconds of a video ad. Each workflow uses built-in n8n nodes and includes a small example you can run manually.

**[Download all five templates](https://github.com/Alt43-uno/n8n-apify-workflows/releases/latest/download/n8n-apify-workflows.zip)** · [Report a problem](https://github.com/Alt43-uno/n8n-apify-workflows/issues)

The workflow files are free to download. **The Apify Actors charge for results.** We publish these Actors and earn a share of paid usage. Check the linked prices before executing a workflow. Your n8n provider may also charge for executions.

### Choose a workflow

| Guide and sample output | Import file | Actor rate per 1,000 results | Event budget per run |
| --- | --- | ---: | ---: |
| [Compare two price lists by SKU](flows/prices/) · price drops, increases, new and missing products | [JSON](https://raw.githubusercontent.com/Alt43-uno/n8n-apify-workflows/main/flows/prices/workflow.json) | [$0.40 per 1,000 rows](https://apify.com/mndgns/dataset-diff-price-changes/pricing) | $0.02 |
| [Extract PDF text and OCR](flows/pdf/) · Markdown chunks with page citations | [JSON](https://raw.githubusercontent.com/Alt43-uno/n8n-apify-workflows/main/flows/pdf/workflow.json) | [$3 per 1,000 pages](https://apify.com/mndgns/pdf-text-ocr-pages/pricing) | $0.03 |
| [Build a daily RSS, Atom or JSON Feed digest](flows/rss/) · new items and source failures | [JSON](https://raw.githubusercontent.com/Alt43-uno/n8n-apify-workflows/main/flows/rss/workflow.json) | [$1.50 per 1,000 entries](https://apify.com/mndgns/rss-atom-json-feed-monitor/pricing) | $0.01 |
| [Download files into a ZIP](flows/zip/) · duplicate checks, skipped files and hashes | [JSON](https://raw.githubusercontent.com/Alt43-uno/n8n-apify-workflows/main/flows/zip/workflow.json) | [$2 per 1,000 files](https://apify.com/mndgns/bulk-file-downloader-delta-zip/pricing) | $0.02 |
| [Create a video storyboard](flows/video/) · timestamped shots, a contact sheet and JPEGs | [JSON](https://raw.githubusercontent.com/Alt43-uno/n8n-apify-workflows/main/flows/video/workflow.json) | [$2 per 1,000 frames](https://apify.com/mndgns/video-shot-sheet/pricing) | $0.024 |

## Try the supplier example

1. Download the ZIP and extract it. In a new n8n workflow, use **Import from File** to open `flows/prices/workflow.json`. You can also copy a JSON link from the table into **Import from URL**.
2. In **Compare price lists**, choose **Generic Credential Type → Header Auth**. Create a credential with header name `Authorization`. Enter `Bearer`, a space and your [Apify API token](https://console.apify.com/settings/integrations) as the value. Select the same credential in **Fetch changed rows**. For other templates, apply it to every HTTP Request node.
3. Keep **Supplier snapshots** unchanged and click **Execute workflow** once. At the listed base rate, the three billable rows cost **$0.0012** in total.
4. Open **Supplier price report**. The order of the rows changed, so the report matches by SKU.

| SKU | Before | After | Result |
| --- | ---: | ---: | --- |
| A42 | 25.00 | 20.00 | Down 20% |
| B18 | 14.00 | 14.01 | Below the 0.05 threshold |
| C27 | 50.00 | — | Missing from the current export |
| D35 | — | 18.00 | New product |

Before treating a missing SKU as discontinued, check that the supplier sent the full export. The report's `complete` field only tells you whether all eligible differences were returned.

## Before connecting real data

- All exports start inactive. Only the feed digest includes a schedule. Publishing that workflow enables a paid check every day at 09:00 UTC. Manual tests do not persist the feed checkpoint.
- Each execution starts one Actor run with `maxTotalChargeUsd` set to the event budget in the table. Repeating a run can incur charges again. After a timeout, check [Apify runs](https://console.apify.com/actors/runs) before retrying.
- Input rows, feed URLs or document and media URLs go to Apify. Use only data you have permission to process. Keep credentials in n8n. Restrict the credential to `api.apify.com` where supported. Treat signed result links as private.
- The last node returns items for inspection. Connect your own destination after checking the sample output. The templates never email a customer, change a product price or place an order.

## Verification

All five workflows were imported into n8n 2.50.22 and exported again with their nodes and connections intact. Each was also executed through the last node in a separate test instance with local HTTP responses and a dummy credential. These checks did not start live paid runs.

Run `node --test tests/templates.test.cjs` with Node.js 22 or newer to check the exports locally. The tests require no account, network or installed packages. They check graph connections, sample outputs, cost limits and credential handling.

See [how we tested response handling with n8n-MCP](tests/validation.md) for an example of a configuration that passes graph validation but fails at execution time.

For a bug report, include your n8n version, the node name and a minimal fictional example. Remove tokens, real inputs, execution logs and signed URLs.

[n8n import guide](https://docs.n8n.io/workflows/export-import/) · [Apify API authentication](https://docs.apify.com/api/v2#authentication) · [Actor catalog](https://apify.com/mndgns)
