# Turn a PDF queue in Google Sheets into cited Markdown in Drive

Ask a research assistant to list the pages they need from a manual. Each approved row becomes a UTF-8 Markdown file with numbered headings, source links and extraction methods. The Actor reads embedded text first and uses English and Russian OCR for scans. No language model is required.

**[Import workflow.json](workflow.json) · [Download the sheet example](queue.csv) · [Check Actor pricing](https://apify.com/mndgns/pdf-text-ocr-pages/pricing)**

The template is free. We publish the [Apify Actor](https://apify.com/mndgns/pdf-text-ocr-pages) and earn a share of paid usage. The included sample starts on **HOLD**. Marking it **READY** and executing the workflow starts a paid run.

| What you run | Actor event cost at the base rate |
| --- | ---: |
| Bundled sample with one text page and one scanned page | $0.006 |
| One readable page | $0.003 |
| Ten readable pages, the template maximum | $0.03 |

One manual execution starts at most one new run. The workflow sets `maxTotalChargeUsd=0.03` on the paid request and checks the selection first. The limit applies to Actor events per run. Platform, n8n and Google charges may apply separately.

## Set up the queue

1. Create a private spreadsheet. Use **File → Import → Upload** with [queue.csv](queue.csv), choose the comma separator and turn off automatic conversion of text to numbers, dates and formulas. Rename the tab **PdfQueue**. Set **A:H → Format → Number → Plain text**. Keep the exact header row and at most 500 jobs per tab.
2. Make a private folder in **My Drive**. Use a folder you can write to. Uploaded files inherit its permissions.
3. In n8n open a new workflow and choose **⋯ → Import from File**. Select [workflow.json](workflow.json). Open **Queue settings** and enter the following fields.

| Setting | Where to find the value |
| --- | --- |
| `spreadsheetId` | The ID between `/spreadsheets/d/` and `/edit` in the Sheets URL. |
| `folderId` | The ID after `/folders/` in the Drive URL, without any query string. |
| `sheetTab` | Keep `PdfQueue` or use a short tab name with letters, digits and underscores starting with a letter. |
| `allowedHosts` | Leave empty for the demo. For your own files, enter exact approved public hosts separated by commas, such as `media.example.org,files.example.org`. |

### Connect the credentials

The nodes are built-in HTTP Request nodes. Open each node in the groups below and select a saved credential under **Parameters → Authentication**. Reuse the same credential within each group. Keep secrets in n8n credentials.

| Node name starts with | Authentication | Credential |
| --- | --- | --- |
| Sheets · | Predefined Credential Type | Google Sheets OAuth2 API with edit access to the sheet |
| Drive · | Predefined Credential Type | Google Drive OAuth2 API with write access to the folder |
| Apify · | Generic Credential Type → Header Auth | Set Name to `Authorization` and Value to `Bearer YOUR_APIFY_TOKEN`, replacing the last part with your own token |

Use [n8n's Google OAuth setup](https://docs.n8n.io/integrations/builtin/credentials/google/oauth-single-service/) if you need a Google client. Enable both the Sheets and Drive APIs for a custom client. The Apify credential needs permission to run this Actor, inspect its runs and read their storage.

## Test one row

1. Leave the sample on **HOLD** and click **Execute workflow**. The execution should stop at **Select one job** without a paid request. This checks the sheet connection.
2. To try the paid demo, set **D2** to **READY** and execute the entire workflow once. Expect `pdf-sample.md` with page 1 marked `native` and page 2 marked `ocr` in the selected folder. Column G holds its Drive link and H describes the result.
3. If the row says **CHECK**, wait and execute the full workflow again. It checks the existing run for up to 55 seconds. A completed row is skipped. With no other eligible jobs, executing again only reads the queue.

### Queue your own PDF

Add one row per request. Fill A through D and leave **E:H empty**. Choose a unique job ID of up to 64 ASCII letters, digits, hyphens or underscores, starting with a letter or digit. Keep **HOLD** until you have reviewed the source and cost. The following example uses an illustrative hostname. Replace it with your own approved URL.

| A · job_id | B · source_url | C · pages | D · status |
| --- | --- | --- | --- |
| `manual-v2` | `https://files.example.org/manual.pdf` | `1,3-5` | HOLD |

Use explicit page numbers or ranges. The workflow sorts and deduplicates them, then rejects selections over ten pages. The example selects four pages for up to **$0.012** at the stated rate. Use an unencrypted PDF up to 20 MiB and 2,000 pages. The selection must fit the actual document.

For a public input, headings such as **Page 3 · ocr** link to the source with `#page=3`. The demo has no public URL and uses numbered headings only. Extracted content is indented as literal text. Check important numbers against the source. If no pages are readable, inspect the run’s OUTPUT record and mark the row REVIEW.

Use a direct public HTTPS file you have permission to process. Use the final file URL without queries, fragments, passwords, signed links or viewer pages. The allowlist checks the initial hostname. Choose trusted hosts that serve files directly because the Actor may follow redirects. The source URL goes to Apify and appears in its run input. Keep the sheet and workflow private. Anyone who can add READY rows can request paid work.

## Recover a run

**Use one worker and one execution at a time.** Avoid sorting, inserting or editing rows during execution. Sheets offers no atomic lock here. The workflow checks its claim before billing, writes results with RAW input and rechecks the selected row before the final update. It refuses duplicate active requests for the same URL and selection.

| Status | Action |
| --- | --- |
| HOLD | Skipped. Review the request before changing it to READY. |
| READY | The first eligible row can start one paid run. Incorrect inputs stop the workflow before billing. Fix the row or park it on HOLD. |
| RUNNING | The workflow reserved a Drive file ID in F and locked the queue. If execution stopped, check [Apify runs](https://console.apify.com/actors/runs) for the matching input and time. If a run exists, copy its ID into E, keep F and change D to CHECK. Only clear E:H and restore READY after confirming no run started. |
| CHECK | Takes priority over READY. Keeps the same run ID in E and file ID in F. Correct temporary errors and run the whole workflow again. If storage expired or you cannot verify a result, mark REVIEW. |
| REVIEW | The run failed or requires manual inspection. Check Apify before deciding whether to pay for another attempt. |
| PARTIAL | Some selected pages were missing. Check H and the Markdown warning before using the file. |
| DONE | The workflow verified the file metadata. Open the private Drive link in G. |

Only the **Apify · Start once** node starts an Actor. Keep retries disabled. Avoid running individual nodes or retrying a failed execution from the paid node. Always start a fresh full workflow execution. After a lost upload response the workflow reuses the [reserved Drive file ID](https://developers.google.com/workspace/drive/api/guides/create-file#use_pre-generated_ids_to_upload_files). A conflict requires matching file metadata, including the job and run IDs. It never overwrites a file or creates a public sharing permission.

## Offline checks

From this folder run `node --test workflow.test.cjs`. Tests exercise the exported JavaScript nodes, including input limits, stale locks, resume and file validation. They make no network requests. The full workflow was also exercised with a local n8n 2.50.22 instance and simulated HTTP services. Live Google permissions and paid Actor runs were outside that test.
