/**
 * Host-only helpers for plugins whose package names moved between DSH
 * generations. Kept out of `module-runtime.ts` so the browser client never
 * bundles Node built-ins.
 */
import type { Context } from '@deepseek-ai/cordis';
/**
 * Running Host generation as `major * 100 + minor` (0.2 => 2, 0.3 => 3).
 * Components that moved packages between generations use this to try the
 * matching implementation first; 0 means the Host cannot report its bundles.
 */
export declare function hostGeneration(ctx: Context): number;
/** Try the package that matches the running Host generation before the other one. */
export declare function generationOrder(ctx: Context, official: string, legacy: string): readonly string[];
/**
 * Mount the first candidate plugin package that initializes, disposing a
 * candidate whose construction failed before trying the next generation.
 */
export declare function mountFirstPlugin(ctx: Context, candidates: readonly {
    readonly specifier: string;
    readonly config?: unknown;
}[]): Promise<void>;
