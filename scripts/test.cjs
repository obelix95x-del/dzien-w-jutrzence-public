// Separate processes keep the global-window fixtures isolated. No npm install required.
const { readdirSync } = require('node:fs');
const { resolve } = require('node:path');
const { spawnSync } = require('node:child_process');
const root = resolve(__dirname, '..');
const suites = readdirSync(resolve(root, 'tests'))
  .filter(name => name.endsWith('.cjs') && !['gallery-browser.cjs', 'qa-browser.cjs', 'qa-a11y.cjs', 'ui-journal-flow.cjs', 'ui-learning-flow.cjs', 'ui-support-flow.cjs', 'ui-posture-flow.cjs', 'qa-compat.cjs', 'ui-direct-flow.cjs', 'ui-direct-day-flow.cjs', 'ui-seated-direct-flow.cjs', 'qa-extra-flows.cjs', 'ui-activity-flow.cjs', 'ui-audio-flow.cjs', 'ui-homework-overview-flow.cjs', 'ui-save-recovery-flow.cjs', 'ui-timeline-guard-flow.cjs', 'ui-navigation-clarity-flow.cjs', 'ui-baked-navigation-flow.cjs', 'ui-graphics-control-flow.cjs', 'ui-stacked-atlas-flow.cjs', 'ui-stacked-stairs-flow.cjs', 'ui-schedule-atlas-continuity-flow.cjs', 'ui-gallery-accessibility-flow.cjs', 'qa-designer.cjs'].includes(name)).sort();
let failures = 0;
for (const name of suites) {
  const start = Date.now();
  const result = spawnSync(process.execPath, [resolve(root, 'tests', name)], {
    cwd: root, encoding: 'utf8', timeout: 240_000, maxBuffer: 8 * 1024 * 1024,
  });
  if (result.status !== 0 || result.error) {
    console.error(`FAIL ${name}\n`, result.error || result.signal || '', result.stdout, result.stderr);
    failures++;
  } else console.log(`PASS ${name} (${((Date.now() - start) / 1000).toFixed(1)}s)`);
}
console.log(`${suites.length - failures}/${suites.length} suites passed`);
process.exitCode = failures ? 1 : 0;
