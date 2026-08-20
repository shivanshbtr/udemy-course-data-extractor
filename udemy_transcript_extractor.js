/**
 * Udemy Transcript Extractor — Section-by-Section
 * -------------------------------------------------
 * Reads transcript text already rendered in your logged-in browser session.
 * Does NOT call Udemy's API directly and does NOT handle credentials/tokens.
 *
 * USAGE:
 * 1. Open the FIRST lecture of the section you want to extract.
 * 2. Open the Transcript panel once (click the "Transcript" tab) so it's visible.
 * 3. Paste this whole script into DevTools Console and press Enter
 *    (type "allow pasting" first if Chrome/Firefox blocks the paste).
 * 4. It will walk through lectures within the CURRENT section only, then stop
 *    automatically and download a .txt file for that section.
 * 5. Click into the first lecture of the NEXT section and re-run the script.
 *
 * TO STOP MID-RUN (without losing progress):
 *    Type this in the console and press Enter:
 *       window.stopExtraction = true
 *    The script checks this flag every loop and will download whatever
 *    it captured so far before stopping.
 */

(async function extractUdemySectionTranscripts() {
  window.stopExtraction = false; // reset stop flag each run

  const results = [];
  const DELAY = 2500; // ms to wait for each lecture/transcript to load — increase if slow connection

  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function getActiveCurriculumItem() {
    // Confirmed pattern: the active lecture's <li> has aria-current="true",
    // and its child div carries data-purpose="curriculum-item-{sectionIndex}-{itemIndex}"
    const activeLi = document.querySelector('li[aria-current="true"]');
    if (!activeLi) return null;
    const itemDiv = activeLi.querySelector('[data-purpose^="curriculum-item-"]');
    return itemDiv || null;
  }

  function getSectionIndexFromItem(itemDiv) {
    if (!itemDiv) return null;
    const match = itemDiv.getAttribute('data-purpose').match(/^curriculum-item-(\d+)-(\d+)$/);
    return match ? match[1] : null; // section index as string, e.g. "0"
  }

  function getSectionTitle() {
    // Best-effort human-readable label for filenames/logging — not used for boundary detection
    const itemDiv = getActiveCurriculumItem();
    const sectionIdx = getSectionIndexFromItem(itemDiv);
    return sectionIdx !== null ? `Section ${parseInt(sectionIdx, 10) + 1}` : null;
  }

  function getLectureTitle() {
    const el = document.querySelector('[data-purpose="lecture-title"]') || document.querySelector('h1');
    return el ? el.innerText.trim() : document.title;
  }

  function getCurrentSectionKey() {
    const itemDiv = getActiveCurriculumItem();
    const sectionIdx = getSectionIndexFromItem(itemDiv);
    return sectionIdx !== null ? sectionIdx : '__UNDETECTED__';
  }

  function getTranscriptText() {
    const cues = document.querySelectorAll('[data-purpose="cue-text"]');
    if (cues.length) {
      return Array.from(cues).map(c => c.innerText.trim()).join(' ');
    }
    const panel = document.querySelector('[data-purpose="transcript-panel"]');
    return panel ? panel.innerText.trim() : '[No transcript found on this lecture]';
  }

  function clickNextLecture() {
    const nextBtn = document.querySelector('[data-purpose="go-to-next"]');
    if (nextBtn && !nextBtn.disabled) {
      nextBtn.click();
      return true;
    }
    return false;
  }

  function downloadResults(sectionName) {
    if (results.length === 0) {
      console.log('Nothing captured — no file downloaded.');
      return;
    }
    const safeName = sectionName.replace(/[^a-z0-9]+/gi, '_').slice(0, 60);
    const blob = new Blob([results.join('\n---\n\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `udemy_${safeName || 'section'}.txt`;
    a.click();
    console.log(`Downloaded ${results.length} lecture(s) as udemy_${safeName || 'section'}.txt`);
  }

  const startingSectionKey = getCurrentSectionKey();
  const sectionName = getSectionTitle() || 'Unknown Section';

  if (startingSectionKey === '__UNDETECTED__') {
    console.warn(
      'Could not detect section boundaries on this page — the selectors don\'t match this course\'s layout.\n' +
      'Running this as-is would NOT stop at the end of the section (it would run through the whole course).\n' +
      'Aborting before starting. Please inspect the active lecture in the sidebar and share the HTML so the selectors can be fixed.'
    );
    return;
  }

  console.log(`Starting extraction for section: "${sectionName}"`);

  let safetyCounter = 0;
  const MAX_LECTURES_PER_SECTION = 100; // safety cap

  while (safetyCounter < MAX_LECTURES_PER_SECTION) {
    if (window.stopExtraction) {
      console.log('Stop flag detected — halting and downloading progress so far.');
      break;
    }

    await sleep(DELAY);

    // Check we're still in the same section BEFORE capturing —
    // if we've drifted into a new section, stop without capturing this lecture
    const currentKey = getCurrentSectionKey();
    if (currentKey !== startingSectionKey) {
      console.log('Reached end of section (next section detected). Stopping.');
      break;
    }

    const title = getLectureTitle();
    const transcript = getTranscriptText();
    results.push(`## ${title}\n\n${transcript}\n`);
    console.log(`Captured: ${title}`);

    const hasNext = clickNextLecture();
    if (!hasNext) {
      console.log('No more lectures (end of course). Stopping.');
      break;
    }

    safetyCounter++;
    await sleep(DELAY); // wait for navigation before checking section again
  }

  downloadResults(sectionName);
  console.log('Done with this section. Open the next section\'s first lecture and re-run the script for the next batch.');
})();
