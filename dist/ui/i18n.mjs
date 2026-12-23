import de from '../locales/de.mjs?v=30'
import en from '../locales/en.mjs?v=30'
import es from '../locales/es.mjs?v=30'
import fr from '../locales/fr.mjs?v=30'
import it from '../locales/it.mjs?v=30'
import nl from '../locales/nl.mjs?v=30'
import pt from '../locales/pt.mjs?v=30'
import ja from '../locales/ja.mjs?v=30'
import { readPreference } from './preferences.mjs?v=30'

export const languages = { de, en, es, fr, it, nl, pt, ja }

export function chooseLanguage(saved, preferred) {
  if (Object.hasOwn(languages, saved)) return saved
  return preferred.map(tag => tag.split('-')[0].toLowerCase())
    .find(code => Object.hasOwn(languages, code)) ?? 'en'
}

export let language = chooseLanguage(readPreference('language'), globalThis.navigator?.languages ?? [globalThis.navigator?.language || 'en'])
let decimal = []
export function number(value, digits) {
  decimal[digits] ??= new Intl.NumberFormat(language, {
    minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false
  })
  return decimal[digits].format(value)
}

export function t(key, values) {
  const text = languages[language][key] ?? en[key] ?? key
  return values ? text.replace(/\{(\w+)\}/g, (_, name) => values[name]) : text
}

export function translate(code) {
  language = chooseLanguage(code, [])
  decimal = []
  document.documentElement.lang = language
  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = t(element.dataset.i18n)
  }
  for (const element of document.querySelectorAll('[data-aria]')) {
    element.setAttribute('aria-label', t(element.dataset.aria))
  }
}
