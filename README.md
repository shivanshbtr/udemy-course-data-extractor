# udemy-course-data-extractor

Browser console scripts for pulling your own enrolled Udemy course content (curriculum outline, lecture transcripts, and coding exercise text) into local `.txt` files — section by section — for offline notes, archiving, or study.

> ⚠️ **Use responsibly.** These scripts only read content already rendered in your logged-in browser tab — they don't call Udemy's private API or touch auth tokens/credentials. Only use them on courses you're enrolled in, for your own personal reference, and in line with Udemy's Terms of Service.

## What's in this repo

| Script | What it does |
|---|---|
| `udemy_curriculum_extractor.js` | Expands every section on a course's **Curriculum** tab and exports a formatted outline (all sections + lecture/item titles) as one `.txt` file. |
| `udemy_transcript_extractor.js` | Walks lecture-by-lecture through the **current section only**, grabbing each lecture's transcript text, then downloads one `.txt` per section. |
| `udemy_coding_exercise_extractor.js` | Finds every "Coding Exercise" item in the **current section**, opens each one, and pulls the Instructions / Hints / Solution Explanation tabs into one `.txt` per section. |

## Requirements

- A modern desktop browser (Chrome, Firefox, Edge)
- You're logged into Udemy and enrolled in the course
- Nothing to install — these are plain vanilla JS snippets run from DevTools

## Usage

### 1. Curriculum outline

1. Open the course's **Curriculum** tab.
2. Open DevTools Console (`F12`, or `Cmd+Opt+J` / `Ctrl+Shift+J`).
3. Paste the entire contents of `udemy_curriculum_extractor.js` and hit **Enter** (type `allow pasting` first if your browser blocks paste).
4. It auto-expands all sections, extracts titles, and auto-downloads `<course-name>_curriculum.txt`.
   - Raw data is also left on `window.__udemyCurriculum` if you want to `copy(JSON.stringify(window.__udemyCurriculum, null, 2))` instead.

### 2. Lecture transcripts (per section)

1. Open the **first lecture** of the section you want.
2. Click the **Transcript** tab once so it's visible/loaded.
3. Paste `udemy_transcript_extractor.js` into the console and hit **Enter**.
4. It steps through lectures in that section only, stops automatically at the section boundary, and downloads `udemy_<section-name>.txt`.
5. Move to the first lecture of the **next section** and re-run for the next batch.

**To stop early without losing progress:**
```js
window.stopExtraction = true
```
The script checks this each loop and downloads whatever it's captured so far.

### 3. Coding exercises (per section)

1. Open any lecture/exercise within the section you want — the script detects the section automatically from the current page.
2. Paste `udemy_coding_exercise_extractor.js` into the console and hit **Enter**.
3. It finds every item titled "Coding Exercise…" in that section, clicks into each, reads the Instructions/Hints/Solution Explanation tabs, and downloads one combined `udemy_Section_<N>_coding_exercises.txt`.
4. Move to the next section and re-run.

Same stop flag works here too: `window.stopExtraction = true`.

> If your course titles exercises differently than "Coding Exercise N: …", adjust the `EXERCISE_TITLE_PATTERN` regex near the top of the script.

## Notes & limitations

- All three scripts rely on Udemy's current page markup (`data-purpose` attributes, ARIA states, etc.). If Udemy changes its frontend, selectors may need updating.
- Extraction is **section-by-section by design** — this keeps each run short, gives you natural checkpoints, and avoids one giant unattended script running over an entire course.
- Delays between steps (`DELAY`, `NAV_DELAY`, `TAB_DELAY`, etc.) are tuned for an average connection — bump them up in the script if content isn't loading in time on a slower connection.
- Output files download to your browser's default downloads folder.

## Disclaimer

These scripts are provided for personal, offline reference to content you're already entitled to view as an enrolled student. They are not affiliated with or endorsed by Udemy. You're responsible for using them in accordance with Udemy's Terms of Service and any applicable copyright law — don't use this to redistribute or republish course content.

## License

MIT
