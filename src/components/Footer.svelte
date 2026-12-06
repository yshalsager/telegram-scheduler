<script>
import GithubLogo from 'phosphor-svelte/lib/GithubLogo'
import TelegramLogo from 'phosphor-svelte/lib/TelegramLogo'
</script>

<footer class="site-footer">
    <p>
        <strong>مجدول رسائل تيليجرام</strong> · أداة عربية مفتوحة المصدر · تطوير: يوسف شعبان الصغير
    </p>
    <nav aria-label="روابط المشروع">
        <a href="https://github.com/yshalsager/telegram-scheduler" aria-label="المشروع على GitHub">
            <GithubLogo size={21} weight="bold" aria-hidden="true" />
        </a>
        <a href="https://t.me/yshalsager" aria-label="حساب المطور على تيليجرام">
            <TelegramLogo size={21} weight="bold" aria-hidden="true" />
        </a>
    </nav>
</footer>
