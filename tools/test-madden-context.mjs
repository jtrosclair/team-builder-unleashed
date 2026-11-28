import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const source = name => fs.readFileSync(new URL(name, root), 'utf8');
const posts = [], requestedKeys = [];
const state = {
  tcRosterClipboard: { teamName: 'College roster', playerCount: 85 },
  'tcRosterClipboard:MADDEN27': { game: 'MADDEN27', teamName: 'NFL roster', playerCount: 53 },
};
const listeners = new Map();
const window = {
  location: { origin: 'https://www.teamcrafters.net', pathname: '/team-builder-unleashed/madden27' },
  addEventListener(type, listener) { listeners.set(type, listener); },
  postMessage(message) { posts.push(message); },
};
const chrome = {
  runtime: { getManifest: () => ({ version: '0.8.0' }), getURL: value => `chrome-extension://test/${value}` },
  storage: {
    local: { async get(keys) { requestedKeys.push(...(Array.isArray(keys) ? keys : [keys])); return Object.fromEntries((Array.isArray(keys) ? keys : [keys]).map(key => [key, state[key]])); } },
    onChanged: { addListener() {} },
  },
};
const context = vm.createContext({ window, location: window.location, chrome, TextEncoder, crypto: webcrypto,
  fetch() { throw new Error('Pending Madden catalogs must not fetch CFB data.'); } });
for (const name of ['madden-game-data.js', 'game-context.js', 'studio-web-bridge.js']) vm.runInContext(source(name), context);
async function request(type, payload = {}, requestId = 'test') {
  listeners.get('message')({ source: window, origin: window.location.origin, data: {
    namespace: 'teamcrafters.studio', bridgeVersion: 1, source: 'teamcrafters-page', type, requestId, payload,
  } });
  // Drain the asynchronous hash and storage work without assuming crypto resolves in a microtask.
  for (let attempt = 0; attempt < 100 && !posts.some(post => post.requestId === requestId); attempt++) await new Promise(resolve => setTimeout(resolve, 2));
  const result = posts.findLast(post => post.requestId === requestId);
  assert.ok(result, `No response to ${type}`);
  return result;
}
listeners.get('message')({ source: window, origin: window.location.origin, data: {
  namespace: 'teamcrafters.studio', bridgeVersion: 1, source: 'teamcrafters-page', type: 'TC_STUDIO_HELLO',
} });
const ready = posts.at(-1).payload;
assert.deepEqual(Array.from(ready.supportedGames), ['MADDEN27']);
assert.equal(ready.capabilities.includes('workspace.import'), false);
assert.equal(ready.capabilities.some(value => value.startsWith('schoolTemplates.')), false);
const workspace = await request('TC_STUDIO_GET_WORKSPACE', { game: 'MADDEN27' }, 'workspace');
assert.equal(workspace.payload.game, 'MADDEN27');
assert.equal(workspace.payload.roster.teamName, 'NFL roster');
assert.ok(requestedKeys.every(key => key.endsWith(':MADDEN27')));
const wrong = await request('TC_STUDIO_GET_WORKSPACE', { game: 'CFB27' }, 'wrong');
assert.equal(wrong.payload.code, 'UNSUPPORTED_GAME');
const prestige = await request('TC_STUDIO_GET_SCHOOL_TEMPLATES', { game: 'MADDEN27' }, 'prestige');
assert.equal(prestige.payload.code, 'FEATURE_UNAVAILABLE');
const csv = await request('TC_STUDIO_IMPORT_ROSTER_CSV', { game: 'MADDEN27', teamName: 'NFL roster', csv: 'same schema' }, 'csv');
assert.equal(csv.payload.code, 'FEATURE_UNAVAILABLE');
const identity = await request('TC_STUDIO_GET_IDENTITY', { game: 'MADDEN27' }, 'identity');
assert.deepEqual(Array.from(identity.payload.catalogs.stadiums), []);
assert.deepEqual(Array.from(identity.payload.catalogs.mascots), []);
console.log('Madden context: isolated workspace, pending catalogs/import, cross-game rejection, and no prestige passed.');
