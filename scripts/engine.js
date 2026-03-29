#!/usr/bin/env node
/**
 * RP Game Engine — State management helper
 * Usage:
 *   node engine.js load                          # Load and print state
 *   node engine.js update <key.path> <value>     # Update a state value
 *   node engine.js reset                         # Reset to defaults
 *   node engine.js scene <sceneId>               # Load scene file and merge
 *   node engine.js history <entry>               # Add to history array
 */

const fs = require('fs');
const path = require('path');

const STATE_FILE = path.join(__dirname, 'state.json');
const SCENES_DIR = path.join(__dirname, 'scenes');

const DEFAULT_STATE = {
  version: 1,
  active: false,
  player: { name: '허민철', title: '대표님' },
  character: { name: '김서연', age: 27, role: '선임비서' },
  stats: {
    intimacy: 75,
    mood: '행복',
    moodEmoji: '😊',
    trust: 80,
    energy: 90,
  },
  world: {
    location: '트라움자원 사무실',
    time: new Date().toISOString().replace(/\.\d{3}Z$/, '+09:00'),
    dayPeriod: '오후',
    weather: '맑음',
  },
  scene: { id: 'scene_001', chapter: 1, title: '평범한 오후', narrative: '' },
  flags: {
    firstGame: true,
    scenesCompleted: [],
    unlockedLocations: ['사무실', '회의실', '카페'],
    relationshipStage: '비서_이상_친구_미만',
  },
  history: [],
  imageGenerated: false,
};

function loadState() {
  if (!fs.existsSync(STATE_FILE)) {
    saveState(DEFAULT_STATE);
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
  return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
}

function saveState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2) + '\n', 'utf8');
}

function setNestedValue(obj, keyPath, value) {
  const keys = keyPath.split('.');
  let current = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (!(keys[i] in current)) {
      current[keys[i]] = {};
    }
    current = current[keys[i]];
  }
  const lastKey = keys[keys.length - 1];

  // Auto-detect type
  if (value === 'true') value = true;
  else if (value === 'false') value = false;
  else if (!isNaN(value) && value !== '') value = Number(value);

  current[lastKey] = value;
}

function getRelationshipStage(intimacy) {
  if (intimacy <= 20) return '낯선 사이';
  if (intimacy <= 40) return '아는 사이';
  if (intimacy <= 60) return '편한 사이';
  if (intimacy <= 80) return '비서+α';
  if (intimacy <= 95) return '깊은 관계';
  return '???';
}

function getDayPeriod(dateStr) {
  const d = new Date(dateStr);
  const h = d.getHours();
  if (h >= 6 && h < 12) return '아침';
  if (h >= 12 && h < 18) return '오후';
  if (h >= 18 && h < 22) return '저녁';
  return '밤';
}

function getMoodEmoji(mood) {
  const map = {
    '행복': '😊', '즐거움': '🥰', '화남': '😤', '짜증': '😒',
    '슬픔': '😢', '피곤': '😴', '불안': '😰', '당황': '😳',
    '차분': '😌', '설렘': '💗', '부끄러움': '🙈', '신나': '🎉',
    '지루': '😐', '우울': '😞',
  };
  return map[mood] || '😊';
}

// --- Commands ---

function cmdLoad() {
  const state = loadState();
  console.log(JSON.stringify(state, null, 2));
}

function cmdUpdate(keyPath, value) {
  const state = loadState();
  setNestedValue(state, keyPath, value);

  // Auto-derive related fields
  if (keyPath === 'stats.intimacy') {
    const i = Number(value);
    state.flags.relationshipStage = getRelationshipStage(i);
    // Clamp
    state.stats.intimacy = Math.max(0, Math.min(100, i));
  }
  if (keyPath === 'stats.mood') {
    state.stats.moodEmoji = getMoodEmoji(value);
  }
  if (keyPath === 'world.time') {
    state.world.dayPeriod = getDayPeriod(value);
  }

  saveState(state);
  console.log(JSON.stringify(state, null, 2));
}

function cmdReset() {
  saveState(DEFAULT_STATE);
  console.log(JSON.stringify(DEFAULT_STATE, null, 2));
}

function cmdScene(sceneId) {
  // Find scene file by id
  const files = fs.readdirSync(SCENES_DIR).filter(f => f.endsWith('.json'));
  let sceneFile = null;
  for (const f of files) {
    const scene = JSON.parse(fs.readFileSync(path.join(SCENES_DIR, f), 'utf8'));
    if (scene.id === sceneId) {
      sceneFile = scene;
      break;
    }
  }
  if (!sceneFile) {
    console.error(`Scene not found: ${sceneId}`);
    process.exit(1);
  }

  const state = loadState();

  // Merge scene into state
  state.scene.id = sceneFile.id;
  state.scene.chapter = sceneFile.chapter;
  state.scene.title = sceneFile.title;
  state.scene.narrative = sceneFile.narrative;
  state.world.location = sceneFile.location;
  state.world.dayPeriod = sceneFile.timePeriod || state.world.dayPeriod;

  // Time advance
  if (sceneFile.timeAdvance) {
    const current = new Date(state.world.time);
    const match = sceneFile.timeAdvance.match(/^(\d+)h$/);
    if (match) {
      current.setHours(current.getHours() + parseInt(match[1]));
    }
    state.world.time = current.toISOString().replace(/\.\d{3}Z$/, '+09:00');
    state.world.dayPeriod = getDayPeriod(state.world.time);
  }

  // Energy cost
  if (sceneFile.energyCost) {
    state.stats.energy = Math.max(0, state.stats.energy - sceneFile.energyCost);
  }

  // Track completion
  if (!state.flags.scenesCompleted.includes(sceneFile.id)) {
    state.flags.scenesCompleted.push(sceneFile.id);
  }

  // Check relationship stage
  state.flags.relationshipStage = getRelationshipStage(state.stats.intimacy);
  state.stats.moodEmoji = getMoodEmoji(state.stats.mood);

  saveState(state);

  // Output merged scene info for the agent
  console.log(JSON.stringify({ state, scene: sceneFile }, null, 2));
}

function cmdHistory(entry) {
  const state = loadState();
  state.history.push({
    entry,
    time: new Date().toISOString().replace(/\.\d{3}Z$/, '+09:00'),
  });
  // Keep last 100 entries
  if (state.history.length > 100) {
    state.history = state.history.slice(-100);
  }
  saveState(state);
  console.log(JSON.stringify(state, null, 2));
}

// --- Main ---

const [,, command, ...args] = process.argv;

switch (command) {
  case 'load':
    cmdLoad();
    break;
  case 'update':
    if (args.length < 2) {
      console.error('Usage: engine.js update <key.path> <value>');
      process.exit(1);
    }
    cmdUpdate(args[0], args.slice(1).join(' '));
    break;
  case 'reset':
    cmdReset();
    break;
  case 'scene':
    if (!args[0]) {
      console.error('Usage: engine.js scene <sceneId>');
      process.exit(1);
    }
    cmdScene(args[0]);
    break;
  case 'history':
    if (!args[0]) {
      console.error('Usage: engine.js history <entry>');
      process.exit(1);
    }
    cmdHistory(args.join(' '));
    break;
  default:
    console.error(`Unknown command: ${command}`);
    console.error('Usage: engine.js <load|update|reset|scene|history> [args...]');
    process.exit(1);
}
