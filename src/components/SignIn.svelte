<script>
import {resolve} from '$app/paths'

import ArrowLeft from 'phosphor-svelte/lib/ArrowLeft'
import LockKey from 'phosphor-svelte/lib/LockKey'
import PaperPlaneTilt from 'phosphor-svelte/lib/PaperPlaneTilt'

import {logOutCompletely} from '../lib/logout.js'
import {showToast} from '../lib/toast.js'
import {telegram} from '../lib/telegram.js'
import {isEmpty} from '../lib/utils.js'
import {
    isAuthenticated,
    isLoggedIn,
    isLoggedOut,
    telegramApiHash,
    telegramApiID,
    telegramStringSession,
    telegramUser,
} from '../store.js'
import Redirect from './Redirect.svelte'

let api_id = $state('')
let api_hash = $state('')
let phone_number = $state('')
let is_connecting = $state(false)
let login_error = $state('')

async function log_in() {
    is_connecting = true
    login_error = ''
    try {
        let signed_in
        if ($isLoggedOut) {
            telegram.setupAuth($telegramApiID, $telegramApiHash, $telegramStringSession)
            await telegram.setupClient()
            signed_in = await telegram.signIn()
        } else {
            telegram.setupAuth(api_id, api_hash, '')
            await telegram.setupClient()
            signed_in = await telegram.newSignIn(phone_number)
        }
        if (signed_in) {
            showToast('سجل الدخول بنجاح!')
            if (isEmpty($telegramStringSession)) {
                telegramApiID.set(api_id)
                telegramApiHash.set(api_hash)
                telegramStringSession.set(await telegram.getStringSession())
            }
            telegramUser.set(await telegram.getMe())
            isAuthenticated.set(true)
        } else {
            login_error = 'لم يكتمل تسجيل الدخول. تحقق من البيانات وحاول مرة أخرى.'
        }
    } catch (error) {
        console.error(error)
        login_error = 'تعذّر الاتصال بتيليجرام. تحقق من البيانات والاتصال ثم حاول مجدداً.'
    } finally {
        is_connecting = false
    }
}

function log_out_and_notify() {
    showToast('حُذفت بيانات تسجيل الدخول المحفوظة.', logOutCompletely)
}
</script>

{#if !$isLoggedIn}
    <section class="login-page">
        <div class="login-intro">
            <span class="login-mark">
                <PaperPlaneTilt size={31} weight="fill" aria-hidden="true" />
            </span>
            <h1>صِل المجدول بحساب تيليجرام</h1>
            <p>
                يتصل المتصفح بتيليجرام مباشرةً لعرض محادثاتك وجدولة الرسائل. لا تمر بيانات الدخول أو
                ملفاتك عبر خادم تابع للمجدول.
            </p>
            <div class="privacy-note">
                <LockKey size={25} weight="duotone" aria-hidden="true" />
                <span>
                    <strong>بياناتك تبقى على هذا الجهاز</strong><small>
                        يُحفظ API ID وAPI Hash وجلسة تسجيل الدخول وبيانات الحساب الأساسية في هذا
                        المتصفح لتسجيل الدخول لاحقاً. استخدم جهازاً تثق به، وللحذف النهائي اختر «حذف
                        الجلسة المحفوظة».
                    </small>
                </span>
            </div>
        </div>

        <div class="login-panel">
            {#if isEmpty($telegramStringSession)}
                <div class="login-heading">
                    <h2>بيانات الاتصال</h2>
                    <p>
                        أنشئ تطبيقاً من <a
                            href="https://my.telegram.org"
                            target="_blank"
                            rel="noreferrer"
                        >
                            my.telegram.org
                        </a>، ثم أدخل بياناته هنا.
                    </p>
                </div>
                <label class="field-group">
                    <span dir="ltr">API ID</span>
                    <input
                        class="editorial-field"
                        name="apiID"
                        dir="auto"
                        inputmode="numeric"
                        autocomplete="off"
                        placeholder="000000"
                        bind:value={api_id}
                    />
                    <small class="field-help">
                        معرّف تطبيق تيليجرام الذي أنشأته على my.telegram.org.
                    </small>
                </label>
                <label class="field-group">
                    <span dir="ltr">API Hash</span>
                    <input
                        class="editorial-field"
                        name="apiHash"
                        dir="auto"
                        type="password"
                        autocomplete="off"
                        placeholder="xxxxxxxxxxxxxxxxx"
                        bind:value={api_hash}
                    />
                    <small class="field-help">الرمز السري لتطبيق تيليجرام نفسه.</small>
                </label>
                <label class="field-group">
                    <span>رقم الهاتف بالتنسيق الدولي</span>
                    <input
                        class="editorial-field"
                        name="phone"
                        dir="auto"
                        type="tel"
                        autocomplete="tel"
                        placeholder="+20…"
                        bind:value={phone_number}
                    />
                </label>
                <p class="login-help">
                    سيطلب تيليجرام رمز التحقق، وكلمة مرور التحقق بخطوتين إن كانت مفعّلة.
                </p>
            {:else}
                <div class="saved-session">
                    <span class="session-number">✓</span>
                    <div>
                        <h2>وجدنا جلسة محفوظة</h2>
                        <p>يمكنك الاتصال مباشرةً، أو حذف الجلسة لاستخدام حساب مختلف.</p>
                    </div>
                </div>
            {/if}

            {#if login_error}
                <p class="inline-notice error" aria-live="polite">{login_error}</p>
            {/if}

            <div class="login-actions">
                <button
                    class="primary-button"
                    type="button"
                    disabled={is_connecting ||
                        (!$isLoggedOut && (!api_id || !api_hash || !phone_number))}
                    onclick={log_in}
                >
                    {is_connecting ? 'جارٍ الاتصال…' : 'الاتصال بتيليجرام'}
                    <ArrowLeft size={20} aria-hidden="true" />
                </button>
                {#if $isLoggedOut}
                    <button class="text-action danger" type="button" onclick={log_out_and_notify}>
                        حذف الجلسة المحفوظة
                    </button>
                {/if}
            </div>
        </div>
    </section>
{:else}
    <aside class="redirect-note">
        نجهّز مساحة العمل… <a href={resolve('/app/')}>افتحها الآن إذا لم تنتقل تلقائياً.</a>
    </aside>
{/if}

<Redirect url="/app/" condition={isLoggedIn} timeout="1200" />
