# Daily RSS digest in n8n

Track releases of the [Apify](https://pypi.org/project/apify/) and [Crawlee](https://pypi.org/project/crawlee/) Python packages, or swap in up to 20 public RSS, Atom or JSON feeds. The workflow returns a single digest containing the new entries, their links and a report on any sources that failed. It includes a manual trigger and a daily 09:00 UTC schedule. The exported workflow is **inactive**.

[Download workflow.json](./workflow.json) · [See the Actor and current prices](https://apify.com/mndgns/rss-atom-json-feed-monitor) · [Inspect the example on Apify](https://apify.com/mndgns/rss-atom-json-feed-monitor/examples/track-python-package-releases)

## Try it once

1. In n8n, import [workflow.json](./workflow.json) from a local file. Leave it unpublished while testing.
2. Create one **Header Auth** credential. Set the header **Name** to `Authorization`. In **Value**, enter `Bearer ` followed by your own Apify API token. Store it only in the credential. If your instance supports domain restrictions, allow `api.apify.com`.
3. Select that credential on all five HTTP Request nodes, including **Wait for same run**. The other four are **Start feed monitor**, **Read source report**, **Read state.json** and **Read new entries**.
4. Open **Feed settings**. Leave the PyPI feeds in place for the first test. Click **Execute workflow** and inspect **Build digest and checkpoint**.

**Each execution starts one billable Actor run, including a manual test.** The request sets a $0.01 maximum charge. At the base price of $1.50 per 1,000 new entries, five entries cost $0.0075. Entries already in the supplied checkpoint incur no item charge. Check [live pricing](https://apify.com/mndgns/rss-atom-json-feed-monitor/pricing) before publishing. Your n8n plan may also count executions.

## Read or deliver the results

The final node always produces one item after a successful check. Read `newCount`, `subject`, `text`, `items`, `warnings`, `successfulFeeds`, `deferred`, `checkpointSize` and `runId`. A quiet day returns an empty `items` array and a count of zero. If all sources fail, the workflow stops with an error.

- **Email or chat** — Attach an IF node after **Build digest and checkpoint**. Test whether `{{ $json.newCount }}` is greater than zero. Send `{{ $json.subject }}` and `{{ $json.text }}` as plain text. Route `warnings` separately if you need alerts for broken feeds.
- **Database or spreadsheet** — Add Split Out on `items`. Each entry has a stable `id`. Use it as your upsert key so a downstream retry cannot insert the same entry twice.
- **No delivery service** — Inspect the output in the n8n execution history. The workflow sends no emails or messages on its own.

Review links before opening them. Treat feed content as untrusted plain text.

## Tune the feed list

Edit **Feed settings** in JSON mode. Each feed needs a direct, public HTTPS URL. Leave credentials and private query parameters out of feed URLs. The Actor reads the feed itself and does not download article pages.

| Field | What to choose |
|---|---|
| `feeds` | One to 20 RSS, Atom or JSON Feed URLs. For another Python package, try `https://pypi.org/rss/project/requests/releases.xml`. |
| `maxItems` | One to five entries across all feeds. The preset limits the cost per run. |
| `include` | Any matching term in the title, summary or tags qualifies an entry. Use an empty array for all topics. |
| `exclude` | A match here overrides an included term. |
| `since` | An optional date such as `2026-12-01`, inclusive in UTC. Leave empty to include older posts. |

The first check takes the newest matching entries. Subsequent checks may deliver older backlog entries until the feed history is exhausted. Set `since` to your intended start date if you only want recent entries. A high-volume feed can rotate items out before the next check.

## Keep scheduled deliveries distinct

Publish or activate the workflow when ready. **Manual tests do not save a checkpoint**, so repeated tests can incur charges for the same entries. For a persistence check, run the published schedule twice on a quiet feed with no backlog. The second execution should send the previous `seen` IDs in **Prepare feed input** and return no entries.

The workflow reads the run's `OUTPUT`, dataset and `state.json` from Apify. It checks the delivered IDs against the checkpoint before saving it in [n8n workflow static data](https://docs.n8n.io/code/cookbook/builtin/get-workflow-static-data/). On each successful scheduled execution, n8n commits the state for the next run. It retains up to 10,000 delivered IDs. Changing the feed list, its order, date or filters starts a fresh checkpoint. Changing only the item limit preserves the history.

Keep runs sequential. Static data is experimental and works best for small, low-frequency workflows. Use a durable external store with concurrency control for high-volume workloads. Let downstream errors fail the execution to prevent committing a checkpoint for an undelivered batch. Reprocessing after a failure can incur another charge.

## Troubleshooting

- **401 or 403** — Check the same Header Auth credential on all five HTTP Request nodes.
- **Missing entries** — Inspect `warnings` and `deferred`, then review the run's `OUTPUT` record on Apify. A partial failure keeps successful entries and reports which sources were unavailable.
- **Timeout** — The workflow starts one Actor and waits for that same run up to three more times. Check the run in Apify before manually retrying. A request timeout can leave a chargeable run in progress.
