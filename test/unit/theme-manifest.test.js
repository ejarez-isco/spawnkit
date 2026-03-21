'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const SERVER_DIR = path.join(__dirname, '..', '..', 'server');

// Required fields in theme.json
const REQUIRED_FIELDS = ['id', 'name', 'version', 'entryPoint', 'engine', 'features', 'sdkVersion'];
const VALID_ENGINES = ['vanilla-js', 'three-js', 'react', 'vue', 'svelte'];
const VALID_FEATURES = ['agents', 'missions', 'chat', 'crons', 'memory', 'fleet', 'brainstorm', 'skills', 'notifications', 'arena', 'village'];

describe('Theme Manifest Validation (T12)', () => {
    // Discover all office-* directories that have a theme.json
    const allThemeDirs = fs.readdirSync(SERVER_DIR, { withFileTypes: true })
        .filter(d => d.isDirectory() && d.name.startsWith('office-'))
        .map(d => d.name);
    const themeDirs = allThemeDirs.filter(d => fs.existsSync(path.join(SERVER_DIR, d, 'theme.json')));
    const missingManifest = allThemeDirs.filter(d => !fs.existsSync(path.join(SERVER_DIR, d, 'theme.json')));

    test('at least 2 themes with manifests exist', () => {
        assert.ok(themeDirs.length >= 2, `Expected at least 2 themes with theme.json, found ${themeDirs.length}`);
    });

    test('warn about themes without manifests', () => {
        if (missingManifest.length > 0) {
            console.log(`[INFO] Themes without theme.json (legacy): ${missingManifest.join(', ')}`);
        }
        // This is informational, not a failure
        assert.ok(true);
    });

    for (const themeDir of themeDirs) {
        describe(`${themeDir}/theme.json`, () => {
            const manifestPath = path.join(SERVER_DIR, themeDir, 'theme.json');

            test('theme.json exists', () => {
                assert.ok(fs.existsSync(manifestPath), `Missing theme.json in ${themeDir}`);
            });

            test('theme.json is valid JSON', () => {
                const raw = fs.readFileSync(manifestPath, 'utf8');
                let manifest;
                try {
                    manifest = JSON.parse(raw);
                } catch (e) {
                    assert.fail(`Invalid JSON in ${themeDir}/theme.json: ${e.message}`);
                }
                assert.ok(typeof manifest === 'object', 'Manifest should be an object');
            });

            test('has all required fields', () => {
                const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
                for (const field of REQUIRED_FIELDS) {
                    assert.ok(manifest[field] !== undefined, `Missing required field: ${field}`);
                }
            });

            test('id matches directory name', () => {
                const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
                assert.strictEqual(manifest.id, themeDir, `id "${manifest.id}" should match directory "${themeDir}"`);
            });

            test('version is valid semver-like', () => {
                const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
                assert.match(manifest.version, /^\d+\.\d+\.\d+/, `Version "${manifest.version}" should be semver-like`);
            });

            test('engine is a known type', () => {
                const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
                assert.ok(VALID_ENGINES.includes(manifest.engine), `Engine "${manifest.engine}" should be one of: ${VALID_ENGINES.join(', ')}`);
            });

            test('features is an array of valid feature names', () => {
                const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
                assert.ok(Array.isArray(manifest.features), 'features should be an array');
                for (const feat of manifest.features) {
                    assert.ok(VALID_FEATURES.includes(feat), `Unknown feature: "${feat}". Valid: ${VALID_FEATURES.join(', ')}`);
                }
            });

            test('entryPoint file exists', () => {
                const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
                const entryPath = path.join(SERVER_DIR, themeDir, manifest.entryPoint);
                assert.ok(fs.existsSync(entryPath), `Entry point "${manifest.entryPoint}" not found at ${entryPath}`);
            });
        });
    }
});

describe('Theme Script Tags Validation (T13)', () => {
    const themeDirs = fs.readdirSync(SERVER_DIR, { withFileTypes: true })
        .filter(d => d.isDirectory() && d.name.startsWith('office-'))
        .filter(d => d.name !== 'theme-template') // Skip template
        .map(d => d.name);

    for (const themeDir of themeDirs) {
        const manifestPath = path.join(SERVER_DIR, themeDir, 'theme.json');
        if (!fs.existsSync(manifestPath)) continue;

        const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        if (manifest.status === 'development') continue; // Skip dev themes

        const indexPath = path.join(SERVER_DIR, themeDir, manifest.entryPoint);
        if (!fs.existsSync(indexPath)) continue;

        describe(`${themeDir}/index.html script tags`, () => {
            const html = fs.readFileSync(indexPath, 'utf8');

            test('loads spawnkit-sdk.js', () => {
                assert.ok(
                    html.includes('spawnkit-sdk.js'),
                    `${themeDir} should load spawnkit-sdk.js`
                );
            });

            test('loads demo-data.js', () => {
                assert.ok(
                    html.includes('demo-data.js'),
                    `${themeDir} should load demo-data.js`
                );
            });

            test('SDK loads after auth', () => {
                const authPos = html.indexOf('theme-auth.js');
                const sdkPos = html.indexOf('spawnkit-sdk.js');
                // If theme uses theme-auth, it must load before SDK
                if (authPos > -1) {
                    assert.ok(authPos < sdkPos, `theme-auth.js must load before spawnkit-sdk.js in ${themeDir}`);
                }
            });

            test('demo-data.js loads before SDK', () => {
                const demoPos = html.indexOf('demo-data.js');
                const sdkPos = html.indexOf('spawnkit-sdk.js');
                assert.ok(demoPos < sdkPos, `demo-data.js must load before spawnkit-sdk.js in ${themeDir}`);
            });
        });
    }
});
