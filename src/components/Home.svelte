<script>
import {resolve} from '$app/paths'

import ArrowLeft from 'phosphor-svelte/lib/ArrowLeft'
import CheckCircle from 'phosphor-svelte/lib/CheckCircle'
import FileText from 'phosphor-svelte/lib/FileText'
import PaperPlaneTilt from 'phosphor-svelte/lib/PaperPlaneTilt'
</script>

<section class="home-hero">
    <div class="home-copy">
        <h1>حوّل ملف رسائلك إلى <em>خطة نشر واضحة</em></h1>
        <p>
            استورد ملفاً نصياً، راجع تقسيم الرسائل ومواعيدها، ثم أضف الدفعة كاملة إلى تيليجرام بثقة—من
            دون رفع المحتوى إلى خادم وسيط.
        </p>
        <div class="home-actions">
            <a class="primary-button" href={resolve('/app/')}>
                ابدأ إعداد الدفعة <ArrowLeft size={20} aria-hidden="true" />
            </a>
        </div>
        <ul class="trust-list">
            <li>
                <CheckCircle size={19} weight="fill" aria-hidden="true" /> معالجة محلية داخل متصفحك
            </li>
            <li>
                <CheckCircle size={19} weight="fill" aria-hidden="true" /> مراجعة كل رسالة قبل الجدولة
            </li>
        </ul>
    </div>

    <div class="home-illustration" aria-label="مثال لمسار نشر من ملف إلى تيليجرام">
        <div class="illustration-title">
            <strong>دفعة الأحد</strong>
            <span>٣ رسائل</span>
        </div>
        <div class="flow-file">
            <FileText size={28} weight="duotone" aria-hidden="true" />
            <span><b>رسائل-الأسبوع.txt</b><small>ملف واحد جاهز</small></span>
        </div>
        <div class="flow-line" aria-hidden="true"></div>
        <article class="flow-message first">
            <span>١</span>
            <p>رسالة البداية<br /><small>الأحد · ٦:٠٠ م</small></p>
        </article>
        <article class="flow-message second">
            <span>٢</span>
            <p>موعد اللقاء<br /><small>الأحد · ٧:٠٠ م</small></p>
        </article>
        <div class="flow-quiet">فترة هدوء · حتى ٩:٠٠ ص</div>
        <article class="flow-message third">
            <span>٣</span>
            <p>تذكير الغد<br /><small>الاثنين · ٩:٠٠ ص</small></p>
        </article>
        <span class="plane-seal">
            <PaperPlaneTilt size={28} weight="fill" aria-hidden="true" />
        </span>
    </div>
</section>

<section class="home-steps" aria-label="طريقة العمل">
    <h2>أقصر طريق من النص إلى النشر</h2>
    <ol>
        <li>
            <span>١</span><strong>اختر الملف</strong>
            <p>قسّمه بعلامة تعرفها أنت.</p>
        </li>
        <li>
            <span>٢</span><strong>حدّد الوجهة</strong>
            <p>محادثة تيليجرام واحدة لكل دفعة.</p>
        </li>
        <li>
            <span>٣</span><strong>اضبط المواعيد</strong>
            <p>بداية، فاصل، وفترة هدوء يومية.</p>
        </li>
        <li>
            <span>٤</span><strong>راجع ثم جدول</strong>
            <p>ترى المسار كاملاً قبل التنفيذ.</p>
        </li>
    </ol>
</section>
