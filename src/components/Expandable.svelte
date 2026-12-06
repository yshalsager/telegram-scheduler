<script>
import CaretDown from 'phosphor-svelte/lib/CaretDown'

let {label, open = $bindable(false), children} = $props()
</script>

<div class={['advanced-options', open && 'open']}>
    <button
        class="advanced-options-summary"
        type="button"
        aria-expanded={open}
        onclick={() => (open = !open)}
    >
        <span>{label}</span>
        <CaretDown size={17} weight="bold" aria-hidden="true" />
    </button>
    <div class="advanced-options-content" aria-hidden={!open} inert={!open}>
        <div class="advanced-options-content-inner">
            {@render children()}
        </div>
    </div>
</div>
