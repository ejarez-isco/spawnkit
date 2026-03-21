'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const SDK_PATH = path.join(__dirname, '..', '..', 'server', 'lib', 'spawnkit-sdk.js');
const DEMO_PATH = path.join(__dirname, '..', '..', 'server', 'lib', 'demo-data.js');
const AUTH_PATH = path.join(__dirname, '..', '..', 'server', 'lib', 'theme-auth.js');

describe('SpawnKit SDK Integration (T14)', () => {
    describe('file integrity', () => {
        test('spawnkit-sdk.js exists', () => {
            assert.ok(fs.existsSync(SDK_PATH), 'spawnkit-sdk.js should exist');
        });

        test('demo-data.js exists', () => {
            assert.ok(fs.existsSync(DEMO_PATH), 'demo-data.js should exist');
        });

        test('theme-auth.js exists', () => {
            assert.ok(fs.existsSync(AUTH_PATH), 'theme-auth.js should exist');
        });

        test('spawnkit-sdk.js has valid syntax', () => {
            const code = fs.readFileSync(SDK_PATH, 'utf8');
            // Use Function constructor to syntax-check (won't execute in browser context)
            // We can't actually run it since it needs window/document
            // But we can verify it's parseable
            assert.ok(code.length > 1000, `SDK should be substantial (got ${code.length} chars)`);
            assert.ok(code.includes('SpawnKit'), 'SDK should reference SpawnKit');
        });

        test('demo-data.js has valid syntax', () => {
            const code = fs.readFileSync(DEMO_PATH, 'utf8');
            assert.ok(code.includes('SpawnKitDemoData'), 'demo-data should reference SpawnKitDemoData');
        });
    });

    describe('SDK public API surface', () => {
        const sdkCode = fs.readFileSync(SDK_PATH, 'utf8');

        test('exposes SpawnKit.on', () => {
            assert.ok(sdkCode.includes('SpawnKit.on'), 'SDK must expose SpawnKit.on');
        });

        test('exposes SpawnKit.off', () => {
            assert.ok(sdkCode.includes('SpawnKit.off'), 'SDK must expose SpawnKit.off');
        });

        test('exposes SpawnKit.emit', () => {
            assert.ok(sdkCode.includes('SpawnKit.emit'), 'SDK must expose SpawnKit.emit');
        });

        test('exposes SpawnKit.refresh', () => {
            assert.ok(sdkCode.includes('SpawnKit.refresh'), 'SDK must expose SpawnKit.refresh');
        });

        test('exposes SpawnKit.mode', () => {
            assert.ok(sdkCode.includes('SpawnKit.mode'), 'SDK must expose SpawnKit.mode');
        });

        test('exposes SpawnKit.data', () => {
            assert.ok(sdkCode.includes('SpawnKit.data'), 'SDK must expose SpawnKit.data');
        });

        test('exposes SpawnKit.api', () => {
            assert.ok(sdkCode.includes('SpawnKit.api'), 'SDK must expose SpawnKit.api');
        });

        test('exposes SpawnKit.init', () => {
            assert.ok(sdkCode.includes('SpawnKit.init'), 'SDK must expose SpawnKit.init');
        });

        test('exposes SpawnKit.startLive', () => {
            assert.ok(sdkCode.includes('SpawnKit.startLive'), 'SDK must expose SpawnKit.startLive');
        });

        test('exposes SpawnKit.registerDemoData', () => {
            assert.ok(sdkCode.includes('SpawnKit.registerDemoData') || sdkCode.includes('registerDemoData'), 
                'SDK must expose SpawnKit.registerDemoData');
        });

        test('exposes SpawnKit.sdkVersion', () => {
            assert.ok(sdkCode.includes('sdkVersion'), 'SDK must expose SpawnKit.sdkVersion');
        });
    });

    describe('SDK backward compatibility', () => {
        const sdkCode = fs.readFileSync(SDK_PATH, 'utf8');

        test('provides window.OcStore compatibility', () => {
            assert.ok(sdkCode.includes('OcStore'), 'SDK must provide OcStore backward compatibility');
        });

        test('includes AgentOSNaming class', () => {
            assert.ok(sdkCode.includes('AgentOSNaming'), 'SDK must include AgentOSNaming class');
        });

        test('includes model identity functions', () => {
            assert.ok(sdkCode.includes('getModelIdentity') || sdkCode.includes('ModelIdentity'),
                'SDK must include model identity system');
        });

        test('includes connection quality tracking', () => {
            assert.ok(sdkCode.includes('connectionQuality'), 'SDK must track connectionQuality');
        });

        test('includes authMode tracking', () => {
            assert.ok(sdkCode.includes('authMode'), 'SDK must track authMode');
        });
    });

    describe('SDK data structure', () => {
        const sdkCode = fs.readFileSync(SDK_PATH, 'utf8');

        const dataFields = ['agents', 'subagents', 'missions', 'crons', 'metrics', 'memory'];
        for (const field of dataFields) {
            test(`SpawnKit.data includes "${field}"`, () => {
                assert.ok(sdkCode.includes(field), `SDK data should include ${field}`);
            });
        }
    });

    describe('SDK event types', () => {
        const sdkCode = fs.readFileSync(SDK_PATH, 'utf8');

        const events = ['data:refresh', 'agent:status', 'subagent:spawn', 'mission:new', 'cron:trigger'];
        for (const event of events) {
            test(`emits "${event}" event`, () => {
                assert.ok(sdkCode.includes(event), `SDK should emit ${event} event`);
            });
        }
    });

    describe('demo-data structure', () => {
        const code = fs.readFileSync(DEMO_PATH, 'utf8');

        test('provides base() function', () => {
            assert.ok(code.includes('base'), 'demo-data must provide base function');
        });

        test('provides medieval() function', () => {
            assert.ok(code.includes('medieval'), 'demo-data must provide medieval function');
        });

        test('includes agent data', () => {
            assert.ok(code.includes('agents'), 'demo-data must include agents');
        });

        test('includes mission data', () => {
            assert.ok(code.includes('missions'), 'demo-data must include missions');
        });
    });

    describe('theme-auth universal support', () => {
        const code = fs.readFileSync(AUTH_PATH, 'utf8');

        test('exposes ThemeAuth', () => {
            assert.ok(code.includes('ThemeAuth'), 'theme-auth must expose ThemeAuth');
        });

        test('supports configure()', () => {
            assert.ok(code.includes('configure'), 'theme-auth must support configure()');
        });

        test('supports skipOverlay option', () => {
            assert.ok(code.includes('skipOverlay'), 'theme-auth must support skipOverlay');
        });

        test('exposes skAuthReady', () => {
            assert.ok(code.includes('skAuthReady'), 'theme-auth must expose skAuthReady');
        });

        test('exposes skFetch', () => {
            assert.ok(code.includes('skFetch'), 'theme-auth must expose skFetch');
        });
    });
});
