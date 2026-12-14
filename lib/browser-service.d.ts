/**
 * Host-owned browser/Obscura settings and MCP registration.
 *
 * The Obscura executable is resolved from the user's own installation first,
 * then from the bundled copy extracted into DSH_HOME. A working executable is
 * registered with the host MCP manager for the plugin's lifetime.
 */
import type { Context } from '@deepseek-ai/cordis';
import { Service } from '@deepseek-ai/cordis';
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol';
import { type BrowserConfig } from './browser-config.ts';
import type { BrowserStatusView } from './browser-contract.ts';
declare module '@deepseek-ai/cordis' {
    interface Context {
        aeBrowser: BrowserService;
    }
}
declare module '@deepseek-ai/dsh-typert-protocol' {
    interface RemoteErrorDetailsMap {
        'ae-browser/rejected': {};
        'ae-browser/path-unavailable': {};
        'ae-browser/install-failed': {};
    }
}
export interface BrowserServiceOptions {
    home?: string;
    packageRoot?: string;
    platform?: NodeJS.Platform;
    arch?: string;
    env?: NodeJS.ProcessEnv;
    probe?: (path: string) => Promise<string | undefined>;
}
export declare class BrowserService extends TypertRemoteService {
    private readonly options;
    static inject: string[];
    private home;
    private readonly packageRoot;
    private readonly platform;
    private readonly arch;
    private readonly env;
    private readonly probe?;
    private config;
    private configPath?;
    private configExists;
    private bundled?;
    private manager?;
    private registration?;
    private installing;
    private error?;
    private readonly ready;
    private autoUpdate?;
    constructor(ctx: Context, options?: BrowserServiceOptions);
    protected [Service.init](): Promise<void>;
    private warn;
    private profileHome;
    private initialize;
    private attachManager;
    private installed;
    private resolve;
    private maybeAutoUpdate;
    private installCore;
    private managerEntry;
    private syncRegistration;
    private status;
    private authorize;
    private requireConfigPath;
    getStatus(_request?: Record<string, never>): Promise<BrowserStatusView>;
    saveConfig(request: BrowserConfig): Promise<BrowserStatusView>;
    installBundled(_request?: Record<string, never>): Promise<BrowserStatusView>;
    restartMcp(_request?: Record<string, never>): Promise<BrowserStatusView>;
}
