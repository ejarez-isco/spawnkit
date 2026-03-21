'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');

// Test the theme discovery module directly
const { discoverThemes } = require('../../server/routes/themes');

describe('Theme Discovery Route (T14 continued)', () => {
    test('discoverThemes() returns array', () => {
        const themes = discoverThemes();
        assert.ok(Array.isArray(themes), 'discoverThemes should return an array');
    });

    test('discovers at least 2 themes', () => {
        const themes = discoverThemes();
        assert.ok(themes.length >= 2, `Expected at least 2 themes, got ${themes.length}`);
    });

    test('each theme has required fields', () => {
        const themes = discoverThemes();
        for (const theme of themes) {
            assert.ok(theme.id, `Theme missing id: ${JSON.stringify(theme)}`);
            assert.ok(theme.name, `Theme ${theme.id} missing name`);
            assert.ok(theme.version, `Theme ${theme.id} missing version`);
            assert.ok(theme.entryPoint, `Theme ${theme.id} missing entryPoint`);
            assert.ok(theme.path, `Theme ${theme.id} missing path`);
        }
    });

    test('includes Executive theme', () => {
        const themes = discoverThemes();
        const exec = themes.find(t => t.id === 'office-executive');
        assert.ok(exec, 'Executive theme should be discovered');
        assert.strictEqual(exec.engine, 'vanilla-js');
    });

    test('includes Medieval theme', () => {
        const themes = discoverThemes();
        const medieval = themes.find(t => t.id === 'office-medieval');
        assert.ok(medieval, 'Medieval theme should be discovered');
        assert.strictEqual(medieval.engine, 'three-js');
    });

    test('themes are sorted (production first)', () => {
        const themes = discoverThemes();
        const productionThemes = themes.filter(t => t.status === 'production');
        const otherThemes = themes.filter(t => t.status !== 'production');
        // All production themes should come before non-production
        if (productionThemes.length > 0 && otherThemes.length > 0) {
            const lastProdIndex = themes.lastIndexOf(productionThemes[productionThemes.length - 1]);
            const firstOtherIndex = themes.indexOf(otherThemes[0]);
            assert.ok(lastProdIndex < firstOtherIndex, 'Production themes should sort before others');
        }
    });

    test('path format is correct', () => {
        const themes = discoverThemes();
        for (const theme of themes) {
            assert.match(theme.path, /^\/office-[a-z0-9-]+\/$/, `Invalid path format: ${theme.path}`);
        }
    });

    test('caching works (second call returns same ref)', () => {
        const t1 = discoverThemes();
        const t2 = discoverThemes();
        assert.strictEqual(t1, t2, 'Cached result should be the same reference');
    });
});
