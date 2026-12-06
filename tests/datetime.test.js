import assert from 'node:assert/strict'
import {test} from 'node:test'

import {getScheduleTimeStamps} from '../src/lib/datetime.js'

test('schedule starts at the selected time and resumes after the quiet period', () => {
    const timestamps = getScheduleTimeStamps(3, '2026-12-06', '20:30', 90, '22:00', '09:00')

    assert.deepEqual(
        timestamps.map(timestamp => timestamp.formattedDate),
        ['2026-12-06 20:30', '2026-12-06 22:00', '2026-12-07 09:00'],
    )
})
