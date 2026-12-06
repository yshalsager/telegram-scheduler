import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {test} from 'node:test'

const messages = [
    {prefix: '', text: 'one', suffix: '', unixTimestamp: 1},
    {prefix: '', text: 'two', suffix: '', unixTimestamp: 2},
]

test('batch scheduling retries flood waits and reports partial failures', async () => {
    const hooks = registerHooks({
        resolve(specifier, context, next_resolve) {
            const source =
                specifier === 'telegram'
                    ? 'export class TelegramClient {}'
                    : specifier === 'telegram/sessions'
                      ? 'export class StringSession { save() { return "" } }'
                      : null
            return source === null
                ? next_resolve(specifier, context)
                : {url: `data:text/javascript,${encodeURIComponent(source)}`, shortCircuit: true}
        },
    })
    const real_set_timeout = globalThis.setTimeout
    const real_console_error = console.error
    const real_console_warn = console.warn
    const delays = []
    globalThis.setTimeout = (callback, delay) => {
        delays.push(delay)
        globalThis.queueMicrotask(callback)
    }
    console.error = () => {}
    console.warn = () => {}

    try {
        const {Telegram} = await import('../src/lib/telegram.js?batch-test')
        const retrying_client = new Telegram('', '', '')
        let attempts = 0
        const progress = []
        retrying_client.sendScheduledMessage = async () => {
            attempts += 1
            if (attempts === 1) {
                throw Object.assign(new Error('flood'), {errorMessage: 'FLOOD', seconds: 0})
            }
        }

        await retrying_client.batchSendMessage(messages.slice(0, 1), 'chat', count =>
            progress.push(count),
        )
        assert.equal(attempts, 2)
        assert.deepEqual(progress, [1])
        assert.deepEqual(delays, [0])

        const failing_client = new Telegram('', '', '')
        let sent = 0
        failing_client.sendScheduledMessage = async () => {
            sent += 1
            if (sent === 2) {
                throw Object.assign(new Error('wait'), {errorMessage: 'FLOOD'})
            }
        }

        let failure
        try {
            await failing_client.batchSendMessage(messages, 'chat')
        } catch (error) {
            failure = error
        }
        assert.equal(failure?.sent_count, 1)
        assert.deepEqual(delays, [0, 1000])
    } finally {
        globalThis.setTimeout = real_set_timeout
        console.error = real_console_error
        console.warn = real_console_warn
        hooks.deregister()
    }
})
