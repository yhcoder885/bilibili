const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const script = path.join(__dirname, '..', 'game.js');
if (fs.existsSync(script)) require(script);
const game = globalThis.Game;

function fresh() {
  assert.ok(game, 'the classic script must provide the playable simulation');
  return game.create();
}

function doAction(state, site, action) {
  const result = game.act(state, site, action);
  assert.ok(result.ok, site + '/' + action + ' — ' + result.message);
}

const route = [
  ['camp', 'handover'], ['station', 'radio'],
  ['spring', 'sample'], ['grove', 'trace'], ['station', 'compare'],
  ['yard', 'manifest'], ['greenhouse', 'testimony'],
  ['clinic', 'register'], ['relay', 'tune'], ['sluice', 'ferry'],
  ['sluice', 'gauge'], ['station', 'prime'],
  ['camp', 'rollcall']
];

test('the handover unlocks the pump station and cannot be collected twice', () => {
  const s = fresh();
  assert.equal(game.time(s).label, '08:20');
  assert.equal(game.objective(s).targetId, 'camp');
  assert.equal(game.act(s, 'station', 'radio').ok, false);
  doAction(s, 'camp', 'handover');
  assert.equal(game.objective(s).targetId, 'station');
  assert.equal(game.objective(s).steps[0].done, true);
  const snapshot = JSON.stringify(s);
  assert.equal(game.act(s, 'camp', 'handover').ok, false);
  assert.equal(JSON.stringify(s), snapshot);
});

for (const choice of ['town', 'marsh', 'share']) {
  test('the ' + choice + ' ending is reachable through the map actions and preserved in the journal', () => {
    const s = fresh();
    const chapters = new Set();
    for (const [site, action] of route) {
      chapters.add(game.objective(s).chapter);
      assert.equal(game.objective(s).targetId, action === 'prime' ? 'grove' : site);
      if (action === 'prime') {
        const prime = game.actions(s, site).find(a => a.id === action);
        assert.equal(prime.available, false);
        doAction(s, 'grove', 'cut');
        assert.ok(game.craft(s, 'filter').ok);
        assert.equal(game.objective(s).targetId, 'station');
      }
      if (action === 'ferry') {
        const bottles = s.bag.water;
        doAction(s, site, action);
        assert.equal(s.bag.water, bottles - 1);
      } else {
        doAction(s, site, action);
      }
      if (action === 'prime') assert.equal(s.bag.filter, 0);
    }
    assert.ok(chapters.size >= 5);
    assert.equal(game.actions(s, 'sluice').find(a => a.id === 'share').available, false);
    if (choice === 'share') {
      doAction(s, 'greenhouse', 'mend');
      doAction(s, 'clinic', 'deliver');
    }
    doAction(s, 'sluice', choice);
    assert.equal(game.ending(s).id, choice);
    assert.ok(game.journal(s).some(e => e.title === game.ending(s).title));
    assert.equal(game.act(s, 'sluice', choice === 'town' ? 'marsh' : 'town').ok, false);
    assert.ok(game.objective(s).steps.every(step => step.done));
  });
}

test('harvesting lowers ecological reserves and a depleted patch grows back', () => {
  const s = fresh();
  const original = s.eco.plants;
  let harvested = 0;
  while (game.actions(s, 'grove').find(a => a.id === 'forage').available && harvested < 12) {
    doAction(s, 'grove', 'forage');
    harvested++;
  }
  assert.ok(harvested > 0 && harvested < 12);
  assert.ok(s.eco.plants < original);
  const low = s.eco.plants;
  game.tick(s, 720);
  assert.ok(s.eco.plants > low);
  assert.equal(game.actions(s, 'grove').find(a => a.id === 'forage').available, true);
});

test('rain, drought and travel affect reserves differently, with reproducible time advancement', () => {
  const rested = fresh();
  const walked = fresh();
  const stepped = fresh();
  const weather = new Set([rested.weather]);
  game.tick(rested, 240);
  game.tick(walked, 240, true);
  for (let i = 0; i < 240; i++) game.tick(stepped, 1);
  assert.ok(walked.stats.energy < rested.stats.energy);
  assert.ok(walked.stats.water < rested.stats.water);
  assert.equal(rested.clock, stepped.clock);
  assert.ok(Math.abs(rested.eco.water - stepped.eco.water) < 0.01);
  for (let i = 0; i < 8; i++) {
    game.tick(rested, 180);
    weather.add(rested.weather);
  }
  assert.ok(weather.size > 1);
});

test('using and crafting consume only the required items on success', () => {
  const s = fresh();
  s.bag.bandage = 0;
  s.bag.fiber = 0;
  assert.equal(game.craft(s, 'bandage').ok, false);
  doAction(s, 'grove', 'cut');
  const count = s.bag.fiber;
  assert.ok(game.craft(s, 'bandage').ok);
  assert.ok(s.bag.fiber < count);
  s.stats.health = 40;
  assert.ok(game.use(s, 'bandage').ok);
  assert.ok(s.stats.health > 40);
  assert.equal(s.bag.bandage, 0);
  assert.equal(game.use(s, 'bandage').ok, false);
  assert.equal(game.use(s, 'scrap').ok, false);
});

test('exhaustion interrupts activities and recovery keeps the story and returns to camp', () => {
  const s = fresh();
  doAction(s, 'camp', 'handover');
  game.tick(s, 7000, true);
  assert.equal(s.downed, true);
  const time = s.clock;
  assert.equal(game.act(s, 'station', 'radio').ok, false);
  game.tick(s, 10);
  assert.equal(s.clock, time);
  assert.ok(game.recover(s).ok);
  assert.equal(s.downed, false);
  assert.ok(s.stats.health > 0);
  assert.equal(game.objective(s).targetId, 'station');
  doAction(s, 'station', 'radio');
});

test('saves restore the latest chapter and recover the preceding file after corruption', () => {
  const data = new Map();
  globalThis.localStorage = {
    getItem: k => data.get(k) ?? null,
    setItem: (k, value) => data.set(k, value),
    removeItem: k => data.delete(k)
  };
  try {
    assert.equal(game.load(), null);
    const s = fresh();
    doAction(s, 'camp', 'handover');
    assert.equal(game.save(s), true);
    const firstKey = [...data.keys()][0];
    doAction(s, 'station', 'radio');
    assert.equal(game.save(s), true);
    assert.equal(game.objective(game.load()).targetId, 'spring');
    data.set(firstKey, '{');
    assert.equal(game.objective(game.load()).targetId, 'station');
    data.clear();
    data.set(firstKey, JSON.stringify({version: 1, clock: 0, bag: {water: -2}, stats: {health: 200}}));
    const rebuilt = game.load();
    assert.ok(rebuilt);
    assert.ok(rebuilt.stats.health <= 100);
    assert.equal(rebuilt.bag.water, 0);
    assert.ok(Array.isArray(rebuilt.log));
    assert.ok(game.actions(rebuilt, 'camp').length);

    require('../world.js');
    const invalidPosition = game.create();
    for (const [x, y] of [[-50000, 25000], [39.125, 42.5]]) {
      assert.equal(World.validPosition(x, y), false);
      Object.assign(invalidPosition.player, {x, y});
      data.clear();
      data.set(firstKey, JSON.stringify(invalidPosition));
      const repaired = game.load();
      assert.equal(repaired.player.x, World.start.x);
      assert.equal(repaired.player.y, World.start.y);
    }

    const previousVersion = game.create();
    previousVersion.version = 1;
    for (const [site, action] of route) {
      if (action === 'prime') break;
      if (action !== 'ferry') previousVersion.flags[action] = true;
    }
    data.set(firstKey, JSON.stringify(previousVersion));
    const migrated = game.load();
    assert.equal(game.objective(migrated).chapter, '第五章');
    assert.equal(migrated.flags.ferry, true);
  } finally {
    delete globalThis.localStorage;
  }
});

test('the ferry can be resupplied after the player drank the starting water', () => {
  const s = fresh();
  for (const [site, id] of route) {
    if (id === 'ferry') break;
    doAction(s, site, id);
  }
  while (s.bag.water > 0) {
    assert.ok(game.use(s, 'water').ok);
    if (s.bag.water) game.tick(s, 15);
  }
  assert.equal(game.act(s, 'sluice', 'ferry').ok, false);
  assert.match(game.actions(s, 'sluice').find(a => a.id === 'ferry').reason, /营地/);
  doAction(s, 'camp', 'refill');
  doAction(s, 'sluice', 'ferry');
  assert.equal(game.objective(s).chapter, '第五章');
});

test('a day of field work consumes enough supplies to make a camp break valuable', () => {
  const s = fresh();
  const {energy, food, water} = s.stats;
  for (const [site, id] of route) {
    if (id === 'prime') break;
    doAction(s, site, id);
  }
  assert.ok(energy - s.stats.energy >= 24);
  assert.ok(food - s.stats.food >= 19);
  assert.ok(water - s.stats.water >= 25);
  const tired = s.stats.energy;
  doAction(s, 'camp', 'rest');
  assert.ok(s.stats.energy > tired + 20);
  assert.ok(game.use(s, 'ration').ok);
  assert.ok(game.use(s, 'water').ok);
});

test('replanting reed roots restores habitat and a fresh planting needs time to settle', () => {
  const s = fresh();
  assert.equal(game.act(s, 'grove', 'replant').ok, false);
  doAction(s, 'grove', 'forage');
  const initial = {...s.eco};
  const roots = s.bag.roots;
  doAction(s, 'grove', 'replant');
  assert.ok(s.bag.roots < roots);
  assert.ok(s.eco.plants > initial.plants && s.eco.wildlife > initial.wildlife);
  assert.equal(game.act(s, 'grove', 'replant').ok, false);
  game.tick(s, 240);
  assert.equal(game.actions(s, 'grove').find(a => a.id === 'replant').available, true);
});

test('local supplies support a four-day circuit of field work, filtering, cooking and sleeping', () => {
  const s = fresh();
  for (let i = 0; i < 16; i++) {
    if (s.stats.water < 85) {
      if (!s.bag.water) {
        if (game.actions(s, 'camp').find(a => a.id === 'refill').available) doAction(s, 'camp', 'refill');
        else {
          doAction(s, 'grove', 'cut');
          doAction(s, 'yard', 'salvage');
          doAction(s, 'spring', 'draw');
          assert.ok(game.craft(s, 'filter').ok);
          assert.ok(game.craft(s, 'water').ok);
        }
      }
      assert.ok(game.use(s, 'water').ok);
    }
    if (s.stats.food < 75) {
      if (!s.bag.ration) {
        doAction(s, 'greenhouse', 'harvest');
        assert.ok(game.craft(s, 'ration').ok);
      }
      assert.ok(game.use(s, 'ration').ok);
    }
    if (s.stats.energy < 70) doAction(s, 'camp', 'rest');
    game.tick(s, 270, true);
    assert.equal(s.downed, false);
  }
  assert.ok(game.time(s).day >= 5);
  assert.ok(s.stats.health > 45);
});

test('rain speeds collection in an emptied water barrel and improves the wetland water balance', () => {
  function collectDuring(phase) {
    const s = fresh();
    for (let i = 0; i < 8 && s.weather !== phase; i++) {
      game.tick(s, 360 - s.clock % 360);
      s.stats = {health: 100, energy: 100, food: 100, water: 100};
    }
    assert.equal(s.weather, phase);
    s.stocks.refill = 0;
    const before = s.eco.water;
    game.tick(s, 160);
    return {stock: game.actions(s, 'camp').find(a => a.id === 'refill').stock, change: s.eco.water - before};
  }
  const rain = collectDuring('小雨');
  const heat = collectDuring('干热');
  assert.ok(rain.stock > heat.stock);
  assert.ok(rain.change > 0 && heat.change < 0);
});

test('the shared-shift ending can be reached from spawn by walking to each real interaction point', () => {
  require('../world.js');
  const s = fresh();
  function visit(site, id) {
    const destination = World.siteById[site];
    let frames = 0;
    for (; frames < 1600; frames++) {
      if (World.stepTo(s, destination, 0.15)) break;
      if ((frames + 1) % 40 === 0) game.tick(s, 1, true);
    }
    assert.ok(frames < 1600, 'route to ' + site + ' finished');
    assert.equal(World.nearest(s)?.id, site);
    doAction(s, site, id);
  }
  for (const [site, id] of route) {
    if (id === 'prime') {
      visit('grove', 'cut');
      assert.ok(game.craft(s, 'filter').ok);
    }
    visit(site, id);
    if (id === 'testimony') visit(site, 'mend');
    if (id === 'register') visit(site, 'deliver');
  }
  visit('sluice', 'share');
  assert.equal(game.ending(s).id, 'share');
});

function endCampaign() {
  const s = fresh();
  for (const [site, action] of route) {
    if (action === 'prime') {
      doAction(s, 'grove', 'cut');
      assert.ok(game.craft(s, 'filter').ok);
    }
    doAction(s, site, action);
  }
  doAction(s, 'sluice', 'town');
  return s;
}

function roundTrip(s) {
  const data = new Map();
  globalThis.localStorage = {getItem: k => data.get(k) ?? null, setItem: (k, value) => data.set(k, value)};
  try {
    assert.ok(game.save(s));
    return game.load();
  } finally { delete globalThis.localStorage; }
}

test('the completed rain shelter gathers faster and holds six units across days and a reload', () => {
  assert.equal(game.act(fresh(), 'camp', 'cistern').ok, false);
  const s = endCampaign();
  assert.equal(game.act(s, 'camp', 'cistern').ok, false);
  doAction(s, 'grove', 'cut');
  doAction(s, 'yard', 'salvage');
  doAction(s, 'yard', 'salvage');
  assert.ok(game.craft(s, 'filter').ok);
  const baseline = structuredClone(s);
  const materials = {...s.bag};
  doAction(s, 'camp', 'cistern');
  assert.equal(s.bag.scrap, materials.scrap - 4);
  assert.equal(s.bag.fiber, materials.fiber - 2);
  assert.equal(s.bag.filter, materials.filter - 1);
  assert.equal(game.act(s, 'camp', 'cistern').ok, false);
  assert.ok(game.projects(s).find(p => p.id === 'cistern').done);
  baseline.clock = s.clock;
  baseline.weather = s.weather;
  baseline.stocks.refill = s.stocks.refill = 0;
  for (let day = 0; day < 3; day++) {
    for (const state of [s, baseline]) {
      state.stats = {health: 100, water: 100, food: 100, energy: 100};
      game.tick(state, 180);
    }
    assert.ok(s.stocks.refill > baseline.stocks.refill);
    for (const state of [s, baseline]) game.tick(state, 1260);
    assert.equal(game.actions(s, 'camp').find(a => a.id === 'refill').stock, 6);
    assert.equal(game.actions(baseline, 'camp').find(a => a.id === 'refill').stock, 3);
    if (day < 2) baseline.stocks.refill = s.stocks.refill = 0;
  }
  const loaded = roundTrip(s);
  assert.equal(loaded.stocks.refill, 6);
  assert.equal(game.act(loaded, 'camp', 'cistern').ok, false);
});

test('the observation box opens three surveys on different days and preserves each field note', () => {
  const s = endCampaign();
  doAction(s, 'yard', 'salvage');
  doAction(s, 'grove', 'forage');
  doAction(s, 'grove', 'cut');
  doAction(s, 'grove', 'cut');
  doAction(s, 'camp', 'hide');
  const sightings = [['grove', 'rail'], ['sluice', 'sandpiper'], ['spring', 'heron']];
  const days = new Set();
  for (const [site, id] of sightings) {
    let attempts = 0;
    while (!game.actions(s, site).find(a => a.id === id)?.available && attempts++ < 72) {
      s.stats = {health: 100, water: 100, food: 100, energy: 100};
      game.tick(s, 60);
    }
    assert.ok(attempts <= 72, id + ' can be observed through normal weather and light cycles');
    doAction(s, site, id);
    days.add(game.time(s).day);
    assert.equal(game.act(s, site, id).ok, false);
    if (id === 'rail') {
      const sameDay = roundTrip(s);
      assert.match(game.actions(sameDay, 'sluice').find(a => a.id === 'sandpiper').reason, /明天/);
    }
  }
  assert.equal(days.size, 3);
  assert.equal(game.journal(s).filter(n => n.type === '物种调查').length, 3);
  assert.ok(game.projects(s).find(p => p.id === 'hide').steps.every(step => step.done));
  const loaded = roundTrip(s);
  assert.equal(game.projects(loaded).find(p => p.id === 'hide').done, true);
  assert.equal(game.journal(loaded).filter(n => n.type === '物种调查').length, 3);
  assert.equal(game.act(loaded, 'camp', 'hide').ok, false);
});
