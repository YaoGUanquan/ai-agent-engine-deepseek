/**
 * Build-time alias for the Host team client bundle. `tools/build.mjs` resolves
 * the official 0.3+ package first and falls back to the experimental one, then
 * inlines the lazy registration from the installed host bundle.
 */
declare module 'ae-team-client' {
  import type { Context } from '@deepseek-ai/cordis'
  export const aeTeamPlugin: Parameters<Context['plugin']>[0]
}
