import assert from 'node:assert/strict'
import {test} from 'node:test'

import {format_message_count} from '../src/lib/arabic.js'

test('message counts follow Arabic plural rules', () => {
    assert.equal(format_message_count(0), '٠ رسائل')
    assert.equal(format_message_count(1), 'رسالة واحدة')
    assert.equal(format_message_count(2), 'رسالتان')
    assert.equal(format_message_count(2, true), 'رسالتين')
    assert.equal(format_message_count(3), '٣ رسائل')
    assert.equal(format_message_count(11), '١١ رسالة')
    assert.equal(format_message_count(100), '١٠٠ رسالة')
})
