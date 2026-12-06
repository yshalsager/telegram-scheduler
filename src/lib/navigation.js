import {browser} from '$app/env'
import {goto} from '$app/navigation'
import {resolve} from '$app/paths'

export const navigateAndReplaceState = page => {
    console.log(`Navigating to ${page}`)
    return browser && goto(resolve(page), {replace: true})
}
