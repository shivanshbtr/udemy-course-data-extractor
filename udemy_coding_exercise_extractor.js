/**
 * Udemy Coding Exercise Extractor — Section-by-Section
 * -----------------------------------------------------
 * Extracts Instructions + Hints + Solution explanation text from every
 * "Coding Exercise" item within the CURRENT section only. Skips video
 * lectures and reading items entirely.
 *
 * Reads content already rendered in your logged-in browser session.
 * Does NOT call Udemy's API directly and does NOT handle credentials/tokens.
 *
 * USAGE:
 * 1. Open ANY lecture/exercise within the section you want (the script
 *    detects the section from whatever page you're currently on).
 * 2. Paste this whole script into DevTools Console and press Enter
 *    (type "allow pasting" first if prompted).
 * 3. It will find all coding exercises in that section, click into each one,
 *    read all 3 tabs, and download one combined .txt file for the section.
 * 4. Move to the next section and re-run.
 *
 * TO STOP MID-RUN:
 *    window.stopExtraction = true
 *
 * CONFIG: if your course doesn't title exercises "Coding Exercise N: ...",
 * adjust EXERCISE_TITLE_PATTERN below.
 */

(async function extractUdemyCodingExercises() {
  window.stopExtraction = false;

  const EXERCISE_TITLE_PATTERN = /^coding exercise/i;
  const NAV_DELAY = 2000;   // wait after clicking into an exercise, for the page to load
  const TAB_DELAY = 1800;   // wait after clicking a tab, for its content to populate
  const MAX_WAIT = 8000;    // max time to poll for an element before giving up

  const sleep = ms => new Promise(r => setTimeout(r, ms));

  async function waitFor(checkFn, timeout = MAX_WAIT, interval = 300) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const result = checkFn();
      if (result) return result;
      await sleep(interval);
    }
    return null;
  }

  function getActiveCurriculumItem() {
    const activeLi = document.querySelector('li[aria-current="true"]');
    if (!activeLi) return null;
    return activeLi.querySelector('[data-purpose^="curriculum-item-"]') || null;
  }

  function getSectionIndexFromItem(itemDiv) {
    if (!itemDiv) return null;
    const match = itemDiv.getAttribute('data-purpose').match(/^curriculum-item-(\d+)-(\d+)$/);
    return match ? match[1] : null;
  }

  function getAllExerciseItemsInCurrentSection() {
    const activeItemDiv = getActiveCurriculumItem();
    const sectionIdx = getSectionIndexFromItem(activeItemDiv);
    if (sectionIdx === null) return { sectionIdx: null, items: [] };

    const allItems = Array.from(document.querySelectorAll(`[data-purpose^="curriculum-item-${sectionIdx}-"]`));
    const exerciseItems = allItems.filter(item => {
      const titleEl = item.querySelector('[data-purpose="item-title"]');
      return titleEl && EXERCISE_TITLE_PATTERN.test(titleEl.innerText.trim());
    });
    return { sectionIdx, items: exerciseItems };
  }

  function clickTabByLabel(label) {
    const tabButtons = Array.from(document.querySelectorAll('[role="tab"]'));
    const btn = tabButtons.find(b => b.innerText.trim().toLowerCase() === label.toLowerCase());
    if (!btn) return false;
    btn.click();
    return true;
  }

  function getActiveTabPanelText() {
    // NOTE: the [role="tabpanel"] elements in the header render empty on this course's
    // layout — actual content lives in a separate sibling container instead.
    const container = document.querySelector('[data-purpose="tab-content"]');
    if (!container) return null;
    const richText = container.querySelector('[data-purpose="safely-set-inner-html:rich-text-viewer:html"]');
    if (richText) return richText.innerText.trim();
    const text = container.innerText.trim();
    return text || null;
  }

  async function extractCurrentExercise() {
    // Wait for the exercise panel to actually load
    const loaded = await waitFor(() =>
      document.querySelector('[data-purpose="exercise-title"]')
    );
    if (!loaded) {
      return { title: '[Failed to load exercise]', instructions: '', hints: '', solution: '' };
    }

    await sleep(500); // let Instructions tab (default active) fully render

    const titleEl = document.querySelector('[data-purpose="exercise-title"]');
    const title = titleEl ? titleEl.innerText.trim() : '[Unknown exercise title]';

    // Instructions tab is usually active by default, but click it explicitly to be sure
    clickTabByLabel('Instructions');
    await sleep(TAB_DELAY);
    const instructions = getActiveTabPanelText() || '[No instructions found]';

    let hints = '[No hints tab found]';
    if (clickTabByLabel('Hints')) {
      await sleep(TAB_DELAY);
      hints = getActiveTabPanelText() || '[No hints provided for this exercise]';
    }

    let solution = '[No solution explanation tab found]';
    if (clickTabByLabel('Solution explanation')) {
      await sleep(TAB_DELAY);
      solution = getActiveTabPanelText() || '[No solution explanation provided]';
    }

    return { title, instructions, hints, solution };
  }

  function downloadResults(results, sectionIdx) {
    if (results.length === 0) {
      console.log('No coding exercises found in this section — nothing downloaded.');
      return;
    }
    const body = results.map(r =>
      `## ${r.title}\n\n### Instructions\n${r.instructions}\n\n### Hints\n${r.hints}\n\n### Solution Explanation\n${r.solution}\n`
    ).join('\n---\n\n');

    const blob = new Blob([body], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `udemy_Section_${parseInt(sectionIdx, 10) + 1}_coding_exercises.txt`;
    a.click();
    console.log(`Downloaded ${results.length} exercise(s).`);
  }

  const { sectionIdx, items } = getAllExerciseItemsInCurrentSection();

  if (sectionIdx === null) {
    console.warn('Could not detect the current section. Make sure a lecture/exercise page is open, then re-run.');
    return;
  }

  if (items.length === 0) {
    console.log(`No items matching "Coding Exercise" title pattern found in section ${parseInt(sectionIdx, 10) + 1}.`);
    return;
  }

  console.log(`Found ${items.length} coding exercise(s) in Section ${parseInt(sectionIdx, 10) + 1}. Starting extraction...`);

  const results = [];

  for (let i = 0; i < items.length; i++) {
    if (window.stopExtraction) {
      console.log('Stop flag detected — halting and downloading progress so far.');
      break;
    }

    // Re-query the item fresh each loop since the DOM re-renders after navigation
    const { items: freshItems } = getAllExerciseItemsInCurrentSection();
    const targetItem = freshItems[i];
    if (!targetItem) {
      console.warn(`Could not re-find exercise ${i + 1} after navigation — skipping.`);
      continue;
    }

    targetItem.click();
    await sleep(NAV_DELAY);

    const data = await extractCurrentExercise();
    results.push(data);
    console.log(`Captured (${i + 1}/${items.length}): ${data.title}`);
  }

  downloadResults(results, sectionIdx);
  console.log('Done with this section\'s coding exercises. Open a lecture in the next section and re-run for the next batch.');
})();
