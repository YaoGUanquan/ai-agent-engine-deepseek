/**
 * Resolve the Obscura executable without guessing. Explicit configuration is
 * fail-closed; PATH/managed candidates are probed and only a working version is
 * reported as active.
 */
import type { ObscuraSource } from './browser-config.ts';
export declare const MINIMUM_OBSCURA_VERSION = "0.2.6";
export type ObscuraCandidateSource = 'configured' | 'env' | 'path' | 'bundled';
export interface ObscuraCandidateCheck {
    path: string;
    source: ObscuraCandidateSource;
    state: 'ready' | 'missing' | 'invalid' | 'outdated';
    version?: string;
}
export interface ObscuraBinary {
    path: string;
    version: string;
    source: ObscuraCandidateSource;
}
export interface ObscuraResolution {
    state: 'ready' | 'missing' | 'configured-invalid' | 'invalid' | 'outdated';
    binary?: ObscuraBinary;
    error?: string;
    checked: ObscuraCandidateCheck[];
}
export interface ManagedObscura {
    path: string;
    version: string;
}
export interface ResolveObscuraOptions {
    obscuraSource: ObscuraSource;
    obscuraPath?: string;
    managed?: ManagedObscura;
    platform?: NodeJS.Platform;
    env?: NodeJS.ProcessEnv;
    pathEnv?: string;
    minimumVersion?: string;
    probe?: (path: string) => Promise<string | undefined>;
}
export declare function obscuraBinaryName(platform?: NodeJS.Platform): string;
/** `$DSH_HOME/ai-agent-engine/browser/obscura/<version>/win32-x64/obscura.exe`. */
export declare function managedObscuraPath(home: string, version: string, platform?: NodeJS.Platform): string;
/** Parse the first semantic version in `obscura --version` output. */
export declare function parseObscuraVersion(output: string): string | undefined;
/** Resolve the executable, preferring the configured source over bundled. */
export declare function resolveObscura(options: ResolveObscuraOptions): Promise<ObscuraResolution>;
