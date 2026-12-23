import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('Hesabino AI is loaded, cached offline and included in Android web assets', async () => {
 const [html,sw,workflow,module] = await Promise.all([read('index.html'),read('sw.js'),read('.github/workflows/build.yml'),read('hesabino-ai.js')]);
 assert.match(html,/hesabino-ai\.js/);
 assert.match(sw,/hesabino-ai\.js/);
 assert.match(workflow,/cp hesabino-ai\.js www\/hesabino-ai\.js/);
 assert.match(workflow,/node --check hesabino-ai\.js/);
 assert.match(workflow,/confirm_apk_build/);
 assert.match(workflow,/inputs\.confirm_apk_build == true/);
 assert.doesNotMatch(workflow,/^  push:/m);
 assert.match(module,/\/api\/ai\/chat/);
 assert.match(module,/\/api\/ai\/analyze/);
 assert.match(module,/S\.tg\?\.cloudToken/);
 assert.doesNotMatch(module,/x\.t\s*\|\|\s*'[^']*'\s*,?\s*description/);
});

test('Worker AI endpoints require a paired device and Workers AI binding', async () => {
 const worker = await read('cloud/telegram-worker/src/index.js');
 const wrangler = await read('cloud/telegram-worker/wrangler.toml');
 assert.match(worker,/\/api\/ai\/chat/);
 assert.match(worker,/\/api\/ai\/analyze/);
 assert.match(worker,/if\(!env\.AI\|\|typeof env\.AI\.run!==\"function\"\)/);
 assert.match(worker,/const deviceId=await authorized\(req,env\)/);
 assert.match(worker,/rate.count>12/);
 assert.match(worker,/ai_binding_configured:!!env.AI/);
 assert.match(worker,/@cf\/zai-org\/glm-4\.7-flash/);
 assert.match(wrangler,/\[ai\][\s\S]*binding = \"AI\"/);
});
