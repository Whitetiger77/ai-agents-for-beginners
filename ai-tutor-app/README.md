# AI Tutor

A companion dashboard for [AI Agents for Beginners](../README.md) with three panels, styled after claude.ai:

1. **Frontier Models** &mdash; a snapshot of Claude, ChatGPT, GitHub Copilot, and Perplexity.
2. **Courses by Topic** &mdash; every lesson in this course plus a few external courses (Microsoft Learn, DeepLearning.AI), filterable by topic or free-text search.
3. **Training Videos** &mdash; three curated YouTube videos per topic, topic-selectable.

It's plain HTML/CSS/JS with no build step and no API keys required.

## Running it

```bash
cd ai-tutor-app
python3 -m http.server 8000
```

Then open `http://localhost:8000`. (Opening `index.html` directly via `file://` won't work because the browser blocks `fetch()` of local JSON files under that protocol.)

## Updating the data

All content lives in `data/*.json` and is loaded at runtime by `app.js` &mdash; editing the JSON is enough, no rebuild needed.

- **`data/models.json`** &mdash; frontier model info goes stale fast, so each model keeps a `versions` array instead of a single "latest" field. To record a new release, add a new object to the **top** of that model's `versions` array (newest first) with today's date and a short `status` label (e.g. `"Current flagship"`); clear or update the `status` on whichever entry it replaces, and bump `lastVerified`. Nothing gets overwritten &mdash; the full history stays visible in the UI as a timeline. Copy an existing model object (with its own `versions` array) to add a brand-new provider. Each card links out to the provider's live page so users can always double-check.
- **`data/courses.json`** &mdash; add a course by appending an object to `courses` (and a new topic string to `topics` if needed). Internal entries point at this repo's lesson READMEs; external entries link out to other providers.
- **`data/videos.json`** &mdash; three videos per topic. Video thumbnails are fetched live from `img.youtube.com/vi/<videoId>/hqdefault.jpg`, so you only need the video ID, not an image file. Add a new topic by adding a string to `topics` and at least one video with that `topic` value.

None of the panels call any external API or require an API key &mdash; everything is a static, hand-curated snapshot by design, so it also works offline once loaded.
