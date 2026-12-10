/**
 * User-editable Obscura/browser overlay. Host-only filesystem helpers; the
 * browser half receives the resolved values through the aeBrowser remote.
 */
export type BrowserProvider = 'auto' | 'obscura' | 'slipwing' | 'playwright';
export type ObscuraSource = 'auto' | 'user' | 'bundled';
export interface BrowserConfig {
    version: 1;
    provider: BrowserProvider;
    obscuraSource: ObscuraSource;
    obscuraPath: string;
    allowPrivateNetwork: boolean;
    mcpEnabled: boolean;
    autoUpdateBundled: boolean;
}
export declare const DEFAULT_BROWSER_CONFIG: BrowserConfig;
export declare class BrowserConfigError extends Error {
}
/** Validate a complete overlay document; unknown fields are ignored. */
export declare function validateBrowserConfig(raw: unknown): BrowserConfig;
/** `$DSH_HOME/ai-agent-engine/browser.json`, or undefined without a home. */
export declare function resolveBrowserConfigPath(home?: string): string | undefined;
/** Read the overlay. ENOENT means defaults; other errors reject so the editor
 * cannot overwrite unreadable saved data. */
export declare function readBrowserConfig(path: string | undefined, warn?: (message: string, ...args: unknown[]) => void): Promise<{
    config: BrowserConfig;
    exists: boolean;
    path?: string;
}>;
/** Persist atomically (temp + rename); validate before touching the file. */
export declare function writeBrowserConfig(path: string, raw: unknown): Promise<BrowserConfig>;
