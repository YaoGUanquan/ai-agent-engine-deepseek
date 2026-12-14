/**
 * Preset entry-list parsing independent of the Host's Include version.
 *
 * The desktop profile can pin `@deepseek-ai/cordis-plugin-include` to an older
 * release than the Host runtime; `parseEntryYaml` only exists in newer ones.
 * The preset document is plain Include-dialect YAML (core schema plus `!!js`),
 * so parse it with the bundled `yaml` package and keep the expression marker
 * shape the Host loader understands.
 */
import { parseDocument } from 'yaml'

interface JsExpr {
  readonly __jsExpr: string
}

function isJsExpr(value: unknown): value is JsExpr {
  return typeof value === 'object' && value !== null
    && typeof (value as { readonly __jsExpr?: unknown }).__jsExpr === 'string'
}

const jsExprTag = {
  tag: 'tag:yaml.org,2002:js',
  resolve: (source: string): JsExpr => ({ __jsExpr: source }),
  identify: isJsExpr,
  stringify: (item: { readonly value?: unknown }): string => isJsExpr(item.value) ? item.value.__jsExpr : '',
}

/**
 * Parse one preset entry list into plain entries, preserving `!!js` markers.
 * @param content - entry-list YAML as returned by `agentPresets.readDocument`.
 * @returns the parsed entry list.
 */
export function parsePresetRows(content: string): unknown {
  const document = parseDocument(content, { customTags: [jsExprTag as never] })
  if (document.errors.length > 0) throw document.errors[0]
  return document.toJS()
}
