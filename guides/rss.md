# How to test an RSS digest for duplicates and missed entries

A release digest that stays silent might be working perfectly. It might also have lost a feed or reached a spending limit. Test the difference with four known stories before relying on a daily schedule.

We maintain the paid Apify feed reader and receive a share of paid usage. Both the built-in demo and live feed checks can incur charges. The downloadable n8n template is free.

## The one, three, zero test

Open the [RSS, Atom and JSON Feed Actor](https://apify.com/mndgns/rss-atom-json-feed-monitor). Replace the whole input with the following JSON. Clearing the prefilled URLs lets you use the bundled feeds without depending on live publishers.

```json
{
  "feeds": [],
  "demo": true,
  "maxItems": 1
}
```

1. **One entry.** Expect “Spring workshop”. Save the complete `state.json` object from the run’s key-value store. It should contain a version and one seen ID.
2. **Three entries.** Keep demo mode on, raise `maxItems` to 5 and add the saved object as `previousState`. The three remaining stories should arrive. “New developer tools” appears in two feeds, so one row has `sourceIndexes` equal to `[1, 2]`.
3. **Zero entries.** Replace `previousState` with the second run’s state and repeat. All three sources should succeed with no new stories. Using the first checkpoint again would deliver the second batch twice.

At the [base rate of $0.0015 per new entry](https://apify.com/mndgns/rss-atom-json-feed-monitor/pricing), these three runs together produce four billable entries, **$0.006** in item charges. A fresh checkpoint makes old stories eligible again.

## Switch to real releases

The [paid Python release example](https://apify.com/mndgns/rss-atom-json-feed-monitor/examples/track-python-package-releases) uses this input.

```json
{
  "feeds": [
    "https://pypi.org/rss/project/apify/releases.xml",
    "https://pypi.org/rss/project/crawlee/releases.xml"
  ],
  "maxItems": 5
}
```

Use a fresh checkpoint for this feed list. The cap is five entries across both sources, or $0.0075 in item charges. A later run may deliver older releases still waiting in the backlog. To start monitoring on a specific day, add `since` as a UTC date. Entries without a usable date are excluded by this filter.

## Diagnose an empty dataset

Read the Actor’s `OUTPUT` record before announcing a quiet day.

- If `successfulFeeds` is below the expected count, inspect each source’s status. A partial outage can hide one publisher’s updates.
- If `budgetLimited` is true or `deferred` is positive, inspect the cap and backlog. Deferred stories can disappear from fast-moving feeds before the next check.
- If all sources succeeded, check `alreadySeen` and `filtered`. A publisher can change a headline at the same URL without creating a new entry.

## Carry the checkpoint through n8n

Download the [RSS workflow JSON](https://raw.githubusercontent.com/Alt43-uno/n8n-apify-workflows/main/flows/rss/workflow.json) and choose **Import from File**. Attach the same Header Auth credential to all five HTTP Request nodes. Use `Authorization` as the header name and `Bearer`, a space and your Apify token as the value.

The manual trigger lets you inspect `newCount`, `warnings` and `items` in **Build digest and checkpoint**. Manual tests do not persist [workflow static data](https://docs.n8n.io/code/cookbook/builtin/get-workflow-static-data/). Publishing the workflow enables daily paid checks at 09:00 UTC with a $0.01 Actor cap per run. Delivery to email or chat requires another node.

Keep executions sequential. Use the entry `id` as a unique key in the destination, and let delivery errors fail the workflow so the checkpoint can be retried. The Actor retains up to 10,000 seen IDs in the returned state. For a single low-volume feed without cross-source deduplication, start with [n8n’s RSS Read node](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.rssfeedread/).
