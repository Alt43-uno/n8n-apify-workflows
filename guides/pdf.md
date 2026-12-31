# Keep page citations when a PDF mixes digital text and scans

A packing list can be searchable on page one and turn into a scanned delivery record on page two. If your knowledge base loses the page boundary, someone who finds the dispatch number still has to hunt for the signature page. Here is a two-page test for a document indexing pipeline.

We publish the paid Apify Actor in this walkthrough and receive a share of paid usage. Downloading the n8n workflow is free. Each time you execute it, the workflow submits a new request.

## Test the citation before building the index

Run the [paid mixed PDF example](https://apify.com/mndgns/pdf-text-ocr-pages/examples/scanned-pdf-to-markdown) or paste the following into the Actor input.

```json
{
  "pdfUrl": "demo",
  "pages": "1-2",
  "mode": "auto",
  "language": "eng+rus"
}
```

The demo returns two dataset rows. Page 1 uses `native` extraction. Its packing list mentions dispatch 4821 and a quantity of 24. Page 2 uses `ocr` and includes the phrase “Поставка принята”. The same dispatch number appears on both pages.

Try two searches before connecting an index. A search for **4821** should reach both pages. The Russian phrase belongs on **page 2**. If a search result links the phrase to page 1, check where your pipeline combines or splits the text.

## Preserve the page when splitting long text

Download the [PDF workflow JSON](https://raw.githubusercontent.com/Alt43-uno/n8n-apify-workflows/main/flows/pdf/workflow.json). In n8n, select **Import from File**. Attach a Header Auth credential to **Extract pages with Apify**. Set the header name to `Authorization` and the value to `Bearer`, a space and your Apify token. Keep the credential out of the JSON.

Leave **Choose PDF and pages** on the demo. Execute manually and inspect **Build Markdown chunks**. The workflow creates passages of up to 1,200 Unicode code points and keeps each passage on a single page. The scanned passage gets these fields.

| Field | Demo value |
| --- | --- |
| `chunkId` | `packing-list-demo:p2:c1` |
| `method` | `ocr` |
| `citation` | `packing-list-demo · page 2 · part 1/1` |

Use `chunkId` as the key when inserting or updating passages. Assign new editions a fresh `documentId`, such as `parts-manual-v4`. If an edition shrinks from three passages to two, retire its old records once the replacement index is ready. Otherwise an obsolete third passage may still appear in search.

Keep your own mapping from each version to the original document. Page 1 refers to the first physical PDF page, even if the printed manual begins numbering after its cover.

## Handle blank pages deliberately

The Actor can finish with skipped pages. In the run’s key-value store, check `OUTPUT.skipped`, `pendingPages` and `stopReason`. A completed attempt can include a blank sheet. The workflow stops if a requested page is missing. Exclude intentional blanks after checking the source.

If a scan has a broken text layer, try `mode` set to `ocr` on that page alone in the Actor. Compare quantities and dates against the source. OCR can misread handwriting and table layouts.

## Decide which pages justify the cost

The [base rate](https://apify.com/mndgns/pdf-text-ocr-pages/pricing) is $0.003 per readable page, including OCR. The two-page example costs **$0.006**. If you already have clean text for 18 pages of a 20-page document, sending just the two remaining scans saves $0.054 in page charges when all 20 are readable.

The n8n template accepts up to ten pages with a $0.03 cap. The Actor accepts up to 50 selected pages from one unencrypted PDF up to 20 MiB and 2,000 pages. For entirely digital documents that your existing tools read correctly, keep that extraction path.

Use public HTTPS files authorized for processing by Apify. The workflow rejects query strings and fragments. Keep confidential records in an approved private processing system.
