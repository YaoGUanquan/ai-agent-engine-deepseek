import type { Context } from '@deepseek-ai/cordis'

/**
 * Test double for the build-time inlined Host team client (see
 * `tools/build.mjs`). Unit tests only need a mountable plugin object.
 */
const plugin: Parameters<Context['plugin']>[0] = {
  name: 'ae-team-client-test-double',
  apply() {},
}

export default plugin
