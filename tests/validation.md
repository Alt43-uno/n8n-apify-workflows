# Catching response shape changes in n8n

The [supplier workflow](../flows/prices/workflow.json) uses two HTTP Request nodes. The first returns an object with the number of changed rows. The second returns an array. The report needs that array as a single item, even when no prices changed.

For the second request, **Fetch changed rows**, enable **Include Response Headers and Status**. In the exported JSON this is `parameters.options.response.response.fullResponse`. The next Code node reads `$input.first().json.body` and compares the length with the first response's `emitted` field.

## Reproduce the validation check

Load the exported JSON as the `workflow` argument to n8n-MCP's `validate_workflow`. Use the following options.

```json
{
  "profile": "runtime",
  "validateNodes": true,
  "validateConnections": true,
  "validateExpressions": true
}
```

Use separate in-memory copies for the last two checks. You can run validation without sending any requests to Apify.

| Input to n8n-MCP 2.109.0 | Validation | Observed with n8n 2.50.22 and local HTTP responses |
| --- | --- | --- |
| Original supplier workflow | 5 valid connections, 0 errors, 0 warnings | The report shows a 20% price drop, an addition and a removal |
| Point the outgoing edge of **Fetch changed rows** at a missing node | 1 error and 1 warning | Skipped execution because the graph was invalid |
| Turn off `fullResponse` only on **Fetch changed rows** | 5 valid connections, 0 errors, 0 warnings | The report stops at the row count guard because the array is missing from `json.body` |

The graph validator can check that an edge has a real target. It cannot infer this data contract from arbitrary JavaScript. The [offline tests](templates.test.cjs) also assert the response settings at each HTTP node. Run them with `node --test tests/templates.test.cjs`.

All five original templates passed the runtime validation profile. The validator also suggested adding error handling. The paid POST requests have automatic retries disabled. After an ambiguous timeout, check the original Actor run before deciding whether to start another one.

## Distinguish an empty feed from a missing response

The [Google Sheets release log](../integrations/n8n/rss/) has two possible outcomes after a successful poll. The true branch of **Any new releases** appends rows. Its false branch goes directly to **Delivery report**. The **Read new entries** request must deliver an array even when no releases arrived.

Run `node --test integrations/n8n/rss/workflow.test.cjs` from the repository root. This runs the exported Code nodes with fictional input and checks the IF node configuration. No Google account or API key is needed.

| Dataset response | Source report | Expected behavior |
| --- | --- | --- |
| `{"body":[]}` | 0 entries | No write. Return `no_new_rows`. |
| `{}` | 0 entries | Stop because the response lacks a dataset array. |
| `{"body":[]}` | 1 entry | Stop because the two counts differ. |
| One release with a matching ID in the checkpoint | 1 entry | Report success only if Sheets returns the same row values. |

In n8n-MCP 2.109.0 the same runtime profile checked 17 connections on the RSS workflow, 32 on the supplier catalog, and 33 each on the PDF and video queues. All four returned zero validation errors and warnings. Separately, n8n 2.50.22 ran each workflow against local stand-ins for the APIs. The feed test wrote two rows on the first pass and skipped the append on the second pass.
