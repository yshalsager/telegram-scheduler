import assert from 'node:assert/strict'
import {test} from 'node:test'

import {splitTextContent} from '../src/lib/files.js'

test('split messages do not retain their leading delimiter', () => {
    assert.deepEqual(splitTextContent('- الأولى\n- الثانية', '- '), [
        {id: 0, text: 'الأولى', prefix: '', suffix: ''},
        {id: 1, text: 'الثانية', prefix: '', suffix: ''},
    ])
})
