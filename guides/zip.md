# How to build a ZIP of new supplier files without losing the SKU mapping

A supplier sends 200 image links. Some products share a photograph, and a replacement photo can appear at yesterday’s URL. Keep a record for every product while storing each new file only once.

We publish the paid Apify Actor in this guide and earn from usage. The n8n workflow is free to download. Running the example on both platforms starts two separate billable jobs.

## Start with three links

Use these public PDFs as stand-ins for supplier files. The third link repeats the first with a fragment. Paste the JSON into the Actor input or open the [paid ZIP example](https://apify.com/mndgns/bulk-file-downloader-delta-zip/examples/download-pdf-files-to-zip).

```json
{
  "urls": [
    "https://www.irs.gov/pub/irs-pdf/fw9.pdf",
    "https://www.irs.gov/pub/irs-pdf/iw9.pdf",
    "https://www.irs.gov/pub/irs-pdf/fw9.pdf#repeat"
  ],
  "naming": "original"
}
```

When both documents are reachable and distinct, the dataset has three rows. The first two say `saved`. The last says `duplicate_url` and points to input 1 through `duplicateOf`. The two new files cost **$0.004** at the [base rate of $0.002 per saved file](https://apify.com/mndgns/bulk-file-downloader-delta-zip/pricing).

## Keep the source rows in order

Before sending the links, freeze a copy of the source sheet. Assign each exported link its position starting at 1. A product with three photos needs three positions. Blank cells omitted from the request must also be omitted from the position count.

Join the returned `index` to this list. Keep your SKU, position, original URL, status and archive entry together. The third product in the sample should reference the first downloaded file. If the first download failed, mark both products for review. A matching URL alone cannot tell you whether you have a usable image.

## What happens on the second delivery?

1. Save the archive from `archiveUrl` before its storage expires. Keep the output link private.
2. Once the archive is safely stored, copy the array from `hashes.json` into the next request’s `knownHashes`.
3. Check the next manifest. Identical bytes at a new address can be recognized as `unchanged`. A different file at an old address is eligible for the new archive. The Actor still checks the source URLs.

Each batch returns hashes for the files it could save or recognize in that batch. A temporary outage can leave an old hash out of the list. If you maintain a permanent library, merge successful batches into your own history and keep the original files accessible. The Actor accepts up to 10,000 supplied hashes.

## Run the manual n8n version

Save the [ZIP workflow JSON](https://raw.githubusercontent.com/Alt43-uno/n8n-apify-workflows/main/flows/zip/workflow.json) and use **Import from File** in n8n. In **Build ZIP in Apify**, select Header Auth with the header name `Authorization` and a value of `Bearer`, a space and your Apify token. Keep the token in the credential.

Execute once. In **Review download report**, check `saved`, `skippedCount`, `retryIndexes` and `reviewIndexes`. For the example, expect two saved files, one skipped repeat and empty retry and review lists. For the next manual batch, put `nextKnownHashes` into `knownHashes` in **Choose files**.

## Size the job before scaling

The workflow caps a run at $0.02, enough for ten new files at the base price. Two hundred new photos would cost $0.40 in file events. With the current cap, split them into batches of ten. The Actor also limits a run to 500 direct HTTPS URLs, 8 MiB per file and 64 MiB of new files in total. Only submit public files you may share with Apify.

If the files are already on your server and you just need a ZIP, compressing them locally avoids this round trip. The useful part here is reconciling changing remote assets with a supplier list.
