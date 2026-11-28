// Team Builder Unleashed
// Copyright (C) 2026 TeamCrafters
//
// This program is free software: you can redistribute it and/or modify it under the
// terms of the GNU General Public License as published by the Free Software Foundation,
// either version 3 of the License, or (at your option) any later version. This program
// is distributed WITHOUT ANY WARRANTY; see the GNU General Public License for details.

const KEYS = {
  roster: 'tcRosterClipboard',
  uniforms: 'tcUniformClipboard',
  mascot: 'tcMascotClipboard',
  stadium: 'tcStadiumClipboard',
  templates: 'tcSchoolTemplates',
};
const MADDEN_KEYS = Object.fromEntries(Object.entries(KEYS).map(([name, key]) => [name, `${key}:MADDEN27`]));
const ALL_KEYS = [...Object.values(KEYS), ...Object.values(MADDEN_KEYS)];
const STUDIO_URL = 'https://www.teamcrafters.net/team-builder-unleashed/cfb27';
const HELP_URL = 'https://www.teamcrafters.net/team-builder-unleashed/help';
document.getElementById('installedVersion').textContent = `v${chrome.runtime.getManifest().version}`;

function renderMaintenance(stored) {
  document.getElementById("clearMaddenRosterBtn").hidden = !stored[MADDEN_KEYS.roster];
  document.getElementById("clearMaddenSaveChangesBtn").hidden = ![MADDEN_KEYS.stadium, MADDEN_KEYS.mascot, MADDEN_KEYS.uniforms].some(key => stored[key]);
  const roster = stored[KEYS.roster];
  const uniforms = stored[KEYS.uniforms];
  const mascot = stored[KEYS.mascot];
  const stadium = stored[KEYS.stadium];
  const templates = stored[KEYS.templates];
  document.getElementById('clearRosterBtn').hidden = !roster;
  document.getElementById('clearSaveChangesBtn').hidden = !(
    uniforms || mascot || stadium || (Array.isArray(templates) && templates.length)
  );
}

function openTab(url) {
  chrome.tabs.create({ url });
}

document.getElementById('studioLink').addEventListener('click', (event) => {
  event.preventDefault();
  openTab(STUDIO_URL);
});
document.getElementById('maddenStudioLink').addEventListener('click', (event) => { event.preventDefault(); openTab('https://www.teamcrafters.net/team-builder-unleashed/madden27'); });
document.getElementById('clearMaddenRosterBtn').addEventListener('click', async () => {
  if (!confirm('Remove the saved Madden 27 roster? This does not change an EA team.')) return;
  await chrome.storage.local.remove(MADDEN_KEYS.roster);
});
document.getElementById('clearMaddenSaveChangesBtn').addEventListener('click', async () => {
  if (!confirm('Remove saved Madden 27 stadium, mascot, and uniform choices? This does not change an EA team.')) return;
  await chrome.storage.local.remove([MADDEN_KEYS.stadium, MADDEN_KEYS.mascot, MADDEN_KEYS.uniforms]);
});
document.getElementById('helpLink').addEventListener('click', (event) => {
  event.preventDefault();
  openTab(HELP_URL);
});

document.getElementById('clearRosterBtn').addEventListener('click', async () => {
  if (!confirm('Remove the saved roster? This does not change a team you already saved in EA Team Builder.')) return;
  await chrome.storage.local.remove(KEYS.roster);
});

document.getElementById('clearSaveChangesBtn').addEventListener('click', async () => {
  if (!confirm('Remove saved stadium, mascot, uniform, and school-template changes? This does not change a team you already saved in EA Team Builder.')) return;
  await chrome.storage.local.remove([KEYS.uniforms, KEYS.mascot, KEYS.stadium, KEYS.templates]);
});

chrome.storage.local.get(ALL_KEYS, renderMaintenance);
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;
  if (ALL_KEYS.some((key) => changes[key])) {
    chrome.storage.local.get(ALL_KEYS, renderMaintenance);
  }
});
