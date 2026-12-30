// Cross-platform npm entry for the Python standard-library packer.
const {spawnSync} = require('node:child_process');
const {resolve} = require('node:path');
const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const result = spawnSync(python, [resolve(__dirname, '../build_offline.py'), ...process.argv.slice(2)], {stdio:'inherit'});
if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
