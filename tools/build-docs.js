// Renders the HTML sources in docs/src/ to PDF files in docs/ using Playwright (Chromium).
// Usage:  node tools/build-docs.js            (needs: npm i -g playwright, or a local install)
const path = require('path');
const { chromium } = require('playwright');

const DOCS = path.join(__dirname, '..', 'docs');
const JOBS = [
  { src: 'report.html',         out: 'Case_Study_89_Report.pdf', a4: true },
  { src: 'learning-guide.html', out: 'Learning_Guide.pdf',       a4: true },
  { src: 'code-tutor.html',      out: 'Code_and_Concepts_Tutor.pdf', a4: true },
  { src: 'walkthrough.html',     out: 'Project_Walkthrough.pdf',  a4: true },
  { src: 'presentation.html',   out: 'Presentation.pdf',         a4: false },
];

(async () => {
  const browser = await chromium.launch();
  for (const job of JOBS) {
    const page = await browser.newPage();
    await page.goto('file://' + path.join(DOCS, 'src', job.src), { waitUntil: 'load' });
    const options = { path: path.join(DOCS, job.out), printBackground: true, preferCSSPageSize: true };
    if (!job.a4) { options.width = '1280px'; options.height = '720px'; }
    await page.pdf(options);
    console.log('wrote docs/' + job.out);
    await page.close();
  }
  await browser.close();
})();
