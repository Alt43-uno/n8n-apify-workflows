# Four manual Google workflows

Choose the matching setup guide, create a private test spreadsheet and import its CSV files. Open the JSON in a new n8n workflow and connect credentials in n8n. Use a restricted Google account for testing. The sheet is a trusted input source. Share edit access only with people allowed to submit jobs.

| Guide | Example | Actor event cap per attempt |
| --- | --- | ---: |
| [Supplier images and SKU changes](catalog/) | Read a small catalog. Save a delta ZIP to Drive and update photo state in Sheets. Preview is on by default. | $0.03 |
| [PDF citations](pdf/) | Approve a row in Sheets to create a Markdown file in Drive. | $0.03 |
| [Video contact sheets](video/) | Approve a row in Sheets to save the storyboard in Drive. | $0.02 |
| [Release feed](rss/) | Append up to five new release entries to a dedicated Sheets tab. | $0.01 |

All exports are inactive and use built-in nodes. We publish the paid Apify Actors used here and earn from usage. Review prices before running. Google, n8n and platform costs can apply separately. Keep a single execution active per spreadsheet to avoid racing updates or duplicate charges. When a request times out, check the saved run and delivery status before retrying.

We tested import, export and execution on n8n 2.50.22 with local stand-ins for Google and Apify services. Live OAuth, Drive permissions and account-specific quotas still need a test in your environment. For smaller examples without Google, use the [five standalone workflows](../../flows/).
