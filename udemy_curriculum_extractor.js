/* ============================================================
   UDEMY CURRICULUM EXTRACTOR
   ------------------------------------------------------------
   USAGE:
   1. Open the course's Curriculum tab on Udemy.
   2. Open DevTools Console (F12 / Ctrl+Shift+J or Cmd+Opt+J).
   3. Paste this ENTIRE script and hit Enter.
   4. It will auto-expand all sections, wait, then extract.
   5. A nicely formatted .txt file (course-name_curriculum.txt) will
      AUTO-DOWNLOAD to your browser's default downloads folder.
   6. Console also shows a preview + raw data in window.__udemyCurriculum
   7. To copy as JSON instead: copy(JSON.stringify(window.__udemyCurriculum, null, 2))
   ============================================================ */

(async function udemyCurriculumExtractor() {

  const DELAY_AFTER_CLICK = 600;   // ms to wait after expanding a section, for lazy content to mount
  const MAX_RETRIES_PER_SECTION = 3;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Lines to strip out of raw innerText when isolating the real title
  // (duration stamps, progress counters, "x of y lectures completed", etc.)
  const NOISE_PATTERNS = [
    /^\d+\s*\/\s*\d+/i,                          // "4 / 4"
    /^\d+\s*of\s*\d+\s*lectures?/i,              // "4 of 4 lectures completed..."
    /completed/i,
    /^\d+\s*(min|hr|hrs|hour|hours)/i,           // "27min", "1hr 24min"
    /^(preview|locked)$/i,
    /^includes?\s/i,                              // "Includes 2 role plays"
    /^\d+\s*(min|hr)/i,
  ];

  function cleanText(rawText) {
    if (!rawText) return "";
    const lines = rawText.split("\n").map((l) => l.trim()).filter(Boolean);
    const clean = lines.filter((line) => !NOISE_PATTERNS.some((re) => re.test(line)));
    return clean.length ? clean[0] : lines[0] || "";
  }

  function findToggleButton(section) {
    return (
      section.querySelector('[data-purpose="section-toggle"]') ||
      section.querySelector('button[aria-expanded]') ||
      section.querySelector('.accordion-panel-module--panel--Eb2ie button') ||
      section.querySelector('[class*="section--panel"] button')
    );
  }

  function extractItemsFromSection(section) {
    const itemNodes = section.querySelectorAll(
      [
        '[data-purpose^="curriculum-item-"] [data-purpose="item-title"]',
        '[data-purpose="curriculum-item-title"]',
        '.curriculum-item-link--curriculum-item--PIRod span',
        'li[data-purpose^="curriculum-item"] span',
        'li[class*="curriculum-item"] [class*="title"]',
      ].join(", ")
    );

    let lectures = Array.from(itemNodes)
      .map((el) => cleanText(el.innerText))
      .filter(Boolean);

    // Fallback: if the specific selectors found nothing but the section clearly
    // has list rows, grab each row's cleaned text directly.
    if (lectures.length === 0) {
      const rows = section.querySelectorAll('li[data-purpose*="curriculum-item"], li[class*="curriculum-item"]');
      lectures = Array.from(rows)
        .map((row) => cleanText(row.innerText))
        .filter(Boolean);
    }

    return [...new Set(lectures)];
  }

  // ---------- STEP 1 + 2 combined: go section by section ----------
  const sectionEls = document.querySelectorAll('[data-purpose^="section-panel-"]');

  if (sectionEls.length === 0) {
    console.warn("No sections found. Make sure you're on the Curriculum tab of a course page.");
    return;
  }

  console.log(`[1/3] Found ${sectionEls.length} sections. Processing one by one (this may take a bit)...`);

  const output = [];

  for (let idx = 0; idx < sectionEls.length; idx++) {
    const section = sectionEls[idx];

    // Scroll into view so Udemy actually mounts/renders this section's content
    section.scrollIntoView({ block: "center" });
    await sleep(150);

    const titleEl = section.querySelector('[data-purpose="section-heading"]');
    const sectionTitle = titleEl ? cleanText(titleEl.innerText) : `Section ${idx + 1}`;

    let lectures = extractItemsFromSection(section);
    let attempts = 0;

    // If empty, try expanding + waiting, retrying a few times (handles lazy render)
    while (lectures.length === 0 && attempts < MAX_RETRIES_PER_SECTION) {
      const toggleBtn = findToggleButton(section);
      if (toggleBtn && toggleBtn.getAttribute("aria-expanded") === "false") {
        toggleBtn.click();
      } else if (toggleBtn) {
        // already marked expanded but content not rendered yet — click to force re-render
        toggleBtn.click();
        await sleep(150);
        toggleBtn.click();
      } else {
        // no toggle found, just click the section itself as a fallback
        section.click();
      }
      await sleep(DELAY_AFTER_CLICK);
      lectures = extractItemsFromSection(section);
      attempts++;
    }

    output.push({ section: sectionTitle, lectures });
    console.log(`  [${idx + 1}/${sectionEls.length}] "${sectionTitle}" -> ${lectures.length} items`);
  }

  console.log("[2/4] Extraction complete.");

  // ---------- STEP 3: Console preview ----------
  let text = "";
  output.forEach(sec => {
    text += `\n=== ${sec.section} ===\n`;
    sec.lectures.forEach((l, i) => (text += `${i + 1}. ${l}\n`));
  });

  console.log(text);
  console.log(`[3/4] Preview above. Extracted ${output.length} sections.`);
  console.log("Data saved to window.__udemyCurriculum (JS object).");
  console.log("Run: copy(JSON.stringify(window.__udemyCurriculum, null, 2))  --> to copy as JSON.");

  window.__udemyCurriculum = output;

  // ---------- STEP 4: Build nicely formatted text + auto-download as .txt ----------
  function buildFormattedText(data) {
    const courseTitleEl = document.querySelector('h1');
    const courseTitle = courseTitleEl ? courseTitleEl.innerText.trim() : "Udemy Course";

    const totalLectures = data.reduce((sum, s) => sum + s.lectures.length, 0);

    let out = "";
    out += "=".repeat(70) + "\n";
    out += `${courseTitle}\n`;
    out += `Curriculum Export | ${data.length} sections | ${totalLectures} items\n`;
    out += `Generated: ${new Date().toLocaleString()}\n`;
    out += "=".repeat(70) + "\n\n";

    data.forEach((sec, idx) => {
      out += `SECTION ${idx + 1}: ${sec.section}\n`;
      out += "-".repeat(70) + "\n";
      if (sec.lectures.length === 0) {
        out += "  (no items found)\n";
      } else {
        sec.lectures.forEach((l, i) => {
          out += `  ${String(i + 1).padStart(2, "0")}. ${l}\n`;
        });
      }
      out += `\n(${sec.lectures.length} items in this section)\n`;
      out += "\n" + "=".repeat(70) + "\n\n";
    });

    return out;
  }

  function downloadAsTxt(content, filename) {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const formattedText = buildFormattedText(output);
  const courseTitleEl = document.querySelector('h1');
  const rawTitle = courseTitleEl ? courseTitleEl.innerText.trim() : "udemy_course";
  const safeFilename =
    rawTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 60) + "_curriculum.txt";

  downloadAsTxt(formattedText, safeFilename);
  console.log(`[4/4] Downloaded formatted file: ${safeFilename}`);

  return output;

})();
