/**
 * Parse one preset entry list into plain entries, preserving `!!js` markers.
 * @param content - entry-list YAML as returned by `agentPresets.readDocument`.
 * @returns the parsed entry list.
 */
export declare function parsePresetRows(content: string): unknown;
