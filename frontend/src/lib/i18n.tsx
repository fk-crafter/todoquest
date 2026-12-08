import {
  createContext,
  Fragment,
  useContext,
  useMemo,
  type ReactNode,
} from 'react'
import enMessages from '@/messages/en.json'
import frMessages from '@/messages/fr.json'

export type Locale = 'fr' | 'en'

type Messages = Record<string, unknown>

type PrimitiveValue = string | number | boolean | null | undefined

type RichRenderer = (chunks: ReactNode) => ReactNode

export type TranslationValues = Record<string, PrimitiveValue>

export type RichTranslationValues = Record<
  string,
  PrimitiveValue | RichRenderer
>

export interface Translator {
  (key: string, values?: TranslationValues): string
  rich: (key: string, values?: RichTranslationValues) => ReactNode
  has: (key: string) => boolean
  raw: (key: string) => unknown
}

const dictionaries: Record<Locale, Messages> = {
  fr: frMessages as Messages,
  en: enMessages as Messages,
}

export function normalizeLocale(locale?: string): Locale {
  return locale === 'en' ? 'en' : 'fr'
}

export function getMessagesForLocale(locale?: string): Messages {
  return dictionaries[normalizeLocale(locale)]
}

function resolvePath(source: unknown, path: string): unknown {
  if (!path) return source
  return path.split('.').reduce<unknown>((current, segment) => {
    if (current && typeof current === 'object' && segment in current) {
      return (current as Record<string, unknown>)[segment]
    }
    return undefined
  }, source)
}

function interpolateString(
  template: string,
  values?: Record<string, PrimitiveValue | RichRenderer>,
): string {
  if (!values) return template
  return template.replace(/\{(\w+)\}/g, (match, token: string) => {
    const replacement = values[token]
    if (typeof replacement === 'function' || replacement === undefined) {
      return match
    }
    return String(replacement)
  })
}

function parseRichNodes(
  input: string,
  values?: RichTranslationValues,
  keyPrefix = 'r',
): ReactNode[] {
  const tagPattern = /<([a-zA-Z0-9_]+)>([\s\S]*?)<\/\1>/
  const match = tagPattern.exec(input)

  if (!match) {
    return input ? [input] : []
  }

  const [fullMatch, tagName, innerText] = match
  const before = input.slice(0, match.index)
  const after = input.slice(match.index + fullMatch.length)
  const nodes: ReactNode[] = []

  if (before) {
    nodes.push(before)
  }

  const innerChildren = parseRichNodes(
    innerText,
    values,
    `${keyPrefix}-${match.index}`,
  )
  const innerContent =
    innerChildren.length === 1 ? innerChildren[0] : innerChildren
  const renderer = values?.[tagName]

  if (typeof renderer === 'function') {
    nodes.push(
      <Fragment key={`${keyPrefix}-tag-${match.index}`}>
        {renderer(innerContent)}
      </Fragment>,
    )
  } else {
    nodes.push(innerContent)
  }

  if (after) {
    nodes.push(
      ...parseRichNodes(
        after,
        values,
        `${keyPrefix}-after-${match.index}`,
      ),
    )
  }

  return nodes
}

export function createTranslator(
  messages: Messages,
  namespace?: string,
): Translator {
  const scopedRoot = namespace ? resolvePath(messages, namespace) : messages

  const translate = ((key: string, values?: TranslationValues): string => {
    const found = resolvePath(scopedRoot, key)
    if (typeof found !== 'string') {
      return namespace ? `${namespace}.${key}` : key
    }
    return interpolateString(found, values)
  }) as Translator

  translate.has = (key: string): boolean => {
    return resolvePath(scopedRoot, key) !== undefined
  }

  translate.raw = (key: string): unknown => {
    return resolvePath(scopedRoot, key)
  }

  translate.rich = (
    key: string,
    values?: RichTranslationValues,
  ): ReactNode => {
    const found = resolvePath(scopedRoot, key)
    if (typeof found !== 'string') {
      return namespace ? `${namespace}.${key}` : key
    }
    const interpolated = interpolateString(found, values)
    const nodes = parseRichNodes(interpolated, values)
    return nodes.length === 1 ? nodes[0] : nodes
  }

  return translate
}

export function getTranslations(options: {
  locale?: string
  namespace?: string
}): Translator {
  const messages = getMessagesForLocale(options.locale)
  return createTranslator(messages, options.namespace)
}

interface I18nContextValue {
  locale: Locale
  messages: Messages
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'fr',
  messages: dictionaries.fr,
})

export function I18nProvider({
  locale,
  children,
}: {
  locale?: string
  children: ReactNode
}) {
  const safeLocale = normalizeLocale(locale)
  const value = useMemo<I18nContextValue>(
    () => ({
      locale: safeLocale,
      messages: dictionaries[safeLocale],
    }),
    [safeLocale],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useLocale(): Locale {
  return useContext(I18nContext).locale
}

export function useTranslations(namespace?: string): Translator {
  const { messages } = useContext(I18nContext)
  return useMemo(
    () => createTranslator(messages, namespace),
    [messages, namespace],
  )
}
