# Review a short video ad as a storyboard

Drop a direct video URL into n8n and get a table of selected shots, a visual contact sheet and a ZIP of JPEGs. The table flags shots that start in the opening three seconds so you can check the hook before watching the full clip.

[Workflow JSON](./workflow.json) · [Try the six-second example on Apify](https://apify.com/mndgns/video-shot-sheet/examples/video-ad-storyboard) · [Actor pricing](https://apify.com/mndgns/video-shot-sheet/pricing)

## First run

1. Save the raw [workflow.json](./workflow.json) file. In n8n, open a new workflow and choose **Import from File**. This is a manual workflow and requires no activation.
2. Open **Extract scenes in Apify**. Under **Generic Credential Type → Header Auth**, choose or create an n8n credential. Set the header name to `Authorization` and the header value to `Bearer ` followed by your own Apify API token. Store this value only in the credential.
3. Leave **Choose video** on `demo` and select **Execute workflow** once. Each execution starts a paid [Video Frame Extractor](https://apify.com/mndgns/video-shot-sheet) run.
4. Open **Review storyboard → Table**. Expect four items from the built-in sample. Open `sheetUrl` from any item for the visual index. Use `archiveUrl` to download everything in one ZIP.

**Cost.** At $0.002 per frame, the four-frame demo costs **$0.008**. The workflow allows at most 12 frames and sets `maxTotalChargeUsd` to **$0.024** per request. The contact sheet, CSV and ZIP are included. Check the linked pricing page before running.

## Use your own clip

In **Choose video**, replace the value of `videoUrl` with a public HTTPS link to a clip you have permission to process. Use a direct MP4, MOV, WebM or MKV on port 443, up to 48 MiB and 180 seconds. A social post URL, playlist or login page will fail.

| Setting | Default | How to change it |
| --- | --- | --- |
| `mode` | `scenes` | Keep this value for scene-based storyboards. |
| `maxFrames` | `12` | Choose 1–12. Lower values reduce the maximum cost and can merge adjacent ranges. |
| `sceneThreshold` | `0.16` | Lower it to catch subtle cuts, raise it when motion produces too many cuts. Allowed range 0.03–0.8. |

## Read the table

| Column | What you can do with it |
| --- | --- |
| `shot`, `timecode` | Find the frame number and the position sampled in the source. |
| `startSeconds`, `endSeconds`, `durationSeconds` | Review the time span represented by the frame. |
| `startsInFirst3s` | Add an n8n Filter node using **is true** to isolate the opening shots. A shot starting at exactly 3.000 seconds is excluded. |
| `imageUrl` | Open the JPEG for this shot. |
| `sheetUrl`, `markersUrl`, `archiveUrl` | Open the shared contact sheet, CSV edit markers or frame archive. These three links repeat across the rows. Use the first row for a single download. |

Scene detection is approximate. Check exact cuts in your editor. There is no automatic retry. If the request times out, inspect the Runs tab in Apify Console before starting another paid run.

## Data handling

The workflow sends the clip URL and settings to Apify. Avoid private URLs, credentials and signed input links. Download the output before storage expires and keep the temporary result links private. The workflow asks n8n to skip saved execution history. Your deployment may enforce a separate retention policy.

The Actor is maintained by the author of these workflows. [Apify API reference](https://docs.apify.com/api/v2/actor-run-sync-get-dataset-items-post) · [n8n HTTP Request guide](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.httprequest/)
