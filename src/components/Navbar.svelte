<script>
import {resolve} from '$app/paths'
import {page} from '$app/state'

import Moon from 'phosphor-svelte/lib/Moon'
import PaperPlaneTilt from 'phosphor-svelte/lib/PaperPlaneTilt'
import SignOut from 'phosphor-svelte/lib/SignOut'
import Sun from 'phosphor-svelte/lib/Sun'
import UserCircle from 'phosphor-svelte/lib/UserCircle'

import {logOut} from '../lib/logout.js'
import {showToast} from '../lib/toast.js'
import {toggleTheme} from '../lib/theme.js'
import {isAuthenticated, is_scheduling, telegramUser, theme} from '../store.js'

function log_out_and_notify() {
    showToast('سجل الخروج بنجاح!', logOut)
}
</script>

<header class="site-header">
    <a class="brand-link" href={resolve('/')} aria-disabled={$is_scheduling}>
        <span class="brand-mark">
            <PaperPlaneTilt size={24} weight="fill" aria-hidden="true" />
        </span>
        <strong>مجدول رسائل تيليجرام</strong>
    </a>

    <div class="header-actions">
        {#if $isAuthenticated}
            <span class="user-greeting">
                {#if $telegramUser.name}
                    مرحبًا، <strong>{$telegramUser.name}</strong>
                {:else}
                    مرحبًا
                {/if}
            </span>
            <button
                class="icon-button"
                type="button"
                title="تسجيل الخروج"
                aria-label="تسجيل الخروج"
                disabled={$is_scheduling}
                onclick={log_out_and_notify}
            >
                <SignOut size={21} weight="bold" aria-hidden="true" />
            </button>
        {:else if page.url.pathname !== '/login'}
            <a class="header-login" href={resolve('/login')} aria-label="تسجيل الدخول">
                <UserCircle size={21} weight="bold" aria-hidden="true" />
                <span>تسجيل الدخول</span>
            </a>
        {/if}

        <label class="theme-switch" title="تبديل المظهر">
            <input
                dir="auto"
                type="checkbox"
                aria-label="تبديل المظهر"
                checked={$theme === 'telegramDark'}
                onchange={event => toggleTheme(event.currentTarget.value)}
                value={$theme}
            />
            <span class="theme-icon light">
                <Moon size={18} weight="bold" aria-hidden="true" />
            </span>
            <span class="theme-icon dark"><Sun size={19} weight="bold" aria-hidden="true" /></span>
        </label>
    </div>
</header>
