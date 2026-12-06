import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {test} from 'node:test'
import {get} from 'svelte/store'

const hooks = registerHooks({
    resolve(specifier, context, next_resolve) {
        if (specifier === '$app/env') {
            return {
                url: `data:text/javascript,${encodeURIComponent('export const browser = true')}`,
                shortCircuit: true,
            }
        }
        return next_resolve(specifier, context)
    },
})

test('a saved Telegram session still requires reconnecting after a page load', async () => {
    const values = new Map([
        ['tai', '123456'],
        ['tah', 'hash'],
        ['tss', 'session'],
        ['tlu', JSON.stringify({name: 'User'})],
    ])
    const storage = {
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, String(value)),
    }
    Object.defineProperty(globalThis, 'localStorage', {value: storage, configurable: true})
    Object.defineProperty(globalThis, 'window', {
        value: {matchMedia: () => ({matches: false})},
        configurable: true,
    })
    Object.defineProperty(globalThis, 'document', {
        value: {documentElement: {dataset: {}}},
        configurable: true,
    })

    try {
        const {isAuthenticated, isLoggedOut} = await import('../src/store.js?auth-state')
        assert.equal(get(isAuthenticated), false)
        assert.equal(get(isLoggedOut), true)
    } finally {
        hooks.deregister()
        delete globalThis.localStorage
        delete globalThis.window
        delete globalThis.document
    }
})
