<script>
import {format} from 'date-fns'
import {time_formatter} from '../lib/arabic.js'

let {messageDateTime, number = 1, text = ''} = $props()

const number_formatter = new Intl.NumberFormat('ar-EG')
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
</article>
