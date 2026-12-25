import { languages } from './i18n.mjs?v=43'
import { themes } from './themes/index.mjs?v=43'

function populate(containerId, templateId, entries, fill) {
  const template = document.getElementById(templateId)
  const options = entries.map(id => {
    const card = template.content.firstElementChild.cloneNode(true)
    const input = card.querySelector('input')
    input.value = id
    fill(card, id)
    return card
  })
  document.getElementById(containerId).replaceChildren(...options)
}

export function mountSettingsOptions() {
  populate('language', 'language-option', Object.keys(languages), (card, id) => {
    card.lang = id
    card.querySelector('use').setAttribute('href', '#flag-' + id)
    card.querySelector('span > span').textContent = languages[id].nativeName
  })
  populate('themes', 'theme-option', themes, (card, id) => {
    card.dataset.theme = id
    card.querySelector('[data-i18n]').dataset.i18n = id
  })
}
