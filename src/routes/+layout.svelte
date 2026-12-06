<script>
import {beforeNavigate, onNavigate} from '$app/navigation'
import {page} from '$app/state'

import Footer from '../components/Footer.svelte'
import Navbar from '../components/Navbar.svelte'
import Toast from '../components/Toast.svelte'
import {is_scheduling, toastMessage} from '../store.js'
import '../styles/app.postcss'

let {children} = $props()

const set_theme = () => (document.documentElement.dataset.theme = localStorage.theme ?? 'telegram')
const set_theme_script = `<script>${set_theme.toString().substring(6)}</scrip` + 't>'

beforeNavigate(navigation => {
    if ($is_scheduling) navigation.cancel()
})

onNavigate(navigation => {
    if (
        !document.startViewTransition ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        navigation.from.url.pathname === navigation.to.url.pathname
    ) {
        return
    }

    return new Promise(resolve => {
        document.startViewTransition(async () => {
            resolve()
            await navigation.complete
        })
    })
})
</script>

<svelte:head>{@html set_theme_script}</svelte:head>

<Navbar />
<main class="page-shell">
    {@render children?.()}
</main>
{#if page.url.pathname === '/'}
    <Footer />
{/if}

{#if $toastMessage}
    <Toast>{$toastMessage}</Toast>
{/if}
