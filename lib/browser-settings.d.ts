import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
import type { BrowserRemote } from './browser-contract.ts';
type BrowserSettingsProps = PropsRuntime<'settings.section'> & PropsLocale<'ai-agent-engine'> & {
    browser?: BrowserRemote;
};
export declare function BrowserSettingsPage({ browser, t }: BrowserSettingsProps): import("react").JSX.Element;
export {};
