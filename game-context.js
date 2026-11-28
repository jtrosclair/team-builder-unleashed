// Packaged game selection. Each page world gets its own scoped context.
(function () {
  'use strict';
  const isMadden = /^\/games\/madden-nfl\/team-builder(?:\/|$)/.test(location.pathname) ||
    /^\/team-builder-unleashed\/madden27\/?$/.test(location.pathname);
  const game = isMadden ? 'MADDEN27' : 'CFB27';
  const code = game.toLowerCase();
  const data = isMadden ? window.TBUMaddenGameData : null;
  const status = feature => isMadden ? data?.features?.[feature]?.status || 'pending' : 'available';
  const bundled = file => `games/madden27/${file}`;
  const keys = Object.fromEntries(['tcRosterClipboard', 'tcUniformClipboard', 'tcMascotClipboard',
    'tcStadiumClipboard', 'tcSchoolTemplates', 'tcUnleashedSaveSettings'].map(key => [key, isMadden ? `${key}:MADDEN27` : key]));
  async function readCatalog(feature) {
    if (!isMadden || status(feature) !== 'available' || !data.files[feature]) return null;
    const response = await fetch(chrome.runtime.getURL(bundled(data.files[feature])));
    if (!response.ok) throw new Error('Madden choices could not be loaded.');
    const catalog = await response.json();
    if (catalog.game !== game || catalog.schemaVersion !== 1) throw new Error('Choose a Madden catalog.');
    return catalog;
  }
  const context = Object.freeze({
    game, code, isMadden, label: isMadden ? 'Madden 27' : 'CFB 27', keys, status, data, readCatalog,
    templateId: isMadden ? data?.native?.templateId : 1238,
    rosterPath: isMadden ? (data?.files?.roster ? bundled(data.files.roster) : null) : 'base-template/roster.json',
    visualsPath: isMadden ? (data?.files?.visuals ? bundled(data.files.visuals) : null) : 'base-template/character_visuals.json',
    portraitPath: isMadden ? (data?.files?.portraitMap ? bundled('portrait-map-runtime.json') : null) : 'reference/portrait-catalog.json',
    rosterUrl: isMadden ? 'https://cdn.mcr.ea.com/teamcrafters/madden27_teamcrafters.json/0-applicationjson-roster.json' : null,
    visualsUrl: isMadden ? 'https://cdn.mcr.ea.com/teamcrafters/madden27_teamcrafters.json/0-applicationjson-character_visuals.json' : null,
  });
  Object.defineProperty(window, 'TBUGame', { value: context });
  if (isMadden) Object.defineProperty(window, 'TBURemoteOptions', { value: {
    async get() {
      const catalog = await readCatalog('equipment');
      return { equipment: { editableSlotIds: (catalog?.slots || []).filter(slot =>
        slot.exposure === 'standard' && slot.loadoutCategory === 0 && ![97,112,113,129].includes(slot.slotId)).map(slot => slot.slotId) } };
    },
    async loadCatalog(kind) {
      const catalog = await readCatalog(kind);
      return (catalog?.items || []).map(row => kind === 'mascots'
        ? { TMAN: row.assetName, TeamName: row.teamName, MascotName: row.mascotName }
        : { ...row, id: row.stadiumId });
    },
  } });
})();
