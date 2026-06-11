'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const HOTBAR_FILE = path.join(__dirname, '../../server/office-medieval/medieval-hotbar.js');

describe('hotbar-integrity', () => {
  let content;

  test('medieval-hotbar.js file exists on disk', () => {
    assert.ok(fs.existsSync(HOTBAR_FILE), 'medieval-hotbar.js must exist');
    content = fs.readFileSync(HOTBAR_FILE, 'utf8');
    assert.ok(content.length > 0, 'file is not empty');
  });

  test('contains _hotbarInited guard', () => {
    if (!content) content = fs.readFileSync(HOTBAR_FILE, 'utf8');
    assert.ok(content.includes('_hotbarInited'), 'has _hotbarInited guard');
  });

  test('sets _hotbarInited to true', () => {
    if (!content) content = fs.readFileSync(HOTBAR_FILE, 'utf8');
    assert.ok(content.includes('_hotbarInited = true'), 'sets guard to true');
  });

  test('file is wrapped in IIFE (self-executing function)', () => {
    if (!content) content = fs.readFileSync(HOTBAR_FILE, 'utf8');
    assert.ok(content.trimStart().startsWith('(function'), 'starts with IIFE');
  });

  test('has 10 hotbar items (primary 1-8 + secondary 9-0)', () => {
    if (!content) content = fs.readFileSync(HOTBAR_FILE, 'utf8');
    const keyMatches = content.match(/\{ key: '[0-9]'/g);
    assert.ok(keyMatches, 'has key entries');
    assert.equal(keyMatches.length, 10, `expected 10 items, got ${keyMatches.length}`);
  });

  test('has keys 1-8 plus 9 and 0', () => {
    if (!content) content = fs.readFileSync(HOTBAR_FILE, 'utf8');
    for (let i = 0; i <= 9; i++) {
      assert.ok(content.includes("key: '" + i + "'"), 'has key ' + i);
    }
  });

  test('no duplicate keys', () => {
    if (!content) content = fs.readFileSync(HOTBAR_FILE, 'utf8');
    const keys = [];
    const pattern = /key: '([0-9])'/g;
    let match;
    while ((match = pattern.exec(content)) !== null) {
      keys.push(match[1]);
    }
    const uniqueKeys = new Set(keys);
    assert.equal(keys.length, uniqueKeys.size, `duplicate keys found: ${keys}`);
  });

  test('each item has icon, label, action properties', () => {
    if (!content) content = fs.readFileSync(HOTBAR_FILE, 'utf8');
    const iconMatches = content.match(/icon: '/g);
    const labelMatches = content.match(/label: '/g);
    const actionMatches = content.match(/action: function/g);
    assert.ok(iconMatches && iconMatches.length >= 10, `expected >=10 icon entries, got ${iconMatches ? iconMatches.length : 0}`);
    assert.ok(labelMatches && labelMatches.length >= 10, `expected >=10 label entries, got ${labelMatches ? labelMatches.length : 0}`);
    assert.ok(actionMatches && actionMatches.length >= 10, `expected >=10 action entries, got ${actionMatches ? actionMatches.length : 0}`);
  });

  test('core items present: Missions, Chat, Summon, Map, Edit, Skills, Arena, Allies', () => {
    if (!content) content = fs.readFileSync(HOTBAR_FILE, 'utf8');
    ['Missions', 'Chat', 'Summon', 'Map', 'Edit', 'Skills', 'Arena', 'Allies'].forEach(function(label) {
      assert.ok(content.includes("label: '" + label + "'"), 'has ' + label);
    });
  });

  test('secondary items present: Sound, Night', () => {
    if (!content) content = fs.readFileSync(HOTBAR_FILE, 'utf8');
    assert.ok(content.includes("label: 'Sound'"), 'has Sound');
    assert.ok(content.includes("label: 'Night'"), 'has Night');
  });

  test('hotbar items array is defined', () => {
    if (!content) content = fs.readFileSync(HOTBAR_FILE, 'utf8');
    assert.ok(content.includes('const items = ['), 'items array is defined');
  });
});
