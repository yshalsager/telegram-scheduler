<script>
import {page} from '$app/state'

import {addMinutes, format, isSameDay, isValid} from 'date-fns'
import ArrowLeft from 'phosphor-svelte/lib/ArrowLeft'
import CaretDown from 'phosphor-svelte/lib/CaretDown'
import Check from 'phosphor-svelte/lib/Check'
import CheckCircle from 'phosphor-svelte/lib/CheckCircle'
import FileText from 'phosphor-svelte/lib/FileText'
import Plus from 'phosphor-svelte/lib/Plus'
import UploadSimple from 'phosphor-svelte/lib/UploadSimple'
import WarningCircle from 'phosphor-svelte/lib/WarningCircle'
import X from 'phosphor-svelte/lib/X'

import {format_message_count} from '../lib/arabic.js'
import {getScheduleTimeStamps} from '../lib/datetime.js'
import {splitTextContent} from '../lib/files.js'
import {telegram} from '../lib/telegram.js'
import {isAuthenticated, isLoggedOut, isLoggedOutCompletely, is_scheduling} from '../store.js'
import Expandable from './Expandable.svelte'
import Message from './Message.svelte'
import Redirect from './Redirect.svelte'

const number_formatter = new Intl.NumberFormat('ar-EG')
const date_formatter = new Intl.DateTimeFormat('ar-EG-u-hc-h23', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
})

function make_default_start() {
    const date = addMinutes(new Date(), 15)
    const minutes = date.getHours() * 60 + date.getMinutes()
    if (minutes > 22 * 60) {
        date.setDate(date.getDate() + 1)
        date.setHours(9, 0, 0, 0)
    } else if (minutes < 9 * 60) {
        date.setHours(9, 0, 0, 0)
    }
    return date
}

const default_start = make_default_start()

const preview_state =
    import.meta.env.DEV && page.url.searchParams.get('preview') === '1'
        ? page.url.searchParams.get('state') || 'ideal'
        : ''
let load_chats = () => ($isAuthenticated ? telegram.getAllChats() : Promise.resolve([]))
let selected_file = $state()
let selected_chat = $state('')
let files = $state()
let raw_text = $state('')
let line_separators = $state([{value: '- '}])
let message_prefix = $state('')
let message_suffix = $state('')
let schedule_start_date = $state(format(default_start, 'yyyy-MM-dd'))
let schedule_start_time = $state(format(default_start, 'HH:mm'))
let schedule_interval = $state(60)
let schedule_stop_time = $state('22:00')
let schedule_new_day_start_time = $state('09:00')
let active_stage = $state(1)
let furthest_stage = $state(1)
let file_error = $state('')
let form_notice = $state('')
let sending_error = $state('')
let is_parsing = $state(false)
let sent_count = $state(0)
let is_done = $state(false)
let show_all_messages = $state(false)
let animate_schedule = $state(false)
let timing_checked_at = $state(new Date())

if (import.meta.env.DEV && preview_state) {
    const preview_has_messages = ['ideal', 'loading', 'error', 'partial'].includes(preview_state)
    const preview_ready = ['ideal', 'partial'].includes(preview_state)

    if (preview_has_messages) {
        selected_file = 'رسائل-الأسبوع.txt'
        raw_text = '- الرسالة الأولى\n- الرسالة الثانية\n- الرسالة الثالثة'
        active_stage = preview_ready ? 4 : 2
        furthest_stage = preview_ready ? 4 : 2
    }
    if (preview_ready) selected_chat = '-1001|قناة تجريبية'
    if (preview_state === 'partial') {
        sending_error =
            'توقفت الجدولة بعد رسالتين. راجع المحادثة في تيليجرام قبل أي محاولة جديدة لتجنب التكرار.'
        sent_count = 2
    }
    load_chats = () => {
        if (preview_state === 'loading') return new Promise(() => {})
        if (preview_state === 'error')
            return Promise.reject(new Error('تعذّر الاتصال التجريبي بتيليجرام.'))
        return Promise.resolve([{id: '-1001', title: 'قناة تجريبية'}])
    }
}

const chats_promise = $derived.by(load_chats)
const [selected_chat_id, selected_chat_title] = $derived(selected_chat?.split('|') || ['', ''])

const raw_text_messages = $derived.by(() => {
    if (!raw_text) return []
    let messages = [{text: raw_text}]
    line_separators.forEach(separator => {
        if (separator.value) {
            messages = messages.flatMap(message => splitTextContent(message.text, separator.value))
        }
    })
    return messages.filter(message => message.text.trim())
})

const timing_error = $derived.by(() => get_timing_error(timing_checked_at))

function get_timing_error(now = new Date()) {
    if (!schedule_start_date || !schedule_start_time) return 'أدخل تاريخ ووقت بداية النشر.'
    if (!/^\d{2}:\d{2}$/.test(schedule_stop_time)) return 'تحقق من وقت توقف النشر.'
    if (!/^\d{2}:\d{2}$/.test(schedule_new_day_start_time)) return 'تحقق من وقت استئناف النشر.'
    if (!Number.isFinite(Number(schedule_interval)) || Number(schedule_interval) < 1)
        return 'يجب أن يكون الفاصل دقيقة واحدة على الأقل.'

    const start_date = new Date(`${schedule_start_date}T${schedule_start_time}`)
    if (!isValid(start_date)) return 'تاريخ أو وقت البداية غير صالح.'
    if (start_date <= now) return 'اختر وقت بداية لاحقاً للوقت الحالي.'

    const start_minutes = time_to_minutes(schedule_start_time)
    const stop_minutes = time_to_minutes(schedule_stop_time)
    const resume_minutes = time_to_minutes(schedule_new_day_start_time)
    if (stop_minutes <= resume_minutes) return 'يجب أن يسبق وقت الاستئناف وقت التوقف في اليوم نفسه.'
    if (start_minutes < resume_minutes || start_minutes > stop_minutes)
        return 'وقت البداية يقع داخل فترة الهدوء.'
    return ''
}

const schedule_timestamps = $derived.by(() => {
    if (!raw_text_messages.length || timing_error) return []
    return getScheduleTimeStamps(
        raw_text_messages.length,
        schedule_start_date,
        schedule_start_time,
        Number(schedule_interval),
        schedule_stop_time,
        schedule_new_day_start_time,
    )
})

const text_messages = $derived(
    raw_text_messages.map((message, index) => ({
        ...message,
        prefix: message_prefix,
        suffix: message_suffix,
        ...schedule_timestamps[index],
    })),
)
const visible_messages = $derived(show_all_messages ? text_messages : text_messages.slice(0, 100))
const schedule_signature = $derived(
    schedule_timestamps.map(timestamp => timestamp.unixTimestamp).join('|'),
)
const first_publication = $derived(schedule_timestamps.at(0)?.date)
const last_publication = $derived(schedule_timestamps.at(-1)?.date)
const batch_ready = $derived(
    raw_text_messages.length > 0 && selected_chat_id && !timing_error && schedule_timestamps.length,
)
const action_disabled = $derived(
    $is_scheduling ||
        is_done ||
        (sending_error && sent_count > 0) ||
        (active_stage === 1 && !raw_text_messages.length) ||
        (active_stage === 2 && !selected_chat_id) ||
        (active_stage >= 3 && !batch_ready),
)
const action_label = $derived.by(() => {
    if (is_done) return 'اكتملت الجدولة'
    if ($is_scheduling)
        return `جاري جدولة ${number_formatter.format(sent_count)} من ${number_formatter.format(raw_text_messages.length)}`
    if (sending_error && sent_count > 0) return 'راجع تيليجرام قبل أي محاولة جديدة'
    if (active_stage < 3) return 'التالي'
    if (active_stage === 3) return 'مراجعة الدفعة'
    return `جدولة ${format_message_count(raw_text_messages.length, true)} في «${selected_chat_title}»`
})

function time_to_minutes(time) {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
}

function format_publication_date(date) {
    return date ? date_formatter.format(date) : '—'
}

async function read_text() {
    const file = files?.item(0)
    if (!file) return
    file_error = ''
    form_notice = ''
    selected_file = undefined
    raw_text = ''
    show_all_messages = false
    if (!file.name.toLowerCase().endsWith('.txt') && file.type !== 'text/plain') {
        file_error = 'اختر ملفاً نصياً بصيغة TXT.'
        return
    }
    is_parsing = true
    try {
        raw_text = await file.text()
        selected_file = file.name
        if (!raw_text.trim()) file_error = 'الملف فارغ. أضف رسالة واحدة على الأقل ثم أعد اختياره.'
    } catch (error) {
        console.error(error)
        file_error = 'تعذّر قراءة الملف. جرّب حفظه كملف TXT ثم أعد المحاولة.'
    } finally {
        is_parsing = false
    }
}

function reset_app() {
    if ($is_scheduling) return
    const start = make_default_start()
    selected_file = undefined
    selected_chat = ''
    files = undefined
    raw_text = ''
    line_separators = [{value: '- '}]
    message_prefix = ''
    message_suffix = ''
    schedule_start_date = format(start, 'yyyy-MM-dd')
    schedule_start_time = format(start, 'HH:mm')
    active_stage = 1
    furthest_stage = 1
    file_error = ''
    form_notice = ''
    sending_error = ''
    is_done = false
    sent_count = 0
}

function add_separator() {
    line_separators = [...line_separators, {value: ''}]
}

function update_separator(index, value) {
    line_separators = line_separators.map((separator, separator_index) =>
        separator_index === index ? {value} : separator,
    )
}

function remove_separator(index) {
    line_separators = line_separators.filter((_, separator_index) => separator_index !== index)
}

function open_stage(stage) {
    if (!$is_scheduling && stage <= furthest_stage) {
        active_stage = stage
        if (stage === 3) timing_checked_at = new Date()
        form_notice = ''
    }
}

function advance_stage() {
    form_notice = ''
    if (active_stage === 1 && !raw_text_messages.length) {
        form_notice = 'اختر ملفاً يحتوي على رسالة واحدة على الأقل.'
        return
    }
    if (active_stage === 2 && !selected_chat_id) {
        form_notice = 'اختر محادثة تيليجرام التي ستستقبل هذه الدفعة.'
        return
    }
    if (active_stage === 3) {
        const now = new Date()
        const current_timing_error = get_timing_error(now)
        timing_checked_at = now
        if (current_timing_error) {
            form_notice = current_timing_error
            return
        }
    }
    active_stage = Math.min(active_stage + 1, 4)
    furthest_stage = Math.max(furthest_stage, active_stage)
    if (active_stage === 3) timing_checked_at = new Date()
}

async function schedule_batch() {
    if ($is_scheduling) return
    const now = new Date()
    const current_timing_error = get_timing_error(now)
    timing_checked_at = now
    if (current_timing_error) {
        active_stage = 3
        form_notice = current_timing_error
        return
    }
    if (!batch_ready) return
    is_scheduling.set(true)
    sending_error = ''
    sent_count = 0
    try {
        await telegram.batchSendMessage(text_messages, selected_chat_id, count => {
            sent_count = count
        })
        is_done = true
    } catch (error) {
        console.error(error)
        sent_count = error.sent_count ?? sent_count
        sending_error = sent_count
            ? `توقفت الجدولة بعد ${format_message_count(sent_count, true)}. راجع المحادثة في تيليجرام قبل أي محاولة جديدة لتجنب التكرار.`
            : 'تعذّرت الجدولة. تحقق من اتصالك وصلاحيات النشر في الوجهة ثم حاول مجدداً.'
    } finally {
        is_scheduling.set(false)
    }
}

function run_primary_action() {
    if (active_stage < 4) advance_stage()
    else schedule_batch()
}
</script>

{#if !preview_state}
    <Redirect url="/login/" condition={isLoggedOut} />
    <Redirect url="/login/" condition={isLoggedOutCompletely} />
{/if}

{#if $isAuthenticated || preview_state}
    <div class="scheduler-shell">
        <header class="scheduler-heading">
            <div class="workspace-title">
                <div>
                    <h1>جهّز دفعة النشر</h1>
                    <p>من ملف نصي إلى مسار واضح داخل تيليجرام</p>
                </div>
                {#if selected_file}
                    <button
                        class="text-action"
                        type="button"
                        disabled={$is_scheduling}
                        onclick={reset_app}
                    >
                        ابدأ من جديد
                    </button>
                {/if}
            </div>

            <nav class="stage-nav" aria-label="مراحل إعداد الدفعة">
                {#each [[1, 'الملف والرسائل'], [2, 'وجهة النشر'], [3, 'المواعيد'], [4, 'المراجعة']] as stage (stage[0])}
                    <button
                        type="button"
                        class:active={active_stage === stage[0]}
                        class:complete={furthest_stage > stage[0]}
                        disabled={$is_scheduling || stage[0] > furthest_stage}
                        onclick={() => open_stage(stage[0])}
                        aria-current={active_stage === stage[0] ? 'step' : undefined}
                    >
                        <span class="stage-number">
                            {#if furthest_stage > stage[0]}
                                <Check size={15} weight="bold" aria-hidden="true" />
                            {:else}
                                {number_formatter.format(stage[0])}
                            {/if}
                        </span>
                        <span>{stage[1]}</span>
                    </button>
                {/each}
            </nav>
        </header>

        <div class="scheduler-workspace">
            <section class="control-pane" class:mobile-hidden={active_stage === 4}>
                {#if active_stage === 1}
                    <div class="stage-copy">
                        <h2>أدخل رسائلك كما أعددتها</h2>
                        <p>نقرأ الملف محلياً في متصفحك، ثم نقسمه إلى رسائل قابلة للمراجعة.</p>
                    </div>

                    <input
                        id="filesInput"
                        dir="auto"
                        bind:files
                        onchange={read_text}
                        type="file"
                        accept=".txt,text/plain"
                        disabled={is_parsing}
                        class="visually-hidden"
                    />
                    <label class="file-picker" class:has-file={selected_file} for="filesInput">
                        {#if is_parsing}
                            <span class="loading-mark" aria-hidden="true"></span>
                            <strong>نقرأ الملف ونفصل الرسائل…</strong>
                        {:else if selected_file}
                            <span class="file-icon">
                                <FileText size={28} weight="duotone" aria-hidden="true" />
                            </span>
                            <span>
                                <strong dir="auto">{selected_file}</strong>
                                <small>
                                    {format_message_count(raw_text_messages.length)}
                                </small>
                            </span>
                            <b>تغيير الملف</b>
                        {:else}
                            <span class="file-icon">
                                <UploadSimple size={28} weight="bold" aria-hidden="true" />
                            </span>
                            <span>
                                <strong>اختر ملف TXT</strong>
                                <small>اختره مباشرةً من جهازك</small>
                            </span>
                        {/if}
                    </label>

                    {#if file_error}
                        <p class="inline-notice error">
                            <WarningCircle size={20} aria-hidden="true" />
                            {file_error}
                        </p>
                    {/if}

                    <div class="field-group">
                        <div class="field-heading">
                            <label for="separator-0">ابدأ رسالة جديدة عند</label>
                            <span>يمكنك إضافة أكثر من علامة</span>
                        </div>
                        <div class="separator-list">
                            {#each line_separators as separator, index}
                                <div class="separator-row">
                                    <input
                                        id={`separator-${index}`}
                                        dir="auto"
                                        class="editorial-field"
                                        type="text"
                                        value={separator.value}
                                        placeholder="مثال: - "
                                        oninput={event =>
                                            update_separator(index, event.currentTarget.value)}
                                    />
                                    {#if index > 0}
                                        <button
                                            class="remove-control"
                                            type="button"
                                            onclick={() => remove_separator(index)}
                                            aria-label="حذف علامة التقسيم"
                                        >
                                            <X size={18} weight="bold" aria-hidden="true" />
                                        </button>
                                    {/if}
                                </div>
                            {/each}
                        </div>
                        <button
                            class="text-action add-separator"
                            type="button"
                            onclick={add_separator}
                        >
                            <Plus size={16} weight="bold" aria-hidden="true" />
                            إضافة علامة أخرى
                        </button>
                    </div>

                    <Expandable label="نص موحّد قبل كل رسالة أو بعدها">
                        <div class="field-grid">
                            <label>
                                <span>قبل كل رسالة</span>
                                <textarea
                                    dir="auto"
                                    class="editorial-field"
                                    rows="3"
                                    placeholder="اختياري"
                                    bind:value={message_prefix}></textarea>
                            </label>
                            <label>
                                <span>بعد كل رسالة</span>
                                <textarea
                                    dir="auto"
                                    class="editorial-field"
                                    rows="3"
                                    placeholder="اختياري"
                                    bind:value={message_suffix}></textarea>
                            </label>
                        </div>
                    </Expandable>
                {:else if active_stage === 2}
                    <div class="stage-copy">
                        <h2>أين ستصل هذه الدفعة؟</h2>
                        <p>اختر محادثة تيليجرام واحدة. سنذكرها بوضوح مرة أخرى قبل الجدولة.</p>
                    </div>

                    <div class="field-group">
                        <label for="chat-select">محادثة تيليجرام</label>
                        {#await chats_promise}
                            <div class="loading-field">
                                <span class="loading-mark" aria-hidden="true"></span>
                                جارٍ تحميل محادثات تيليجرام…
                            </div>
                        {:then chats}
                            {#if chats.length}
                                <div class="select-field">
                                    <select
                                        id="chat-select"
                                        dir="auto"
                                        class="editorial-field"
                                        bind:value={selected_chat}
                                    >
                                        <option value="" disabled>اختر وجهة النشر</option>
                                        {#each chats as chat (chat.id)}
                                            <option value={`${chat.id}|${chat.title}`}>
                                                {chat.title}
                                            </option>
                                        {/each}
                                    </select>
                                    <CaretDown size={17} weight="bold" aria-hidden="true" />
                                </div>
                            {:else}
                                <p class="inline-notice error">
                                    <WarningCircle size={20} aria-hidden="true" /> لم نجد أي محادثة متاحة
                                    لهذا الحساب.
                                </p>
                            {/if}
                        {:catch error}
                            <p class="inline-notice error">
                                <WarningCircle size={20} aria-hidden="true" /> تعذّر تحميل المحادثات: {error.message}
                            </p>
                        {/await}
                    </div>

                    {#if selected_chat_title}
                        <div class="destination-ticket">
                            <span class="telegram-dot" aria-hidden="true"></span>
                            <div>
                                <small>وجهة النشر المختارة</small>
                                <strong>{selected_chat_title}</strong>
                            </div>
                            <CheckCircle size={26} weight="fill" aria-hidden="true" />
                        </div>
                    {:else}
                        <div class="empty-instruction">
                            <span class="empty-number">٢</span>
                            <p>
                                لن نرسل أي شيء الآن. تختار الوجهة أولاً، وتراجع الدفعة كاملة لاحقاً.
                            </p>
                        </div>
                    {/if}
                {:else if active_stage === 3}
                    <div class="stage-copy">
                        <h2>اضبط مواعيد النشر</h2>
                        <p>ابدأ في الوقت الذي تختاره، واترك للمجدول عبور الليل تلقائياً.</p>
                    </div>

                    <div class="field-grid schedule-fields">
                        <label>
                            <span>تاريخ البداية</span>
                            <input
                                dir="auto"
                                class="editorial-field"
                                type="date"
                                bind:value={schedule_start_date}
                                onchange={() => (animate_schedule = true)}
                            />
                        </label>
                        <label>
                            <span>وقت البداية</span>
                            <input
                                dir="ltr"
                                lang="ar-EG-u-hc-h23"
                                class="editorial-field"
                                type="time"
                                bind:value={schedule_start_time}
                                onchange={() => (animate_schedule = true)}
                            />
                        </label>
                    </div>

                    <label class="field-group">
                        <span>الفاصل بين الرسائل بالدقائق</span>
                        <input
                            dir="auto"
                            class="editorial-field"
                            type="number"
                            min="1"
                            step="1"
                            inputmode="numeric"
                            bind:value={schedule_interval}
                            onchange={() => (animate_schedule = true)}
                        />
                    </label>

                    <Expandable label="فترة الهدوء اليومية" open>
                        <div class="field-grid">
                            <label>
                                <span>إيقاف النشر بعد الساعة</span>
                                <input
                                    dir="ltr"
                                    lang="ar-EG-u-hc-h23"
                                    class="editorial-field"
                                    type="time"
                                    bind:value={schedule_stop_time}
                                    onchange={() => (animate_schedule = true)}
                                />
                            </label>
                            <label>
                                <span>استئناف النشر في اليوم التالي</span>
                                <input
                                    dir="ltr"
                                    lang="ar-EG-u-hc-h23"
                                    class="editorial-field"
                                    type="time"
                                    bind:value={schedule_new_day_start_time}
                                    onchange={() => (animate_schedule = true)}
                                />
                            </label>
                        </div>
                    </Expandable>

                    {#if timing_error}
                        <p class="inline-notice error">
                            <WarningCircle size={20} aria-hidden="true" />
                            {timing_error}
                        </p>
                    {:else if first_publication && last_publication}
                        <p class="inline-notice success">
                            <CheckCircle size={20} weight="fill" aria-hidden="true" /> يبدأ النشر {format_publication_date(
                                first_publication,
                            )} وينتهي {format_publication_date(last_publication)}.
                        </p>
                    {/if}
                {:else}
                    <div class="stage-copy review-copy">
                        <h2>راجع الرسائل قبل الجدولة</h2>
                        <p>مرّر على مسار النشر، ثم نفّذ الجدولة عندما تتأكد من الوجهة والمواعيد.</p>
                    </div>

                    <dl class="review-ledger">
                        <div>
                            <dt>الملف</dt>
                            <dd dir="auto">{selected_file}</dd>
                        </div>
                        <div>
                            <dt>الوجهة</dt>
                            <dd>{selected_chat_title}</dd>
                        </div>
                        <div>
                            <dt>حجم الدفعة</dt>
                            <dd>{format_message_count(raw_text_messages.length)}</dd>
                        </div>
                        <div>
                            <dt>نطاق النشر</dt>
                            <dd>
                                {format_publication_date(first_publication)} — {format_publication_date(
                                    last_publication,
                                )}
                            </dd>
                        </div>
                    </dl>

                    {#if $is_scheduling}
                        <div class="sending-state" aria-live="polite">
                            <span class="loading-mark" aria-hidden="true"></span>
                            <div>
                                <strong>نجدول الرسائل الآن…</strong>
                                <span>
                                    {number_formatter.format(sent_count)} من {number_formatter.format(
                                        raw_text_messages.length,
                                    )}
                                </span>
                            </div>
                        </div>
                    {:else if sending_error}
                        <p class="inline-notice error">
                            <WarningCircle size={20} aria-hidden="true" />
                            {sending_error}
                        </p>
                    {:else if is_done}
                        <div class="success-state" aria-live="polite">
                            <CheckCircle size={38} weight="fill" aria-hidden="true" />
                            <div>
                                <strong>تمت جدولة الدفعة</strong>
                                <p>ستظهر الرسائل في تيليجرام ضمن الرسائل المجدولة للوجهة.</p>
                            </div>
                            <button class="text-action" type="button" onclick={reset_app}>
                                إعداد دفعة جديدة
                            </button>
                        </div>
                    {:else}
                        <p class="inline-notice neutral">
                            <CheckCircle size={20} aria-hidden="true" /> لن تُرسل الرسائل فوراً؛ ستُضاف إلى
                            قائمة الرسائل المجدولة في تيليجرام.
                        </p>
                    {/if}
                {/if}

                {#if form_notice}
                    <p class="inline-notice error stage-notice">
                        <WarningCircle size={20} aria-hidden="true" />
                        {form_notice}
                    </p>
                {/if}
            </section>

            <section class="publication-pane" class:mobile-hidden={active_stage !== 4}>
                <div class="publication-heading">
                    <div>
                        <h2>مسار النشر</h2>
                        <p>كل رسالة وموعدها كما سيظهران في الدفعة</p>
                    </div>
                    <span class="message-count">
                        {format_message_count(raw_text_messages.length)}
                    </span>
                </div>

                {#if !selected_file}
                    <div class="publication-empty">
                        <span class="empty-sheet">
                            <FileText size={32} weight="duotone" aria-hidden="true" />
                        </span>
                        <h3>سيظهر مسار رسائلك هنا</h3>
                        <p>اختر ملفاً نصياً، وسنحوّل محتواه إلى رسائل مرقمة جاهزة للمراجعة.</p>
                    </div>
                {:else if is_parsing}
                    <div class="publication-empty">
                        <span class="loading-mark" aria-hidden="true"></span>
                        <h3>نرتّب الرسائل…</h3>
                    </div>
                {:else if !raw_text_messages.length}
                    <div class="publication-empty error-empty">
                        <WarningCircle size={34} aria-hidden="true" />
                        <h3>لم نجد رسائل في الملف</h3>
                        <p>تحقق من المحتوى أو غيّر علامة التقسيم.</p>
                    </div>
                {:else}
                    {#key schedule_signature}
                        <div class="publication-timeline" class:animate={animate_schedule}>
                            {#each visible_messages as message, index (index)}
                                {#if index > 0 && message.date && !isSameDay(message.date, visible_messages[index - 1].date)}
                                    <div class="day-break">
                                        <span>فترة هدوء</span>
                                        <b>يُستأنف {format_publication_date(message.date)}</b>
                                    </div>
                                {/if}
                                <div
                                    class="message-motion"
                                    style={`--message-order: ${Math.min(index, 8)}`}
                                >
                                    <Message
                                        number={index + 1}
                                        text={`${message_prefix}${message.text}${message_suffix}`}
                                        messageDateTime={message.date}
                                    />
                                </div>
                            {/each}
                        </div>
                    {/key}
                    {#if text_messages.length > 100}
                        <button
                            class="show-all-button"
                            type="button"
                            onclick={() => (show_all_messages = !show_all_messages)}
                        >
                            {show_all_messages
                                ? 'عرض أول ١٠٠ رسالة فقط'
                                : `عرض كل الرسائل (${format_message_count(text_messages.length)})`}
                        </button>
                    {/if}
                {/if}
            </section>
        </div>

        <footer class="batch-bar">
            <dl class="batch-facts">
                <div>
                    <dt>الوجهة</dt>
                    <dd>{selected_chat_title || 'لم تُحدد بعد'}</dd>
                </div>
                <div>
                    <dt>حجم الدفعة</dt>
                    <dd>{format_message_count(raw_text_messages.length)}</dd>
                </div>
                <div class="range-fact">
                    <dt>نطاق النشر</dt>
                    <dd>
                        {first_publication
                            ? `${format_publication_date(first_publication)} — ${format_publication_date(last_publication)}`
                            : 'اضبط المواعيد لعرض النطاق'}
                    </dd>
                </div>
            </dl>
            <button
                class="primary-button desktop-primary"
                type="button"
                disabled={action_disabled}
                onclick={run_primary_action}
            >
                <span>{action_label}</span>
                {#if active_stage < 4}<ArrowLeft size={20} aria-hidden="true" />{/if}
            </button>
        </footer>
    </div>
{/if}
