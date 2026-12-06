<script>
import {format} from 'date-fns'

let {author = '', messageDateTime, number = 1, text = ''} = $props()

const number_formatter = new Intl.NumberFormat('ar-EG')
const time_formatter = new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    hour: 'numeric',
    minute: '2-digit',
})
</script>

<article class="publication-message">
    <span class="timeline-node" aria-hidden="true"></span>
    <header>
        <span class="message-number">{number_formatter.format(number)}</span>
        {#if messageDateTime}
            <time datetime={format(messageDateTime, "yyyy-MM-dd'T'HH:mm:ssxx")}>
                {time_formatter.format(messageDateTime)}
            </time>
        {:else}
            <span class="unscheduled-time">بانتظار ضبط الموعد</span>
        {/if}
    </header>
    <p dir="auto">{text}</p>
    <footer>{author}</footer>
</article>
