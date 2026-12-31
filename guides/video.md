# Review the first three seconds of an MP4 ad with a contact sheet

A six-second clip can have four shots and only one cut before the three-second mark. For an agency comparing several edits, the distinction matters. A contact sheet shows what appeared on screen, while the time ranges tell you when it appeared.

We maintain the paid Apify Actor used here and earn from usage. The n8n template is free. Each execution can incur a separate charge.

## A six-second editing exercise

Open the [paid storyboard example](https://apify.com/mndgns/video-shot-sheet/examples/video-ad-storyboard) or enter this Actor input. The built-in clip lets you check the timing without uploading a client asset.

```json
{
  "videoUrl": "demo",
  "mode": "scenes",
  "sceneThreshold": 0.16,
  "maxFrames": 12
}
```

The example produces four JPEGs. Here are the measured ranges from the sample run.

| Shot | Estimated range in seconds | Sampled image | Starts in first three seconds |
| --- | --- | --- | --- |
| 1 | 0.000–1.667 | 00:00.833 | Yes |
| 2 | 1.667–3.000 | 00:02.500 | Yes |
| 3 | 3.000–4.667 | 00:03.833 | No |
| 4 | 4.667–6.000 | 00:05.167 | No |

Two shots start inside the opening window. The first starts with the clip, so only the transition at about 1.667 seconds counts as an opening cut. The cut at exactly 3.000 seconds falls outside that window.

## Give each time field a job

- Use `startSeconds` to find where a shot begins. A shot that starts at 2.9 seconds qualifies even if its selected JPEG comes from later in the clip.
- Use `timecode` to find the sampled picture in the editor. The first JPEG in the table represents a moment 833 milliseconds into the clip.
- Use `sceneMetrics.cutsBefore3s` in the Actor’s `OUTPUT` record to inspect the estimated cut count before the frame cap. When the cap merges ranges, counting the delivered JPEGs can understate the pace.

For review meetings, open `sheetUrl` once per clip. Ask reviewers to mark the first shot that clearly shows the product, the first readable offer and any shot that needs a closer look. A still can miss a brief overlay. Check the original footage before deciding exactly where to trim it.

## Set up the n8n review

Download the [video workflow JSON](https://raw.githubusercontent.com/Alt43-uno/n8n-apify-workflows/main/flows/video/workflow.json). In n8n, choose **Import from File**. Attach a Header Auth credential to **Extract scenes in Apify** with `Authorization` as the name and `Bearer` followed by a space and your Apify token as the value.

Run the manual trigger and open **Review storyboard**. To isolate the opening rows, add a Filter node after it and set `startsInFirst3s` to **is true**. Download the contact sheet or the ZIP once using the first row. The same shared links appear in every row. Keep those links private.

## When to use another sampling mode

The Actor samples a preview three times per second for scene detection. A fast flash can look like a cut. A subtle dissolve can disappear. For a fixed comparison across edits, the [one-frame-per-second example](https://apify.com/mndgns/video-shot-sheet/examples/extract-one-frame-per-second) produces six images from the same demo. Run that version directly on Apify. The linked n8n template uses scene mode.

At the [base price](https://apify.com/mndgns/video-shot-sheet/pricing), four frames cost **$0.008** and six cost **$0.012**. The workflow allows 12 frames and caps a run at $0.024. The Actor itself accepts up to 24 frames per run. The contact sheet, ZIP and CSV markers are included.

Bring a direct public HTTPS video file that you are allowed to send to Apify. The file must be at most 48 MiB and 180 seconds. Social post links and login pages will fail. If your team already has a local timeline open and only needs one still, exporting that frame locally is simpler.
