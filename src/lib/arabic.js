const number_formatter = new Intl.NumberFormat('ar-EG')
const message_plural_rules = new Intl.PluralRules('ar')

const message_forms = {
    zero: 'رسائل',
    one: 'رسالة واحدة',
    two: 'رسالتان',
    few: 'رسائل',
    many: 'رسالة',
    other: 'رسالة',
}

export const time_formatter = new Intl.DateTimeFormat('ar-EG-u-hc-h23', {
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
})

export function format_message_count(count, oblique = false) {
    const category = message_plural_rules.select(count)
    if (category === 'one') return message_forms.one
    if (category === 'two') return oblique ? 'رسالتين' : message_forms.two
    return `${number_formatter.format(count)} ${message_forms[category]}`
}
