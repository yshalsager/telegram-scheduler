<script>
import CaretDown from 'phosphor-svelte/lib/CaretDown'

import {switchTheme} from '../lib/theme.js'
import {theme} from '../store.js'

const themes = [
    {value: 'telegram', name: `الوضع الفاتح`},
    {value: 'telegramDark', name: `الوضع الداكن`},
]
</script>

<section class="settings-page">
    <header class="settings-heading">
        <h1>الإعدادات</h1>
    </header>

    <div class="settings-form">
        <label class="field-group" for="theme-setting">
            <span>السمة</span>
        </label>
        <div class="select-field">
            <select
                id="theme-setting"
                dir="auto"
                value={$theme}
                onchange={event => switchTheme(event.currentTarget.value)}
                class="editorial-field"
            >
                {#each themes as theme_option (theme_option.value)}
                    <option value={theme_option.value}>
                        {theme_option.name}
                    </option>
                {/each}
            </select>
            <CaretDown size={17} weight="bold" aria-hidden="true" />
        </div>

        <label class="field-group" for="separator-setting">
            <span>تقسيم الملف بالسطر الذي يبدأ بـ</span>
        </label>
        <input
            id="separator-setting"
            dir="auto"
            type="text"
            placeholder="-"
            class="editorial-field"
            value="-"
        />
    </div>
</section>
