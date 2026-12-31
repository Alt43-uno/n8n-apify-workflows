# A timestamped storyboard for video review

Review a short clip as a contact sheet, extract individual JPEGs and see how quickly the opening cuts between shots.

[Get the Make blueprint](./blueprint.json) · [Actor details](https://apify.com/mndgns/video-shot-sheet) · [Current prices](https://apify.com/mndgns/video-shot-sheet/pricing)

**Running this example can incur charges.** Four frames cost **$0.008** at $2 per 1,000 exported frames. The request sets `maxTotalChargeUsd` to **$0.024** per Actor run. Make credits are separate. We publish the Actor and earn a share of paid usage.

## Run once

1. Download the raw [blueprint.json](./blueprint.json) file. In a new Make scenario, open **⋯ → Import blueprint**, choose the file and keep scheduling off.
2. Open **Create a shot sheet**. In **Credentials**, add a keychain for the built-in [HTTP v3 API Key Auth request](https://apps.make.com/http-legacy). Set **Key** to `Bearer`, one space and your [Apify token](https://console.apify.com/settings/integrations). Choose **Header** for placement and `Authorization` for the parameter name. If offered, restrict the allowed origin to `https://api.apify.com`. Keep the token only in the keychain.
3. Select that credential in the HTTP module. Leave the sample in **Request content** and save the scenario.
4. Click **Run once**. Inspect the output bubble above **Storyboard review**. The final Tools module prepares variables for this execution. No message is sent.

## Read the storyboard

The six-second bundled sample has four scenes. Expect a list of four `timecodes` and corresponding `frameLinks`. The timestamps identify the chosen images. For shot boundaries use `startSeconds` and `endSeconds` on each item in `frames`.

- Open `contactSheetUrl` for a visual overview. Download `archiveUrl` for all JPEGs or `markersCsvUrl` for timeline markers.
- `cutsBefore3s` estimates opening cuts strictly before the three-second mark. `estimatedShots` and `medianShotSeconds` describe the preview. Missing metrics mean the estimate is unavailable.
- A reduced budget or a short video can yield fewer images than requested. Check `budgetReducedLimit` and the returned frame count.

## Use your own clip

Replace `videoUrl` with a direct public HTTPS file link. The source must be at most 48 MiB and 180 seconds. Leave `mode` at `scenes` for cut detection. Raise `sceneThreshold` if camera motion creates too many cuts. For a regular sample use `interval` with `intervalSeconds` set to 1. The template requests at most 12 frames.

The synchronous request reads the Actor’s `OUTPUT` record, with a 180-second Actor timeout and 240-second HTTP timeout. Check the original run before retrying after an interrupted connection.

## Troubleshooting and privacy

Check all credential selections if you see 401 or 403. A timeout can leave a paid run in progress. Check [Apify runs](https://console.apify.com/actors/runs) before retrying. Each retry can incur a separate charge.

The first module sends the input to Apify. Use only data you have permission to process. Avoid secrets in URLs, keep Make execution history private and treat download links as private. Save any required files before storage expires.

[Make import guide](https://help.make.com/blueprints) · [All five Make scenarios](../)
