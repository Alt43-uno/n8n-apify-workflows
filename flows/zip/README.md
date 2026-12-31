# Download a list of files into one ZIP and audit skipped items

Use this manual n8n workflow for recurring supplier catalogs, public documents or product assets. It returns one archive link, a list of new files, a list of skipped inputs and the exact input numbers worth checking. Save the returned hashes to avoid paying twice for unchanged content.

[Workflow JSON](./workflow.json) · [Try the public PDF example on Apify](https://apify.com/mndgns/bulk-file-downloader-delta-zip/examples/download-pdf-files-to-zip) · [Actor pricing](https://apify.com/mndgns/bulk-file-downloader-delta-zip/pricing)

## First run

1. Save the raw [workflow.json](./workflow.json) file and select **Import from File** in a new n8n workflow. Leave it inactive for manual use.
2. Open **Build ZIP in Apify**. Select **Generic Credential Type → Header Auth** and choose or create a credential. Use `Authorization` as the header name. Set the value to `Bearer ` followed by your Apify API token. Keep the token only in the n8n credential.
3. Open **Choose files** to inspect the three sample links. The third repeats the first with a URL fragment.
4. Select **Execute workflow** once and inspect **Review download report → JSON**. Open `archiveUrl` to download the ZIP, including the files and manifests. Each execution starts a paid [Bulk File Downloader](https://apify.com/mndgns/bulk-file-downloader-delta-zip) run.

The demo uses two public IRS documents. When both are available, expect the following counts. Each saved file costs $0.002 at the base rate. The two-file demo costs **$0.004**. The workflow caps Actor charges at **$0.02 per request**, enough for ten new files at that rate.

```json
{
  "outcome": "ready",
  "requested": 3,
  "saved": 2,
  "skippedCount": 1,
  "statusCounts": {
    "saved": 2,
    "duplicate_url": 1
  },
  "retryIndexes": [],
  "reviewIndexes": []
}
```

## Prepare a file list

Replace the `urls` array in **Choose files**. Supply 1–500 direct public HTTPS links on port 443, with the most important files first. Each file may be up to 8 MiB and the combined payload up to 64 MiB. The spending cap still applies. Batch larger jobs so each request stays within your budget. HTML responses are skipped. Use `naming: "hash"` for filenames based on content hashes instead of server-provided names.

## Review the report

| Field | What to do next |
| --- | --- |
| `outcome` | `ready` means at least one file was saved with no outstanding issues. `no new files` means the batch only contained known content or repeats. `needs review` flags at least one input for follow-up. |
| `archiveUrl` | Download the ZIP. Even an unchanged batch can have a ZIP containing just manifests and hashes. |
| `files`, `savedBytes` | Check saved paths, byte counts and SHA-256 hashes. |
| `skipped` | Use each 1-based `index` to locate the original URL. For repeats, inspect `duplicateOf` and the original row's outcome. |
| `retryIndexes` | Check interrupted sources, or split batches that reached the deadline, transfer or charge limit. Retries are manual. |
| `reviewIndexes` | Inspect other problems such as a rejected URL, HTTP error, HTML response or oversized file. |
| `nextKnownHashes` | Copy this array to `knownHashes` in the next run to skip matching content. |

The workflow rechecks each URL, including URLs previously seen. The returned hashes cover the saved and unchanged content from **this batch**. If you rotate URLs or a download fails, merge these hashes with your previous successful history before the next run. The Actor accepts up to 10,000 supplied hashes. No state carries over automatically.

## Data handling

Apify receives and stores the input URLs. Use public files you have permission to download and avoid credentials and signed input URLs. Keep the archive link private, copy it before storage expires and scan downloaded files before opening them. The workflow requests no saved n8n execution history. An instance-level policy may override that setting. If a request times out, check the Runs tab in Apify Console before retrying to avoid an extra charge.

The Actor is maintained by the author of these workflows. [Apify API reference](https://docs.apify.com/api/v2/actor-run-sync-get-dataset-items-post) · [n8n HTTP Request guide](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.httprequest/)
