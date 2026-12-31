# English and Russian PDF extraction with page checks

Turn a mixed digital and scanned PDF into searchable text, keep the page numbers and flag pages that need another pass.

[Get the Make blueprint](./blueprint.json) · [Actor details](https://apify.com/mndgns/pdf-text-ocr-pages) · [Current prices](https://apify.com/mndgns/pdf-text-ocr-pages/pricing)

**Running this example can incur charges.** Two readable pages cost **$0.006** at $3 per 1,000 extracted pages. The request sets `maxTotalChargeUsd` to **$0.03** per Actor run. Make credits are separate. We publish the Actor and earn a share of paid usage.

## Run once

1. Download the raw [blueprint.json](./blueprint.json) file. In a new Make scenario, open **⋯ → Import blueprint**, choose the file and keep scheduling off.
2. Open **Read the selected PDF pages**. In **Credentials**, add a keychain for the built-in [HTTP v3 API Key Auth request](https://apps.make.com/http-legacy). Set **Key** to `Bearer`, one space and your [Apify token](https://console.apify.com/settings/integrations). Choose **Header** for placement and `Authorization` for the parameter name. If offered, restrict the allowed origin to `https://api.apify.com`. Keep the token only in the keychain.
3. Select the same credential on HTTP modules 1 through 4. Leave the sample in **Request content** and save the scenario.
4. Click **Run once**. Inspect the output bubble above **PDF review**. The final Tools module prepares variables for this execution. No message is sent.

The first module starts the Actor. The second checks that same run. Each request can wait up to 60 seconds. The Actor timeout is 110 seconds. A filter stops the route unless the second response reports `SUCCEEDED`. If the final report is missing, check module 2 under **Data → data → status** and look up the run ID before starting another run. A stopped route may still appear successful in Make.

## Inspect the two-page sample

The bundled PDF opens with a digital packing list and a scanned delivery record. Expect the first page to use embedded text and page 2 to appear in `ocrPages`. Start with `text` to read the output. Iterate over `pages` to keep each passage beside its `page`, `method` and `pageUrl`. The Actor also returns a formatted `markdownUrl` and a plain `textUrl`.

## Review before sending to search or storage

- `stopReason` equal to `complete` means every selected page was attempted. Check `skipped` for unreadable pages and their reasons.
- If `pendingPages` contains numbers, use them as a comma-separated `pages` selection for a follow-up run. Review the budget first.
- A selection can cover just part of the document. The sample requests only pages 1–2. With automatic selection, also check `morePagesAfterSelection`.

Replace `pdfUrl` with a direct public HTTPS PDF up to 20 MiB. Set `pages` to `1` for a single-page PDF or select a range such as `1,3-5` that exists in your document. Auto mode uses OCR when needed. Inspect OCR text against the original before relying on numbers.

## Troubleshooting and privacy

Check all credential selections if you see 401 or 403. A timeout can leave a paid run in progress. Check [Apify runs](https://console.apify.com/actors/runs) before retrying. Each retry can incur a separate charge.

The first module sends the input to Apify. Use only data you have permission to process. Avoid secrets in URLs, keep Make execution history private and treat download links as private. Save any required files before storage expires.

[Make import guide](https://help.make.com/blueprints) · [All five Make scenarios](../)
