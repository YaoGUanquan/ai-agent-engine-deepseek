/**
 * Wire contracts for the `aeBrowser` remote surface.
 *
 * Browser-safe: types only, no Node imports, so the client bundle can import
 * this file without pulling host code.
 */
import type { BrowserConfig, BrowserProvider, ObscuraSource } from './browser-config.ts';
export type { BrowserConfig, BrowserProvider, ObscuraSource };
export type ObscuraResolutionState = 'ready' | 'missing' | 'configured-invalid' | 'invalid' | 'outdated';
export interface BrowserBundledView {
    readonly version: string;
    readonly asset: string;
    readonly present: boolean;
    readonly sha256?: string;
}
export interface BrowserInstalledView {
    readonly version: string;
    readonly path: string;
}
export interface BrowserDetectedView {
    readonly path: string;
    readonly version: string;
    readonly source: 'configured' | 'env' | 'path' | 'bundled';
}
export interface BrowserMcpView {
    readonly hostSupports: boolean;
    readonly registered: boolean;
    readonly configured: boolean;
    readonly status: string;
    readonly name: string;
}
export interface BrowserStatusView {
    readonly config: BrowserConfig;
    readonly configPath?: string;
    readonly configExists: boolean;
    readonly platform: string;
    readonly arch: string;
    readonly bundled?: BrowserBundledView;
    readonly installed?: BrowserInstalledView;
    readonly user?: BrowserDetectedView;
    readonly active?: BrowserDetectedView;
    readonly resolution: ObscuraResolutionState;
    readonly updateAvailable: boolean;
    readonly installing: boolean;
    readonly mcp: BrowserMcpView;
    readonly error?: string;
}
export interface BrowserRemote {
    getStatus(request?: Record<string, never>): Promise<BrowserStatusView>;
    saveConfig(request: BrowserConfig): Promise<BrowserStatusView>;
    installBundled(request?: Record<string, never>): Promise<BrowserStatusView>;
    restartMcp(request?: Record<string, never>): Promise<BrowserStatusView>;
}
