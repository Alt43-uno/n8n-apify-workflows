# Archive supplier photo changes from Google Sheets to Google Drive

Check a small supplier catalog for new product images, including replacements at the **same URL**. Run it manually after each supplier update. Each SKU gets a status, a SHA-256 digest, a Google Drive file ID and the exact path to its image inside the ZIP.

[Download workflow.json](./workflow.json) · [Dataset Diff](https://apify.com/mndgns/dataset-diff-price-changes) · [Bulk File Downloader](https://apify.com/mndgns/bulk-file-downloader-delta-zip)

The workflow starts inactive with **runActors** set to **false**. Preview reads three spreadsheet tabs and validates the data. It makes no Apify requests, no Drive requests and no spreadsheet writes.

## Set up a disposable workbook

1. Create one spreadsheet with exactly these three tab names. Import each CSV into its own tab starting at A1. Disable conversion to numbers, dates and formulas. Use plain text for SKUs to preserve leading zeros.
2. Create an empty private folder in **My Drive** for this catalog. Keep it dedicated to this workflow.
3. Import [workflow.json](./workflow.json) in n8n. In **Settings**, paste the spreadsheet ID and folder ID into `spreadsheetId` and `folderId`. Use IDs only. Keep the sample host and preview mode for the first check.
4. Connect the credentials listed below, then select **Execute workflow**. **Preview only** should report three current SKUs, zero previous SKUs and zero known hashes. The example host is reserved for offline use. Paid mode rejects it.

| Tab | Starting file | Owner |
| --- | --- | --- |
| Catalog | [Catalog.csv](./samples/Catalog.csv) | Replace with the supplier's complete current list, one row per SKU. |
| PhotoState | [PhotoState.csv](./samples/PhotoState.csv) | Leave the header only. The workflow replaces rows 2–17 with the latest report. |
| Hashes | [Hashes.csv](./samples/Hashes.csv) | Leave the header only. Successful uploads add permanent digest-to-archive references. |

Keep at least 17 rows in PhotoState and 501 in Hashes. Leave enough columns for each header. Keep data contiguous. Treat the two output tabs as workflow-owned. Use one writer and one execution at a time.

## Connect credentials

Select the same saved credential of each type on the indicated HTTP Request nodes. Enable the Sheets and Drive APIs for your Google OAuth project if you manage it yourself. The Google account needs edit access to the spreadsheet and upload access to the folder.

| n8n credential | Nodes |
| --- | --- |
| Google Sheets OAuth2 API | Read three tabs, Recheck three tabs, Write state and hashes |
| Google Drive OAuth2 API | Find matching ZIP, Upload to My Drive |
| Header Auth | Compare SKU links, Get changes, Check photo bytes, Get manifest, Download ZIP |

For Header Auth use the name `Authorization` and the value `Bearer ` followed by your Apify API token. Allow the two Actors to run and their key-value records to be read. Keep credentials in n8n. Never paste tokens into the workflow JSON or the sheet. During execution the Actor responses can include signed links. Treat node previews and exported execution logs as sensitive. The workflow does not copy those links into Sheets.

## Process a supplier update

1. Replace the sample rows with **1–8** distinct, case-sensitive SKUs and direct public HTTPS image URLs you have permission to process. Use letters, digits, dot, underscore or hyphen for the SKU, starting with a letter or digit. Use one image per SKU. Two SKUs can share a picture.
2. Set `allowedHosts` to the exact lowercase source hostnames, for example `["images.supplier.example"]` with the example replaced by your actual host. Use a path without credentials, a port, query parameters or fragments. The list checks the starting host. The downloader may follow public redirects. Use trusted sources only.
3. Run preview again. It validates the spreadsheet and the initial URL format. It cannot check photo availability, Drive permissions or Apify credit.
4. Set `runActors` to `true` and execute from **Run catalog check**. Review **Catalog report** and the **PhotoState** tab. Set the flag back to `false` when finished if you want a preview before the next run.

Each attempt allows up to **$0.01 for Diff** and **$0.02 for ZIP** using Apify's per-run charge limits. Check [Diff pricing](https://apify.com/mndgns/dataset-diff-price-changes/pricing) and [ZIP pricing](https://apify.com/mndgns/bulk-file-downloader-delta-zip/pricing) before use. A retry starts fresh Actor runs and may incur new charges. These limits exclude n8n and Google costs. Automatic retries are off.

## Read the results

Dataset Diff compares SKU and URL against the last good snapshot. Bulk File Downloader checks every current URL against **Hashes**, so replacing bytes at an unchanged URL still triggers an archive. Each ZIP contains only new unique files, named `files/<sha256>.bin`. Find the Drive file by opening `https://drive.google.com/open?id=` followed by the recorded file ID. Extract the indicated entry and use the MIME type in **Hashes** to choose its extension.

| Observed change | catalogChange | photoChange | Storage effect |
| --- | --- | --- | --- |
| First appearance of a SKU | added | new | Reuses the existing digest if another SKU already archived it |
| Different URL with identical bytes | changed | unchanged | Reuses the previous entry |
| Different bytes at the same URL | unchanged | changed | Stores a new entry unless the digest is already known |
| SKU absent from the full list | removed | removed | Preserves the old archive and shows the removal for one report |
| Download failed or hit a limit | varies | retry | Retains the last good URL and hash, or leaves them blank for a new SKU |

If no new content exists, Drive is skipped. The final report includes `complete`, `photos`, `catalog`, `retry`, `archive`, `filesAdded`, `driveFileId` and `rows`. The top-level file ID refers to this batch. Each SKU's file ID can point to an older archive.

## Limits and recovery

- **2 MiB per photo and 4 MiB of new files per ZIP.** The workflow accepts new files served as JPEG, PNG, WebP, AVIF or GIF by MIME type. A different type aborts the batch before upload. Check file safety before opening any archive. MIME checks cannot establish that a file is safe.
- **500 historical hashes per workbook.** The preview reserves space for every current row in case all are new. When the reserve runs out, retain the old workbook and folder for lookups and start a new pair. A new workbook begins with no known hashes. Keep historical ZIPs intact because normal runs trust the registry.
- **Partial downloads.** Check `retry` and `zipStatus`. Fix broken links or downsize oversized images. Re-run the same complete catalog for deferred files. A successful subset advances its own baseline. Omitting other SKUs would mark them removed.
- **Interrupted write.** After a timeout check Apify and your Drive folder before restarting. For the same set of new digests, the workflow searches for its previous ZIP, checks the stored fingerprint and Google Drive checksum, and can reuse the archive. Keep the same Drive OAuth app. Changed inputs can produce a different set and leave an unreferenced archive. Conflicting matches stop the run.
- **Concurrent edits.** A second read checks for changes before the [Sheets batch update](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/batchUpdate). An edit could still arrive between that read and the write. Keep other writers paused through the final write. No step deletes a Drive file or updates sharing permissions.

## Test without accounts

Run `node --test test.cjs` in this folder with Node.js 22 or later. The tests execute the actual JavaScript from the workflow against local fixtures. They cover duplicate content and URLs, limit checks, partial results, same-link replacements, upload reuse and conflicting edits.

[Catalog-next.csv](./samples/Catalog-next.csv) illustrates a second complete snapshot with a changed URL, one removed SKU and a new item. Replace its sample links before use. The workflow was checked using n8n 2.50.22 and local service substitutes. Live Google OAuth and paid Actor runs were outside the test.
