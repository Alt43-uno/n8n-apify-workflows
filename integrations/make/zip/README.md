# Download new files and audit a ZIP

Collect public files, separate new downloads from duplicates, and keep the manifest and file hashes for the next batch.

[Get the Make blueprint](./blueprint.json) · [Actor details](https://apify.com/mndgns/bulk-file-downloader-delta-zip) · [Current prices](https://apify.com/mndgns/bulk-file-downloader-delta-zip/pricing)

**Running this example can incur charges.** Two saved files cost **$0.004** at $2 per 1,000 new files. The request sets `maxTotalChargeUsd` to **$0.02** per Actor run. Make credits are separate. We publish the Actor and earn a share of paid usage.

## Run once

1. Download the raw [blueprint.json](./blueprint.json) file. In a new Make scenario, open **⋯ → Import blueprint**, choose the file and keep scheduling off.
2. Open **Collect public files**. In **Credentials**, add a keychain for the built-in [HTTP v3 API Key Auth request](https://apps.make.com/http-legacy). Set **Key** to `Bearer`, one space and your [Apify token](https://console.apify.com/settings/integrations). Choose **Header** for placement and `Authorization` for the parameter name. If offered, restrict the allowed origin to `https://api.apify.com`. Keep the token only in the keychain.
3. Select the same credential on HTTP modules 1 through 5. Leave the sample in **Request content** and save the scenario.
4. Click **Run once**. Inspect the output bubble above **Archive review**. The final Tools module prepares variables for this execution. No message is sent.

The first module starts the Actor. The second checks that same run. Each request can wait up to 60 seconds. The Actor timeout is 110 seconds. A filter stops the route unless the second response reports `SUCCEEDED`. If the final report is missing, check module 2 under **Data → data → status** and look up the run ID before starting another run. A stopped route may still appear successful in Make.

## Check the archive

The sample requests Python’s robots.txt, RFC 9110 and the first link again with a fragment. If both sources respond normally, expect two entries in `savedFiles` and row 3 in `duplicateUrlRows`. Open `archiveUrl` for the ZIP and `manifestCsvUrl` for a spreadsheet.

Use `counts` and `manifest` to investigate missing files. Each manifest row carries the original one-based index, status and detail. An empty list of saved files can mean the content was already known, a source failed or the limit was reached. Inspect the report before distributing the archive.

## Avoid collecting the same files twice

1. Replace `urls` with direct public HTTPS links. Keep each file below 8 MiB. This example limits the combined payload to 32 MiB.
2. After successfully saving the ZIP, copy the raw array in `hashesJson` into `knownHashes` in the first module. Paste the JSON array without extra quotation marks.
3. Run with the same file list. Identical responses should now appear under `unchangedRows`. The same content at a second URL can appear under `duplicateContentRows`.

The scenario does not persist hashes between runs. For rotating batches, keep a separate history of hashes you have successfully archived. Merge and deduplicate the new array with that history, up to 10,000 IDs. Do not assume the current response includes files absent from this batch.

## Troubleshooting and privacy

Check all credential selections if you see 401 or 403. A timeout can leave a paid run in progress. Check [Apify runs](https://console.apify.com/actors/runs) before retrying. Each retry can incur a separate charge.

The first module sends the input to Apify. Use only data you have permission to process. Avoid secrets in URLs, keep Make execution history private and treat download links as private. Save any required files before storage expires.

[Make import guide](https://help.make.com/blueprints) · [All five Make scenarios](../)
