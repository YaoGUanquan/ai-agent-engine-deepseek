/**
 * Install the bundled Obscura archive into the user's DSH home. The archive is
 * shipped in the plugin tarball, never extracted inside the package directory.
 */
export interface BundledObscuraManifest {
    schemaVersion: 1;
    platform: 'win32-x64';
    version: string;
    asset: string;
    sha256: string;
    size: number;
    source: string;
    license: string;
}
export interface InstalledObscura {
    version: string;
    path: string;
    binary: string;
    manifest: BundledObscuraManifest;
}
export interface InstallBundledOptions {
    home: string;
    packageRoot?: string;
    platform?: NodeJS.Platform;
    arch?: string;
    manifest?: BundledObscuraManifest;
    probe?: (path: string) => Promise<string | undefined>;
    extract?: (zip: string, target: string) => Promise<void>;
    listEntries?: (zip: string) => Promise<string[]>;
}
export declare const DEFAULT_OBSCURA_PACKAGE_ROOT: string;
export declare function readBundledManifest(packageRoot?: string): Promise<BundledObscuraManifest | undefined>;
export declare function sha256File(path: string): Promise<string>;
export declare function verifyBundledAsset(manifest: BundledObscuraManifest, packageRoot?: string): Promise<string>;
export declare function listZipEntries(zip: string): Promise<string[]>;
export declare function extractZip(zip: string, target: string): Promise<void>;
/** Highest installed bundled copy, if its binary still exists. */
export declare function installedBundledObscura(home: string, platform?: NodeJS.Platform): Promise<InstalledObscura | undefined>;
export declare function installedManifestPath(home: string, version: string): string;
/** Extract/verify the bundled archive and atomically publish it. */
export declare function installBundledObscura(options: InstallBundledOptions): Promise<InstalledObscura>;
