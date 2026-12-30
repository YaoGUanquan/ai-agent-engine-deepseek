var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __knownSymbol = (name3, symbol) => (symbol = Symbol[name3]) ? symbol : Symbol.for("Symbol." + name3);
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name3 in all)
    __defProp(target, name3, { get: all[name3], enumerable: true });
};
var __decoratorStart = (base) => [, , , __create(base?.[__knownSymbol("metadata")] ?? null)];
var __decoratorStrings = ["class", "method", "getter", "setter", "accessor", "field", "value", "get", "set"];
var __expectFn = (fn) => fn !== void 0 && typeof fn !== "function" ? __typeError("Function expected") : fn;
var __decoratorContext = (kind, name3, done, metadata, fns) => ({ kind: __decoratorStrings[kind], name: name3, metadata, addInitializer: (fn) => done._ ? __typeError("Already initialized") : fns.push(__expectFn(fn || null)) });
var __decoratorMetadata = (array, target) => __defNormalProp(target, __knownSymbol("metadata"), array[3]);
var __runInitializers = (array, flags, self, value) => {
  for (var i = 0, fns = array[flags >> 1], n = fns && fns.length; i < n; i++) flags & 1 ? fns[i].call(self) : value = fns[i].call(self, value);
  return value;
};
var __decorateElement = (array, flags, name3, decorators, target, extra) => {
  var fn, it, done, ctx, access, k = flags & 7, s = !!(flags & 8), p = !!(flags & 16);
  var j = k > 3 ? array.length + 1 : k ? s ? 1 : 2 : 0, key = __decoratorStrings[k + 5];
  var initializers = k > 3 && (array[j - 1] = []), extraInitializers = array[j] || (array[j] = []);
  var desc = k && (!p && !s && (target = target.prototype), k < 5 && (k > 3 || !p) && __getOwnPropDesc(k < 4 ? target : { get [name3]() {
    return __privateGet(this, extra);
  }, set [name3](x) {
    return __privateSet(this, extra, x);
  } }, name3));
  k ? p && k < 4 && __name(extra, (k > 2 ? "set " : k > 1 ? "get " : "") + name3) : __name(target, name3);
  for (var i = decorators.length - 1; i >= 0; i--) {
    ctx = __decoratorContext(k, name3, done = {}, array[3], extraInitializers);
    if (k) {
      ctx.static = s, ctx.private = p, access = ctx.access = { has: p ? (x) => __privateIn(target, x) : (x) => name3 in x };
      if (k ^ 3) access.get = p ? (x) => (k ^ 1 ? __privateGet : __privateMethod)(x, target, k ^ 4 ? extra : desc.get) : (x) => x[name3];
      if (k > 2) access.set = p ? (x, y) => __privateSet(x, target, y, k ^ 4 ? extra : desc.set) : (x, y) => x[name3] = y;
    }
    it = (0, decorators[i])(k ? k < 4 ? p ? extra : desc[key] : k > 4 ? void 0 : { get: desc.get, set: desc.set } : target, ctx), done._ = 1;
    if (k ^ 4 || it === void 0) __expectFn(it) && (k > 4 ? initializers.unshift(it) : k ? p ? extra = it : desc[key] = it : target = it);
    else if (typeof it !== "object" || it === null) __typeError("Object expected");
    else __expectFn(fn = it.get) && (desc.get = fn), __expectFn(fn = it.set) && (desc.set = fn), __expectFn(fn = it.init) && initializers.unshift(fn);
  }
  return k || __decoratorMetadata(array, target), desc && __defProp(target, name3, desc), p ? k ^ 4 ? extra : desc : target;
};
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateIn = (member, obj) => Object(obj) !== obj ? __typeError('Cannot use the "in" operator on this value') : member.has(obj);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);

// src/module-runtime.ts
function initialModuleStatuses() {
  return {
    engineering: { state: "waiting", reason: "services" },
    roles: { state: "waiting", reason: "services" },
    browser: { state: "waiting", reason: "services" },
    deletion: { state: "waiting", reason: "services" },
    update: { state: "waiting", reason: "services" }
  };
}
function requireMethods(ctx, requirements) {
  for (const [service, methods2] of Object.entries(requirements)) {
    let value;
    try {
      value = ctx[service];
    } catch {
      throw new UnsupportedInterface(service);
    }
    for (const method of methods2) {
      if (typeof value?.[method] !== "function") throw new UnsupportedInterface(`${service}.${method}`);
    }
  }
}
function mountModule(ctx, id, services, requirements, statuses, setup) {
  ctx.inject(services, async (ready) => {
    ready.effect(() => () => {
      statuses[id] = { state: "waiting", reason: "services" };
    });
    const result3 = { completed: true };
    const scope = ready.plugin(async (child) => {
      requireMethods(child, requirements);
      result3.completed = await setup(child) !== false;
    });
    try {
      await scope;
      if (result3.completed) statuses[id] = { state: "ready" };
    } catch (error) {
      await scope.dispose();
      const status3 = statuses[id].reason === "storage" ? statuses[id] : {
        state: "unavailable",
        reason: error instanceof UnsupportedInterface ? "interface" : "initialization"
      };
      status3.detail = (error instanceof Error ? error.message : String(error)).slice(0, 600);
      statuses[id] = status3;
      ready.logger.warn(
        "AI Agent Engine %s unavailable (%s): %s",
        id,
        statuses[id].reason,
        error instanceof Error ? error.message : "Unknown initialization error"
      );
    }
  });
}
var UnsupportedInterface;
var init_module_runtime = __esm({
  "src/module-runtime.ts"() {
    "use strict";
    UnsupportedInterface = class extends Error {
    };
  }
});

// src/host-plugins.ts
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
function hostGeneration(ctx) {
  let anchor;
  try {
    const profile = ctx.get("profileContext");
    if (typeof profile?.installAnchor === "string") anchor = profile.installAnchor;
  } catch {
    anchor = void 0;
  }
  if (anchor !== void 0) {
    try {
      const hostRequire = createRequire(join(anchor, "package.json"));
      for (const name3 of ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh"]) {
        try {
          const manifest = JSON.parse(readFileSync(hostRequire.resolve(`${name3}/package.json`), "utf8"));
          const match = typeof manifest.version === "string" ? /^(\d+)\.(\d+)\./.exec(manifest.version) : null;
          if (match) return Number(match[1]) * 100 + Number(match[2]);
        } catch {
        }
      }
    } catch {
    }
  }
  return 0;
}
function generationOrder(ctx, official, legacy) {
  return hostGeneration(ctx) >= 3 ? [official, legacy] : [legacy, official];
}
async function mountFirstPlugin(ctx, candidates) {
  const mount = ctx.plugin;
  const failures = [];
  for (const candidate of candidates) {
    try {
      const module = await import(candidate.specifier);
      const plugin = module.default ?? module;
      const scope = mount(plugin, candidate.config);
      try {
        await scope;
        return;
      } catch (error) {
        await scope.dispose().catch(() => {
        });
        throw error;
      }
    } catch (error) {
      failures.push(`${candidate.specifier}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  throw new Error(`No usable Host plugin package (${failures.join("; ")})`);
}
var init_host_plugins = __esm({
  "src/host-plugins.ts"() {
    "use strict";
  }
});

// src/desktop-runtime.ts
import { lstat, mkdir, readFile, realpath, stat, symlink } from "node:fs/promises";
import { dirname, join as join2, resolve } from "node:path";
async function missing(path) {
  try {
    await lstat(path);
    return false;
  } catch (error) {
    if (error.code === "ENOENT") return true;
    throw error;
  }
}
async function ensureDesktopRuntime(profile, environment = { platform: process.platform, arch: process.arch, executable: process.execPath }) {
  const manager = profile.packageManager;
  if (environment.platform !== "win32" || !manager || !profile.home || resolve(manager.command) !== resolve(environment.executable) || manager.env?.ELECTRON_RUN_AS_NODE !== "1") return false;
  const resources = join2(dirname(environment.executable), "resources");
  const expected = join2(resources, "runtime", "primary-runtime");
  const entry = join2(expected, "dependencies", "pnpm", "bin", "pnpm.mjs");
  if (manager.args.length !== 2 || manager.args[0] !== "--expose-internals" || resolve(manager.args[1]) !== resolve(entry)) return false;
  try {
    if (!await missing(entry)) return false;
    if (!await missing(expected)) {
      if (!await missing(entry)) return false;
      throw new DesktopRuntimeError("The Desktop runtime is incomplete. Repair the Desktop installation and retry.");
    }
    const source = join2(profile.home, "dsh-runtimes", "dsh-primary-runtime");
    const metadata = JSON.parse(await readFile(join2(source, "runtime.json"), "utf8"));
    const pnpm = JSON.parse(await readFile(join2(source, "dependencies", "pnpm", "package.json"), "utf8"));
    if (metadata.platform !== "win32" || metadata.arch !== environment.arch || typeof metadata.desktopVersion !== "string" || !/^\d+\.\d+\.\d+/.test(metadata.desktopVersion) || typeof metadata.pnpm !== "string" || metadata.pnpm !== pnpm.version || pnpm.name !== "pnpm" || typeof metadata.node !== "string" || !/^\d+\.\d+\.\d+$/.test(metadata.node)) {
      throw new DesktopRuntimeError("No matching local Desktop runtime was found. Repair the Desktop installation and retry.");
    }
    for (const file of [
      join2(source, "dependencies", "pnpm", "bin", "pnpm.mjs"),
      join2(source, "dependencies", "pnpm", "dist", "pnpm.mjs"),
      join2(source, "dependencies", "node", "bin", "node.exe")
    ]) {
      if (!(await stat(file)).isFile()) throw new DesktopRuntimeError("The local Desktop runtime is incomplete. Repair the Desktop installation and retry.");
    }
    if (!(await stat(resources)).isDirectory()) throw new DesktopRuntimeError("The Desktop resources directory is unavailable.");
    const target = await realpath(source);
    await mkdir(dirname(expected), { recursive: true });
    try {
      await symlink(target, expected, "junction");
    } catch (error) {
      if (error.code !== "EEXIST" || await realpath(expected) !== target) throw error;
      return false;
    }
    return true;
  } catch (error) {
    if (error instanceof DesktopRuntimeError) throw error;
    throw new DesktopRuntimeError("The Desktop package manager runtime could not be restored. Check installation permissions or repair Desktop, then retry.");
  }
}
var DesktopRuntimeError;
var init_desktop_runtime = __esm({
  "src/desktop-runtime.ts"() {
    "use strict";
    DesktopRuntimeError = class extends Error {
    };
  }
});

// src/update-sources.ts
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readFile as readFile2 } from "node:fs/promises";
import { createGunzip } from "node:zlib";
function parseVersion(input) {
  const match = VERSION.exec(String(input ?? "").trim());
  if (!match) return void 0;
  const prerelease = match[4] === void 0 ? [] : match[4].split(".").map((part) => /^\d+$/.test(part) ? Number(part) : part);
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]), prerelease };
}
function comparePrerelease(left, right) {
  if (left.length === 0 && right.length === 0) return 0;
  if (left.length === 0) return 1;
  if (right.length === 0) return -1;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const a = left[index];
    const b = right[index];
    if (a === void 0) return -1;
    if (b === void 0) return 1;
    if (a === b) continue;
    const aNumeric = typeof a === "number";
    const bNumeric = typeof b === "number";
    if (aNumeric && bNumeric) return a > b ? 1 : -1;
    if (aNumeric) return -1;
    if (bNumeric) return 1;
    return String(a) > String(b) ? 1 : -1;
  }
  return 0;
}
function compareVersions(left, right) {
  const a = parseVersion(left);
  const b = parseVersion(right);
  if (a === void 0 || b === void 0) return 0;
  if (a.major !== b.major) return a.major > b.major ? 1 : -1;
  if (a.minor !== b.minor) return a.minor > b.minor ? 1 : -1;
  if (a.patch !== b.patch) return a.patch > b.patch ? 1 : -1;
  return comparePrerelease(a.prerelease, b.prerelease);
}
function releaseVersionOf(tag) {
  return String(tag ?? "").trim().replace(/^v/i, "");
}
function text(value) {
  return typeof value === "string" && value.trim() !== "" ? value : void 0;
}
function assetUrlOf(asset) {
  return text(asset.browser_download_url) ?? text(asset.url);
}
function releaseAssetName(pluginName, version) {
  return `${pluginName.replace(/^@/, "").replace(/\//g, "-")}-${version}.tgz`;
}
function normalizeRelease(payload, pluginName = "ai-agent-engine-deepseek") {
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    throw new UpdateSourceError("invalid-feed", "The update feed did not return a release object.");
  }
  const record3 = payload;
  const tag = text(record3.tag_name) ?? (text(record3.version) === void 0 ? void 0 : `v${text(record3.version)}`);
  if (tag === void 0) {
    throw new UpdateSourceError("invalid-feed", "The update feed entry has no tag_name or version.");
  }
  const version = releaseVersionOf(tag);
  if (parseVersion(version) === void 0) {
    throw new UpdateSourceError("invalid-feed", `The update feed version "${version}" is not a semantic version.`);
  }
  const assets = Array.isArray(record3.assets) ? record3.assets.filter((asset) => asset !== null && typeof asset === "object") : [];
  const expectedName = releaseAssetName(pluginName, version);
  const tarball = assets.map((asset) => asset).find((asset) => text(asset.name) === expectedName && assetUrlOf(asset) !== void 0);
  const checksum = assets.map((asset) => asset).find((asset) => text(asset.name) === "SHA256SUMS.txt" && assetUrlOf(asset) !== void 0);
  const notes = text(record3.body) ?? text(record3.notes);
  return {
    version,
    tag,
    ...notes === void 0 ? {} : { notes: notes.length > 4e3 ? `${notes.slice(0, 4e3)}\u2026` : notes },
    ...text(record3.html_url) === void 0 ? {} : { pageUrl: text(record3.html_url) },
    ...tarball === void 0 ? {} : {
      assetUrl: assetUrlOf(tarball),
      assetName: text(tarball.name)
    },
    ...checksum === void 0 ? {} : { checksumUrl: assetUrlOf(checksum) },
    ...text(record3.published_at) === void 0 ? {} : { publishedAt: text(record3.published_at) }
  };
}
async function readFeed(feed, options) {
  if (feed.startsWith("file:")) {
    try {
      return await readFile2(new URL(feed), "utf8");
    } catch (error) {
      throw new UpdateSourceError("network", `The update feed could not be read: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  const call = options.fetchImpl ?? fetch;
  let response;
  try {
    response = await call(feed, {
      headers: { accept: "application/vnd.github+json", "user-agent": options.userAgent ?? "ai-agent-engine-deepseek" },
      signal: AbortSignal.timeout(options.timeoutMs ?? 15e3)
    });
  } catch (error) {
    throw new UpdateSourceError("network", `The update feed is unreachable: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!response.ok) {
    throw new UpdateSourceError("network", `The update feed answered HTTP ${response.status}.`);
  }
  return await response.text();
}
async function fetchLatestRelease(options = {}) {
  const feed = options.feed?.trim() || DEFAULT_FEED;
  const document = await readFeed(feed, options);
  let payload;
  try {
    payload = JSON.parse(document);
  } catch {
    throw new UpdateSourceError("invalid-feed", "The update feed did not return JSON.");
  }
  return normalizeRelease(payload, options.pluginName);
}
function parseChecksum(document, fileName) {
  const matches = [];
  for (const line of String(document ?? "").split(/\r?\n/)) {
    const match = /^([a-fA-F0-9]{64})\s+\*?(.+?)\s*$/.exec(line.trim());
    if (match !== null && match[2] === fileName) matches.push(match[1].toLowerCase());
  }
  return matches.length === 1 ? matches[0] : void 0;
}
async function readPackageIdentity(path) {
  const input = createReadStream(path);
  const archive = input.pipe(createGunzip());
  input.on("error", (error) => archive.destroy(error));
  let buffer = Buffer.alloc(0);
  let remaining = 0;
  let size = 0;
  let entryPath = "";
  let kind = "";
  let pieces = [];
  let manifest;
  let nextPath;
  let nextSize;
  let ended = false;
  let total = 0;
  const invalid = () => {
    throw new Error("The release tarball has an invalid or ambiguous package manifest.");
  };
  const field = (header, start, length) => header.subarray(start, start + length).toString("utf8").replace(/\0.*$/s, "");
  const octal = (value) => /^[0-7]+$/.test(value.trim()) ? Number.parseInt(value.trim(), 8) : invalid();
  try {
    for await (const chunk of archive) {
      total += chunk.length;
      if (total > 256 * 1024 * 1024) invalid();
      buffer = Buffer.concat([buffer, chunk]);
      while (buffer.length > 0) {
        if (ended) {
          if (buffer.some((byte) => byte !== 0)) invalid();
          buffer = Buffer.alloc(0);
          break;
        }
        if (remaining === 0) {
          if (buffer.length < 512) break;
          const header = buffer.subarray(0, 512);
          buffer = buffer.subarray(512);
          if (header.every((byte) => byte === 0)) {
            ended = true;
            continue;
          }
          const checksum = octal(field(header, 148, 8));
          let sum = 0;
          for (let index = 0; index < 512; index += 1) sum += index >= 148 && index < 156 ? 32 : header[index];
          if (sum !== checksum) invalid();
          kind = field(header, 156, 1);
          if (kind === "g" || kind === "K") invalid();
          const name3 = field(header, 0, 100);
          const prefix = field(header, 345, 155);
          entryPath = nextPath ?? (prefix ? `${prefix}/${name3}` : name3);
          const segments = entryPath.replace(/\/$/, "").split("/");
          if (entryPath.includes("\\") || segments.some((part) => part === "" || part === "." || part === ".." || part.endsWith(".") || part.trim() !== part || part.includes(":")) || kind === "1" || kind === "2" || kind !== "x" && kind !== "L" && segments[0] !== "package" || (kind === "" || kind === "0") && entryPath.endsWith("/") || entryPath.toLowerCase() === "package/package.json" && entryPath !== "package/package.json") invalid();
          size = nextSize ?? octal(field(header, 124, 12));
          nextPath = void 0;
          nextSize = void 0;
          if (!Number.isSafeInteger(size) || size < 0) invalid();
          if ((entryPath === "package/package.json" || kind === "x" || kind === "L") && size > 1024 * 1024) invalid();
          remaining = Math.ceil(size / 512) * 512;
          pieces = [];
          if (remaining === 0) continue;
        }
        const take = Math.min(buffer.length, remaining);
        const consumed = Math.ceil(size / 512) * 512 - remaining;
        if (entryPath === "package/package.json" || kind === "x" || kind === "L") {
          const contentBytes = Math.min(take, Math.max(0, size - consumed));
          if (contentBytes > 0) pieces.push(Buffer.from(buffer.subarray(0, contentBytes)));
        }
        buffer = buffer.subarray(take);
        remaining -= take;
        if (remaining !== 0) continue;
        const content = Buffer.concat(pieces);
        if (kind === "L") {
          nextPath = content.toString("utf8").replace(/\0.*$/s, "");
        } else if (kind === "x") {
          for (let offset = 0; offset < content.length; ) {
            const space = content.indexOf(32, offset);
            if (space < 0) invalid();
            const lengthText = content.subarray(offset, space).toString("ascii");
            const length = /^\d+$/.test(lengthText) ? Number(lengthText) : 0;
            if (length <= space - offset + 1 || offset + length > content.length || content[offset + length - 1] !== 10) invalid();
            const record3 = content.subarray(space + 1, offset + length - 1).toString("utf8");
            const equals = record3.indexOf("=");
            const key = record3.slice(0, equals);
            const value = record3.slice(equals + 1);
            if (key === "path") nextPath = value;
            if (key === "size") {
              if (!/^\d+$/.test(value)) invalid();
              nextSize = Number(value);
            }
            offset += length;
          }
        } else if (entryPath === "package/package.json") {
          if (kind !== "" && kind !== "0" || manifest !== void 0) invalid();
          const value = JSON.parse(content.toString("utf8"));
          if (value === null || typeof value !== "object" || Array.isArray(value)) invalid();
          const record3 = value;
          if (typeof record3.name !== "string" || typeof record3.version !== "string") invalid();
          manifest = { name: record3.name, version: record3.version };
        }
      }
    }
    if (!ended || remaining !== 0 || manifest === void 0) return invalid();
    return manifest;
  } finally {
    input.destroy();
    archive.destroy();
  }
}
async function sha256File(path) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest("hex");
}
var DEFAULT_FEED, VERSION, UpdateSourceError;
var init_update_sources = __esm({
  "src/update-sources.ts"() {
    "use strict";
    DEFAULT_FEED = "https://api.github.com/repos/YaoGUanquan/ai-agent-engine-deepseek/releases/latest";
    VERSION = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;
    UpdateSourceError = class extends Error {
      constructor(problem, message) {
        super(message);
        this.problem = problem;
        this.name = "UpdateSourceError";
      }
    };
  }
});

// src/update-service.ts
var update_service_exports = {};
__export(update_service_exports, {
  UpdateService: () => UpdateService
});
import { Remote as Remote2, RemoteError as RemoteError2, TypertRemoteService as TypertRemoteService2 } from "@deepseek-ai/dsh-typert-protocol";
import { execFile } from "node:child_process";
import { existsSync, readFileSync as readFileSync2, statSync } from "node:fs";
import { mkdir as mkdir2, readFile as readFile3, realpath as realpath2, rename, rm, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname as dirname2, join as join3, resolve as resolve2 } from "node:path";
import { fileURLToPath } from "node:url";
function installResultOf(value) {
  if (value === null || typeof value !== "object") throw new Blocked("install-failed", "The Host returned no installation outcome.");
  const record3 = value;
  if (typeof record3.changed !== "boolean" || typeof record3.application !== "string" || !["applied", "restart-required", "overridden", "failed", "cancelled"].includes(record3.application)) {
    throw new Blocked("install-failed", "The Host returned an invalid installation outcome.");
  }
  const error = record3.error;
  const result3 = record3.packageResult;
  const strings = (items) => Array.isArray(items) ? items.filter((item) => typeof item === "string") : void 0;
  return {
    changed: record3.changed,
    application: record3.application,
    ...error !== null && typeof error === "object" && typeof error.code === "string" ? {
      error: { code: error.code, ...typeof error.diagnostic === "string" ? { diagnostic: error.diagnostic } : {} }
    } : {},
    ...result3 !== null && typeof result3 === "object" && typeof result3.exitCode === "number" && typeof result3.output === "string" && typeof result3.truncated === "boolean" && typeof result3.logPath === "string" ? {
      packageResult: {
        exitCode: result3.exitCode,
        output: result3.output,
        truncated: result3.truncated,
        logPath: result3.logPath,
        ...typeof result3.kind === "string" ? { kind: result3.kind } : {},
        ...typeof result3.timedOut === "boolean" ? { timedOut: result3.timedOut } : {}
      }
    } : {},
    ...strings(record3.warnings) === void 0 ? {} : { warnings: strings(record3.warnings) },
    ...strings(record3.pendingBuilds) === void 0 ? {} : { pendingBuilds: strings(record3.pendingBuilds) }
  };
}
function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}
function readJson(path) {
  try {
    return JSON.parse(readFileSync2(path, "utf8"));
  } catch {
    return void 0;
  }
}
function isDirectory(target) {
  try {
    return existsSync(target) && statSync(target).isDirectory();
  } catch {
    return false;
  }
}
function executable(command) {
  return process.platform === "win32" ? `${command}.cmd` : command;
}
var Blocked, DOWNLOAD_TIMEOUT_MS, GIT_TIMEOUT_MS, PACKAGE_TIMEOUT_MS, _apply_dec, _check_dec, _getState_dec, _a2, _init2, UpdateService;
var init_update_service = __esm({
  "src/update-service.ts"() {
    "use strict";
    init_desktop_runtime();
    init_update_sources();
    Blocked = class extends Error {
      constructor(blocked, message) {
        super(message);
        this.blocked = blocked;
        this.name = "Blocked";
      }
    };
    DOWNLOAD_TIMEOUT_MS = 12e4;
    GIT_TIMEOUT_MS = 18e4;
    PACKAGE_TIMEOUT_MS = 6e5;
    UpdateService = class extends (_a2 = TypertRemoteService2, _getState_dec = [Remote2("getState")], _check_dec = [Remote2("check")], _apply_dec = [Remote2("apply")], _a2) {
      constructor(ctx, config) {
        super(ctx, "aeUpdate");
        this.config = config;
        __runInitializers(_init2, 5, this);
        __publicField(this, "root");
        __publicField(this, "phase", "idle");
        __publicField(this, "message");
        __publicField(this, "error");
        __publicField(this, "latest");
        __publicField(this, "checkedAt");
        __publicField(this, "pendingCommits", 0);
        __publicField(this, "restartRequired", false);
        __publicField(this, "blocked");
        __publicField(this, "busy", false);
        __publicField(this, "installResult");
        __publicField(this, "pendingCheckout");
        __publicField(this, "pendingDirectory");
        __publicField(this, "pendingLoaded", false);
        __publicField(this, "pendingLoad");
        this.root = config.root ?? dirname2(dirname2(fileURLToPath(import.meta.url)));
      }
      authorize() {
        if (this.ctx.invocation?.peer.principal.kind !== "owner") {
          throw new RemoteError2("ae-update/rejected", "Only the Host owner can update this plugin", {});
        }
      }
      service(name3) {
        try {
          return this.ctx.get(name3);
        } catch {
          return void 0;
        }
      }
      profile() {
        return this.service("profileContext") ?? {};
      }
      manifestDir() {
        const resolved = this.service("pluginPackages")?.packageOf(this.config.pluginName, import.meta.url);
        return typeof resolved?.dir === "string" ? resolved.dir : this.root;
      }
      manifest() {
        return readJson(join3(this.manifestDir(), "package.json")) ?? {};
      }
      currentVersion() {
        return this.manifest().version ?? "0.0.0";
      }
      /** Version of the running Harness runtime, read without importing Host packages. */
      runtimeVersion() {
        const published = this.service("pluginPackages")?.packageOf("@deepseek-ai/dsh-app-boot", import.meta.url)?.version;
        if (typeof published === "string" && parseVersion(published) !== void 0) return published;
        const anchor = this.profile().installAnchor;
        if (typeof anchor === "string") {
          const candidate = join3(dirname2(anchor), "node_modules", "@deepseek-ai", "dsh-app-boot", "package.json");
          const version = readJson(candidate)?.version;
          if (typeof version === "string" && parseVersion(version) !== void 0) return version;
        }
        return void 0;
      }
      runtimeSupport() {
        const runtime = this.runtimeVersion();
        const compatibility = this.manifest().dsh?.compatibility;
        const verified = compatibility?.verifiedThrough;
        if (runtime === void 0 || verified === void 0) return "unknown";
        if (Array.isArray(compatibility?.verifiedRuntimes) && compatibility.verifiedRuntimes.some((version) => typeof version === "string" && parseVersion(version) !== void 0 && compareVersions(runtime, version) === 0)) return "verified";
        const order = compareVersions(runtime, verified);
        if (order === 0) return "verified";
        return order > 0 ? "untested-newer" : "untested-older";
      }
      /** The saved profile dependency value for this plugin, shown as the install origin. */
      installSpec() {
        const directory = this.profile().dir;
        if (typeof directory !== "string") return void 0;
        const manifest = readJson(join3(directory, "package.json"));
        const spec = manifest?.dependencies?.[this.config.pluginName];
        return typeof spec === "string" ? spec : void 0;
      }
      channel() {
        return existsSync(join3(this.checkoutRoot(), ".git")) ? "checkout" : "package";
      }
      checkoutRoot() {
        const spec = this.installSpec();
        if (spec !== void 0 && /^link:/i.test(spec)) {
          const profileDir = this.profile().dir;
          const path = spec.replace(/^link:/i, "");
          const expanded = path === "~" ? homedir() : /^~[\\/]/.test(path) ? join3(homedir(), path.slice(2)) : path;
          const target = profileDir === void 0 ? void 0 : resolve2(profileDir, expanded);
          if (target !== void 0 && isDirectory(target)) return target;
        }
        return this.manifestDir();
      }
      assertCheckoutIdentity(root) {
        const manifest = readJson(join3(root, "package.json"));
        if (manifest?.name !== this.config.pluginName) {
          throw new Blocked("package-identity-mismatch", `The linked checkout is not ${this.config.pluginName}; no Git update was performed.`);
        }
      }
      cacheRoot() {
        const home = this.profile().home ?? process.env.DSH_HOME ?? join3(homedir(), ".dsh");
        return join3(home, "cache", "ai-agent-engine", "updates");
      }
      outdated() {
        return this.latest !== void 0 && compareVersions(this.latest.version, this.currentVersion()) > 0 || this.pendingCommits > 0 || this.pendingCheckout !== void 0;
      }
      view() {
        const manifest = this.manifest();
        const runtimeVersion = this.runtimeVersion();
        const verifiedThrough = manifest.dsh?.compatibility?.verifiedThrough;
        const installSpec = this.installSpec();
        const settled = !["checking", "downloading", "installing", "rebuilding", "applied"].includes(this.phase);
        const outdated = this.outdated();
        const retryable = this.blocked === void 0 || ["install-failed", "install-cancelled", "build-failed", "activation-failed"].includes(this.blocked);
        return {
          pluginName: this.config.pluginName,
          currentVersion: manifest.version ?? "0.0.0",
          ...runtimeVersion === void 0 ? {} : { runtimeVersion },
          ...verifiedThrough === void 0 ? {} : { verifiedThrough },
          runtimeSupport: this.runtimeSupport(),
          channel: this.channel(),
          ...installSpec === void 0 ? {} : { installSpec },
          ...this.latest === void 0 ? {} : { latest: { ...this.latest } },
          ...this.pendingCommits === 0 ? {} : { pendingCommits: this.pendingCommits },
          ...this.pendingCheckout === void 0 ? {} : { pendingCheckout: { target: this.pendingCheckout.target, stage: this.pendingCheckout.stage } },
          ...this.installResult === void 0 ? {} : { installResult: this.installResult },
          outdated,
          canApply: outdated && retryable && !this.busy && !this.restartRequired && settled,
          ...this.blocked === void 0 ? {} : { blocked: this.blocked },
          phase: this.phase,
          ...this.message === void 0 ? {} : { message: this.message },
          ...this.error === void 0 ? {} : { error: this.error },
          restartRequired: this.restartRequired,
          ...this.checkedAt === void 0 ? {} : { checkedAt: this.checkedAt }
        };
      }
      async getState(_request = {}) {
        this.authorize();
        try {
          await this.loadPendingCheckout();
        } catch (error) {
          this.phase = "failed";
          this.blocked = error instanceof Blocked ? error.blocked : "checkout-changed";
          this.error = messageOf(error);
        }
        return this.view();
      }
      async check(_request = {}) {
        this.authorize();
        if (this.busy || this.restartRequired) return this.view();
        this.busy = true;
        this.phase = "checking";
        this.message = void 0;
        this.error = void 0;
        this.blocked = void 0;
        this.pendingCommits = 0;
        this.latest = void 0;
        try {
          await this.loadPendingCheckout();
          if (this.channel() === "checkout") await this.checkCheckout();
          else await this.fetchRelease();
          this.checkedAt = Date.now();
          this.phase = "idle";
          if (!this.outdated()) this.blocked = "no-update";
        } catch (error) {
          this.phase = "failed";
          this.blocked = error instanceof Blocked ? error.blocked : void 0;
          this.error = messageOf(error);
        } finally {
          this.busy = false;
        }
        return this.view();
      }
      async apply(_request = {}) {
        this.authorize();
        if (this.busy) return { ...this.view(), blocked: "busy", canApply: false };
        if (this.restartRequired || this.phase === "applied") return this.view();
        this.busy = true;
        let started = false;
        try {
          await this.loadPendingCheckout();
          if (!this.outdated()) {
            this.blocked = "no-update";
            return this.view();
          }
          const channel = this.channel();
          this.blocked = void 0;
          this.error = void 0;
          this.message = void 0;
          this.installResult = void 0;
          this.restartRequired = false;
          this.phase = channel === "checkout" ? "rebuilding" : "downloading";
          started = true;
          void this.run(channel).finally(() => {
            this.busy = false;
          });
          return this.view();
        } catch (error) {
          this.phase = "failed";
          this.blocked = error instanceof Blocked ? error.blocked : "checkout-changed";
          this.error = messageOf(error);
          return this.view();
        } finally {
          if (!started) this.busy = false;
        }
      }
      async fetchRelease() {
        try {
          this.latest = await fetchLatestRelease({
            feed: this.config.feed,
            pluginName: this.config.pluginName,
            userAgent: `${this.config.pluginName}/${this.currentVersion()}`
          });
        } catch (error) {
          if (error instanceof UpdateSourceError && error.problem === "no-release") this.blocked = "no-release";
          throw error;
        }
      }
      async run(channel) {
        try {
          const restartRequired = channel === "checkout" ? (await this.runCheckout(), true) : await this.runPackage();
          this.phase = "applied";
          this.blocked = void 0;
          this.message = restartRequired ? "restart-required" : "applied";
          this.restartRequired = restartRequired;
          this.checkedAt = Date.now();
        } catch (error) {
          this.phase = "failed";
          this.blocked = error instanceof Blocked ? error.blocked : void 0;
          this.error = messageOf(error);
          this.ctx.logger.warn("AI Agent Engine update failed: %s", messageOf(error));
        }
      }
      async runPackage() {
        const manager = this.service("pluginManager");
        if (manager === void 0) {
          throw new Blocked("no-plugin-manager", "The Host plugin manager is unavailable, so this runtime cannot install packages.");
        }
        if (this.latest === void 0) await this.fetchRelease();
        const release2 = this.latest;
        if (release2 === void 0) throw new Blocked("no-release", "The update channel lists no installable release.");
        if (release2.assetUrl === void 0) throw new Blocked("no-asset", "The release has no tarball install asset.");
        const fileName = releaseAssetName(this.config.pluginName, release2.version);
        if (release2.assetName !== fileName) throw new Blocked("package-identity-mismatch", "The release asset does not name this plugin and release version.");
        const directory = join3(this.cacheRoot(), release2.version);
        await mkdir2(directory, { recursive: true });
        const target = join3(directory, basename(fileName));
        this.phase = "downloading";
        this.message = "downloading";
        await this.download(release2.assetUrl, target);
        await this.verify(release2, target, fileName);
        try {
          const identity2 = await readPackageIdentity(target);
          if (identity2.name !== this.config.pluginName || identity2.version !== release2.version) {
            throw new Error(`Expected ${this.config.pluginName}@${release2.version}, received ${identity2.name}@${identity2.version}.`);
          }
        } catch (error) {
          throw new Blocked("package-identity-mismatch", messageOf(error));
        }
        this.phase = "installing";
        this.message = "installing";
        try {
          const runtimeRepaired = await ensureDesktopRuntime(this.profile());
          this.installResult = installResultOf(await manager.installBundle(target, { saveExact: true, enabled: true }));
          if (runtimeRepaired) this.installResult = {
            ...this.installResult,
            warnings: [...this.installResult.warnings ?? [], "Restored the missing Desktop runtime path using the existing local runtime."]
          };
          const result3 = this.installResult;
          if (result3.application !== "applied" && result3.application !== "restart-required") {
            const detail = result3.error?.diagnostic || result3.packageResult?.output || `Host installation outcome: ${result3.application}.`;
            const blocked = result3.error?.code === "incompatible-version" ? "incompatible-version" : result3.application === "cancelled" ? "install-cancelled" : result3.application === "overridden" ? "install-overridden" : "install-failed";
            throw new Blocked(blocked, detail);
          }
          return result3.application === "restart-required";
        } catch (error) {
          if (error instanceof DesktopRuntimeError) throw new Blocked("host-runtime-unavailable", error.message);
          if (error instanceof Blocked) throw error;
          const detail = messageOf(error);
          throw new Blocked(/incompatible-version/i.test(detail) ? "incompatible-version" : "install-failed", detail);
        }
      }
      async verify(release2, target, fileName) {
        if (release2.checksumUrl === void 0) throw new Blocked("checksum-missing", "The release has no SHA256SUMS.txt asset.");
        let document;
        try {
          document = await this.readText(release2.checksumUrl);
        } catch (error) {
          throw new Blocked("checksum-invalid", messageOf(error));
        }
        const expected = parseChecksum(document, fileName);
        if (expected === void 0) throw new Blocked("checksum-invalid", `SHA256SUMS.txt has no unique valid entry for ${fileName}.`);
        if (await sha256File(target) !== expected) {
          throw new Blocked("checksum-mismatch", `Downloaded ${fileName} does not match SHA256SUMS.txt.`);
        }
      }
      async readText(url) {
        if (url.startsWith("file:")) return readFile3(new URL(url), "utf8");
        const response = await fetch(url, {
          headers: { "user-agent": `${this.config.pluginName}/${this.currentVersion()}` },
          signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS)
        });
        if (!response.ok) throw new Error(`Checksum download failed with HTTP ${response.status}.`);
        return response.text();
      }
      async download(url, target) {
        if (url.startsWith("file:")) {
          await writeFile(target, await readFile3(new URL(url)));
          return;
        }
        const response = await fetch(url, {
          headers: { "user-agent": `${this.config.pluginName}/${this.currentVersion()}` },
          signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS)
        });
        if (!response.ok) throw new Error(`Release download failed with HTTP ${response.status}.`);
        await writeFile(target, Buffer.from(await response.arrayBuffer()));
      }
      async checkCheckout() {
        const root = this.checkoutRoot();
        if (this.pendingCheckout !== void 0) {
          await this.assertCheckoutUnchanged(this.pendingCheckout);
          return;
        }
        this.assertCheckoutIdentity(root);
        const status3 = await this.git(root, ["status", "--porcelain", "--untracked-files=no"]);
        if (status3.code !== 0) throw new Blocked("dirty-worktree", status3.stderr.trim() || "Not a usable git checkout.");
        if (status3.stdout.trim() !== "") {
          throw new Blocked("dirty-worktree", "The plugin checkout has local changes; commit or stash them first.");
        }
        const fetched = await this.git(root, ["fetch", "--tags", "--quiet", "origin"]);
        if (fetched.code !== 0) throw new Error(fetched.stderr.trim() || "git fetch failed");
        const upstream = await this.upstream(root);
        const behind = await this.git(root, ["rev-list", "--count", `HEAD..${upstream}`]);
        this.pendingCommits = Number.parseInt(behind.stdout.trim(), 10) || 0;
        const tag = await this.git(root, ["describe", "--tags", "--abbrev=0", upstream]);
        const version = tag.code === 0 ? tag.stdout.trim().replace(/^v/i, "") : this.currentVersion();
        if (parseVersion(version) === void 0) return;
        const subject = await this.git(root, ["log", "-1", "--format=%s", upstream]);
        this.latest = {
          version,
          tag: tag.code === 0 ? tag.stdout.trim() : version,
          ...subject.code === 0 && subject.stdout.trim() !== "" ? { notes: subject.stdout.trim() } : {},
          pageUrl: `https://github.com/${this.config.repository}/commits`
        };
      }
      async upstream(root) {
        const upstream = await this.git(root, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]);
        if (upstream.code !== 0) throw new Blocked("no-upstream", "The current branch has no upstream to update from.");
        return upstream.stdout.trim();
      }
      /** Share one read so a concurrent getState cannot overwrite an update in progress. */
      async loadPendingCheckout() {
        if (this.pendingLoaded || this.channel() !== "checkout") return;
        this.pendingLoad ??= this.readPendingCheckout();
        try {
          await this.pendingLoad;
        } finally {
          this.pendingLoad = void 0;
        }
      }
      /** Located inside Git metadata, including worktree-private and relative git-paths. */
      async readPendingCheckout() {
        const root = await realpath2(this.checkoutRoot());
        const location = await this.git(root, ["rev-parse", "--git-path", "ae-update"]);
        if (location.code !== 0 || location.stdout.trim() === "") return;
        this.pendingDirectory = resolve2(root, location.stdout.trim());
        const file = join3(this.pendingDirectory, "pending.json");
        if (existsSync(file)) {
          const saved = readJson(file);
          if (saved?.schemaVersion !== 1 || saved.root !== root || !/^[a-f0-9]{40,64}$/.test(saved.base) || !/^[a-f0-9]{40,64}$/.test(saved.target) || typeof saved.branch !== "string" || !["install", "build", "merge", "activate"].includes(saved.stage) || !Array.isArray(saved.activated) || saved.activated.some((item) => item !== "lib" && item !== "node_modules") || saved.promoting !== void 0 && saved.promoting !== "lib" && saved.promoting !== "node_modules") {
            throw new Blocked("checkout-changed", "The saved checkout update state is invalid; it has been preserved for inspection.");
          }
          this.pendingCheckout = saved;
        } else {
          this.assertCheckoutIdentity(root);
        }
        this.pendingLoaded = true;
      }
      async savePendingCheckout(pending) {
        const directory = this.pendingDirectory;
        if (directory === void 0) throw new Blocked("checkout-changed", "Cannot locate Git metadata for the pending update.");
        await mkdir2(directory, { recursive: true });
        const file = join3(directory, "pending.json");
        await writeFile(`${file}.tmp`, JSON.stringify(pending));
        await rename(`${file}.tmp`, file);
        this.pendingCheckout = pending;
      }
      checkoutPaths(pending) {
        const directory = join3(this.pendingDirectory, pending.target);
        return { directory, source: join3(directory, "source"), lib: join3(directory, "lib") };
      }
      async assertCheckoutUnchanged(pending) {
        const head = await this.git(pending.root, ["rev-parse", "HEAD"]);
        const branch = await this.git(pending.root, ["symbolic-ref", "-q", "HEAD"]);
        if (head.code !== 0 || branch.code !== 0 || branch.stdout.trim() !== pending.branch || head.stdout.trim() !== pending.base && head.stdout.trim() !== pending.target) {
          throw new Blocked("checkout-changed", "The checkout HEAD or branch changed during the pending update. No user changes were reset.");
        }
        const status3 = await this.git(pending.root, ["status", "--porcelain", "--untracked-files=no"]);
        const paths = this.checkoutPaths(pending);
        const promotedLib = pending.activated.includes("lib") || pending.promoting === "lib" && (!existsSync(paths.lib) || !existsSync(join3(pending.root, "lib")) && existsSync(join3(paths.directory, "previous-lib")));
        const changes = status3.stdout.split(/\r?\n/).filter((line) => line !== "");
        const untrackedLib = promotedLib ? void 0 : await this.git(pending.root, ["ls-files", "--others", "--", "lib"]);
        if (untrackedLib !== void 0 && (untrackedLib.code !== 0 || untrackedLib.stdout.trim() !== "")) {
          throw new Blocked("checkout-changed", "The lib directory has untracked files; they have been left in place.");
        }
        if (status3.code !== 0 || changes.some((line) => !promotedLib || !line.slice(3).startsWith("lib/"))) {
          throw new Blocked("checkout-changed", "The checkout has local changes during the pending update. No user changes were reset.");
        }
        this.assertCheckoutIdentity(pending.root);
        return head.stdout.trim();
      }
      async runCheckout() {
        await this.loadPendingCheckout();
        const root = await realpath2(this.checkoutRoot());
        if (this.pendingCheckout === void 0) {
          this.message = "git-fetch";
          const status3 = await this.git(root, ["status", "--porcelain", "--untracked-files=no"]);
          if (status3.code !== 0 || status3.stdout.trim() !== "") {
            throw new Blocked("dirty-worktree", status3.stderr.trim() || "The plugin checkout has local changes; commit or stash them first.");
          }
          const fetched = await this.git(root, ["fetch", "--tags", "--quiet", "origin"]);
          if (fetched.code !== 0) throw new Error(fetched.stderr.trim() || "git fetch failed");
          const upstream = await this.upstream(root);
          const head = await this.git(root, ["rev-parse", "HEAD"]);
          const target = await this.git(root, ["rev-parse", upstream]);
          const branch = await this.git(root, ["symbolic-ref", "-q", "HEAD"]);
          if (head.code !== 0 || target.code !== 0 || branch.code !== 0) throw new Blocked("checkout-changed", "Cannot pin the checkout update target.");
          if (head.stdout.trim() === target.stdout.trim()) throw new Blocked("no-update", "The checkout is already up to date.");
          const ancestor = await this.git(root, ["merge-base", "--is-ancestor", head.stdout.trim(), target.stdout.trim()]);
          if (ancestor.code !== 0) throw new Blocked("checkout-changed", "The target cannot fast-forward this checkout.");
          await this.savePendingCheckout({
            schemaVersion: 1,
            root,
            base: head.stdout.trim(),
            branch: branch.stdout.trim(),
            target: target.stdout.trim(),
            stage: "install",
            activated: []
          });
        }
        const pending = this.pendingCheckout;
        await this.assertCheckoutUnchanged(pending);
        const paths = this.checkoutPaths(pending);
        await mkdir2(paths.directory, { recursive: true });
        if (pending.stage === "install") {
          const sourceHead = existsSync(join3(paths.source, ".git")) ? await this.git(paths.source, ["rev-parse", "HEAD"]) : void 0;
          if (sourceHead?.code !== 0 || sourceHead.stdout.trim() !== pending.target) {
            await rm(paths.source, { recursive: true, force: true });
            const cloned = await this.git(root, ["clone", "--shared", "--no-checkout", "--quiet", root, paths.source]);
            if (cloned.code !== 0) throw new Blocked("install-failed", cloned.stderr.trim() || "Cannot prepare an isolated checkout.");
            const checkedOut = await this.git(paths.source, ["checkout", "--detach", "--quiet", pending.target]);
            if (checkedOut.code !== 0) throw new Blocked("install-failed", checkedOut.stderr.trim() || "Cannot check out the pinned update target.");
          }
          this.assertCheckoutIdentity(paths.source);
          this.message = "npm-install";
          const args = existsSync(join3(paths.source, "package-lock.json")) ? ["ci"] : ["install", "--package-lock=false"];
          const installed2 = await this.exec(executable("npm"), [...args, "--ignore-scripts", "--no-audit", "--no-fund"], paths.source, PACKAGE_TIMEOUT_MS, true);
          if (installed2.code !== 0) throw new Blocked("install-failed", installed2.stderr.trim() || installed2.stdout.trim() || "npm install failed");
          await mkdir2(join3(paths.source, "node_modules"), { recursive: true });
          await this.savePendingCheckout({ ...pending, stage: "build" });
        }
        let active = this.pendingCheckout;
        if (active.stage === "build") {
          this.message = "building";
          await rm(paths.lib, { recursive: true, force: true });
          const built = await this.exec(process.execPath, ["tools/build.mjs"], paths.source, PACKAGE_TIMEOUT_MS, false, { AE_BUILD_OUTDIR: paths.lib, npm_config_ignore_scripts: "true" });
          const required = ["index.js", "engineering.js", "client.js", "index.d.ts", "engineering.d.ts", "client.d.ts"];
          if (built.code !== 0 || required.some((file) => !existsSync(join3(paths.lib, file)) || !statSync(join3(paths.lib, file)).isFile())) {
            throw new Blocked("build-failed", built.stderr.trim() || built.stdout.trim() || "The build did not produce a complete staged plugin.");
          }
          await this.savePendingCheckout({ ...active, stage: "merge" });
        }
        active = this.pendingCheckout;
        if (active.stage === "merge") {
          const head = await this.assertCheckoutUnchanged(active);
          if (head !== active.target) {
            this.message = "git-merge";
            const merged = await this.git(root, ["merge", "--ff-only", active.target]);
            if (merged.code !== 0) throw new Blocked("checkout-changed", merged.stderr.trim() || merged.stdout.trim() || "git merge --ff-only failed");
          }
          await this.savePendingCheckout({ ...active, stage: "activate" });
        }
        await this.activateCheckout(this.pendingCheckout);
        this.pendingCommits = 0;
      }
      /** Swap whole dependency/output trees; backups retain every preexisting file. */
      async activateCheckout(pending) {
        const paths = this.checkoutPaths(pending);
        const stage = (artifact) => artifact === "lib" ? paths.lib : join3(paths.source, "node_modules");
        const live = (artifact) => join3(pending.root, artifact);
        const backup = (artifact) => join3(paths.directory, `previous-${artifact}`);
        let active = pending;
        try {
          const head = await this.assertCheckoutUnchanged(active);
          if (head !== active.target) throw new Error("The checkout no longer points to the pending target.");
          for (const artifact of ["node_modules", "lib"]) {
            if (active.activated.includes(artifact)) {
              if (!isDirectory(live(artifact))) throw new Error(`The activated ${artifact} directory is missing.`);
              continue;
            }
            if (active.promoting !== void 0 && active.promoting !== artifact) throw new Error("An inconsistent activation step was preserved for inspection.");
            const resuming = active.promoting === artifact;
            active = { ...active, promoting: artifact };
            await this.savePendingCheckout(active);
            if (existsSync(stage(artifact))) {
              if (existsSync(live(artifact))) {
                if (existsSync(backup(artifact))) throw new Error(`Both current and backup ${artifact} exist; refusing to overwrite either.`);
                await rename(live(artifact), backup(artifact));
              }
              await rename(stage(artifact), live(artifact));
            } else if (!resuming || !isDirectory(live(artifact))) {
              throw new Error(`The staged ${artifact} directory is missing.`);
            }
            active = { ...active, activated: [...active.activated, artifact], promoting: void 0 };
            await this.savePendingCheckout(active);
          }
          await unlink(join3(this.pendingDirectory, "pending.json"));
          this.pendingCheckout = void 0;
        } catch (error) {
          const diagnostics = [messageOf(error)];
          for (const artifact of ["lib", "node_modules"]) {
            if (!active.activated.includes(artifact) && active.promoting !== artifact) continue;
            try {
              if (!existsSync(stage(artifact)) && existsSync(live(artifact))) await rename(live(artifact), stage(artifact));
              if (existsSync(backup(artifact)) && !existsSync(live(artifact))) await rename(backup(artifact), live(artifact));
              active = { ...active, activated: active.activated.filter((item) => item !== artifact), promoting: active.promoting === artifact ? void 0 : active.promoting };
              await this.savePendingCheckout(active);
            } catch (rollbackError) {
              diagnostics.push(`Restoring ${artifact}: ${messageOf(rollbackError)}`);
            }
          }
          throw new Blocked(error instanceof Blocked ? error.blocked : "activation-failed", diagnostics.join("\n"));
        }
      }
      git(root, args) {
        return this.exec("git", args, root, GIT_TIMEOUT_MS);
      }
      exec(file, args, cwd, timeoutMs, shell = false, environment = {}) {
        return new Promise((resolve5) => {
          execFile(file, args, {
            cwd,
            timeout: timeoutMs,
            shell,
            windowsHide: true,
            maxBuffer: 8 * 1024 * 1024,
            encoding: "utf8",
            env: {
              ...process.env,
              ...environment,
              GIT_TERMINAL_PROMPT: "0",
              GCM_INTERACTIVE: "never",
              GIT_ASKPASS: "echo",
              SSH_ASKPASS: "echo",
              GIT_OPTIONAL_LOCKS: "0"
            }
          }, (error, stdout, stderr) => {
            const code = error === null ? 0 : typeof error.code === "number" ? error.code : 1;
            resolve5({ code, stdout: String(stdout ?? ""), stderr: String(stderr ?? "") });
          });
        });
      }
    };
    _init2 = __decoratorStart(_a2);
    __decorateElement(_init2, 1, "getState", _getState_dec, UpdateService);
    __decorateElement(_init2, 1, "check", _check_dec, UpdateService);
    __decorateElement(_init2, 1, "apply", _apply_dec, UpdateService);
    __decoratorMetadata(_init2, UpdateService);
    __publicField(UpdateService, "inject", ["typert"]);
  }
});

// src/role-catalog.ts
function isValidRoleId(id) {
  return typeof id === "string" && ROLE_ID.test(id) && !RESERVED.has(id);
}
function isNonEmptyString(value) {
  return typeof value === "string" && value.length > 0;
}
function routeField(row, name3, pattern, warn) {
  if (!(name3 in row)) return void 0;
  const value = row[name3];
  if (value === "") return "";
  if (typeof value !== "string" || !pattern.test(value)) {
    warn("Ignoring invalid %s on role overlay entry %o", name3, row.id);
    return false;
  }
  return value;
}
function selectionProblem(role) {
  if (!role) return void 0;
  if (role.model !== void 0 && role.provider === void 0) return "a model requires a provider";
  if (role.reasoning !== void 0 && role.model === void 0) return "a reasoning effort requires a model";
  return void 0;
}
function selectionProblemOfOverlay(base, entry) {
  const pick = (value, inherited) => value === void 0 ? inherited : value === "" ? void 0 : value;
  return selectionProblem({
    id: entry.id,
    provider: pick(entry.provider, base?.provider),
    model: pick(entry.model, base?.model),
    reasoning: pick(entry.reasoning, base?.reasoning)
  });
}
function normalizeOverlayEntry(raw, warn) {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    warn("Ignoring non-object role overlay entry");
    return void 0;
  }
  const row = raw;
  if (!isValidRoleId(row.id)) {
    warn("Ignoring role overlay entry with invalid id: %o", row.id);
    return void 0;
  }
  const entry = { id: row.id };
  if ("skill" in row) {
    if (row.skill !== void 0 && !isNonEmptyString(row.skill)) {
      warn("Ignoring invalid skill on role overlay entry %s", row.id);
      return void 0;
    }
    if (isNonEmptyString(row.skill)) Object.assign(entry, { skill: row.skill });
  }
  if ("responsibility" in row) {
    if (row.responsibility !== void 0 && typeof row.responsibility !== "string") {
      warn("Ignoring invalid responsibility on role overlay entry %s", row.id);
      return void 0;
    }
    if (typeof row.responsibility === "string") Object.assign(entry, { responsibility: row.responsibility });
  }
  const provider = routeField(row, "provider", ROUTE_TOKEN, warn);
  if (provider === false) return void 0;
  if (provider !== void 0) Object.assign(entry, { provider });
  const model = routeField(row, "model", ROUTE_TOKEN, warn);
  if (model === false) return void 0;
  if (model !== void 0) Object.assign(entry, { model });
  const reasoning = routeField(row, "reasoning", REASONING_TOKEN, warn);
  if (reasoning === false) return void 0;
  if (reasoning !== void 0) Object.assign(entry, { reasoning });
  return entry;
}
function mergeRoleCatalog(builtin, overlay) {
  const byId = /* @__PURE__ */ new Map();
  const order = [];
  for (const role of builtin) {
    byId.set(role.id, { ...role });
    order.push(role.id);
  }
  for (const entry of overlay) {
    const current = byId.get(entry.id);
    if (current) {
      const selection2 = mergeSelection(current, entry);
      byId.set(entry.id, {
        id: current.id,
        skill: entry.skill !== void 0 ? entry.skill : current.skill,
        responsibility: entry.responsibility !== void 0 ? entry.responsibility : current.responsibility,
        ...selection2
      });
      continue;
    }
    const selection = mergeSelection({ id: entry.id }, entry);
    byId.set(entry.id, {
      id: entry.id,
      skill: entry.skill,
      responsibility: entry.responsibility ?? "",
      ...selection
    });
    order.push(entry.id);
  }
  return order.map((id) => ({ ...byId.get(id) }));
}
function mergeSelection(base, entry) {
  const merged = {
    provider: entry.provider === void 0 ? base.provider : entry.provider === "" ? void 0 : entry.provider,
    model: entry.model === void 0 ? base.model : entry.model === "" ? void 0 : entry.model,
    reasoning: entry.reasoning === void 0 ? base.reasoning : entry.reasoning === "" ? void 0 : entry.reasoning
  };
  return selectionProblem({ id: base.id, ...merged }) ? {} : merged;
}
function parseRolesFile(text2, warn) {
  let parsed;
  try {
    parsed = JSON.parse(text2);
  } catch {
    warn("Role overlay JSON is corrupt; using builtin roles");
    return void 0;
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    warn("Role overlay root must be an object; using builtin roles");
    return void 0;
  }
  const document = parsed;
  if (document.version !== 1) {
    warn("Role overlay version is unsupported (%o); using builtin roles", document.version);
    return void 0;
  }
  if (!Array.isArray(document.roles)) {
    warn("Role overlay roles must be an array; using builtin roles");
    return void 0;
  }
  const roles = [];
  for (const row of document.roles) {
    const entry = normalizeOverlayEntry(row, warn);
    if (!entry) continue;
    const problem = selectionProblemOfOverlay(BUILTIN_ROLES.find((role) => role.id === entry.id), entry);
    if (problem) {
      warn("Ignoring role overlay entry %s: %s", entry.id, problem);
      continue;
    }
    roles.push(entry);
  }
  return roles;
}
function formatRoleIds(roles) {
  const ids = roles.map((role) => role.id);
  if (ids.length === 0) return "(none configured)";
  if (ids.length === 1) return ids[0];
  if (ids.length === 2) return `${ids[0]} or ${ids[1]}`;
  return `${ids.slice(0, -1).join(", ")}, or ${ids.at(-1)}`;
}
function formatRoleTable(roles) {
  const rows = roles.map((role) => `| ${role.id} | ${role.skill ?? "\u2014"} | ${formatRoleSelection(role)} | ${role.responsibility ?? ""} |`);
  return ["| Role | Skill | Model / Reasoning | Responsibility |", "| --- | --- | --- | --- |", ...rows].join("\n");
}
function formatRoleSelection(role) {
  if (role.model === void 0) return "inherit session model";
  const route = role.provider === void 0 ? role.model : `${role.provider}/${role.model}`;
  return role.reasoning === void 0 ? route : `${route} (reasoning: ${role.reasoning})`;
}
function renderLeadPolicy(template, roles) {
  return template.replaceAll("{{ROLE_IDS}}", formatRoleIds(roles)).replaceAll("{{ROLE_TABLE}}", formatRoleTable(roles));
}
function validateRolesFile(raw) {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new RoleOverlayValidationError("Role overlay root must be an object");
  }
  const document = raw;
  if (document.version !== 1) {
    throw new RoleOverlayValidationError(`Role overlay version is unsupported (${String(document.version)})`);
  }
  if (!Array.isArray(document.roles)) {
    throw new RoleOverlayValidationError("Role overlay roles must be an array");
  }
  const roles = [];
  const seen = /* @__PURE__ */ new Set();
  const problems = [];
  for (const [index, row] of document.roles.entries()) {
    const warnings = [];
    const entry = normalizeOverlayEntry(row, (message) => {
      warnings.push(message);
    });
    if (!entry) {
      problems.push(`roles[${index}]: ${warnings[0] ?? "invalid entry"}`);
      continue;
    }
    if (seen.has(entry.id)) {
      problems.push(`roles[${index}]: duplicate id ${entry.id}`);
      continue;
    }
    const problem = selectionProblemOfOverlay(BUILTIN_ROLES.find((role) => role.id === entry.id), entry);
    if (problem) {
      problems.push(`roles[${index}]: ${problem}`);
      continue;
    }
    seen.add(entry.id);
    roles.push(entry);
  }
  if (problems.length > 0) {
    throw new RoleOverlayValidationError(`Role overlay rejected: ${problems.join("; ")}`);
  }
  return { version: 1, roles };
}
var BUILTIN_ROLES, ROLE_ID, ROUTE_TOKEN, REASONING_TOKEN, RESERVED, RoleOverlayValidationError;
var init_role_catalog = __esm({
  "src/role-catalog.ts"() {
    "use strict";
    BUILTIN_ROLES = [
      { id: "requirements", skill: "ae-grill", responsibility: "Resolve decisions that materially affect acceptance." },
      { id: "prototype", skill: "ae-spec", responsibility: "Turn requirements into reviewable prototypes using available Host surfaces, with revision-based offline delivery when needed." },
      { id: "frontend", skill: "ae-frontend", responsibility: "Implement accessible UI and all relevant interaction states." },
      { id: "backend", skill: "ae-backend", responsibility: "Implement compatible services, authorization and persistence." },
      { id: "unit-test", skill: "ae-unit-test", responsibility: "Exercise meaningful isolated behavior and regressions." },
      { id: "integration-test", skill: "ae-integration-test", responsibility: "Verify real cross-module contracts in isolation." },
      { id: "browser-test", skill: "ae-e2e-test", responsibility: "Verify requested user journeys with browser evidence." },
      { id: "e2e-engineer", skill: "ae-e2e-suite", responsibility: "Maintain suite infrastructure and CI when requested." }
    ];
    ROLE_ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
    ROUTE_TOKEN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
    REASONING_TOKEN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/;
    RESERVED = /* @__PURE__ */ new Set(["lead"]);
    RoleOverlayValidationError = class extends Error {
      code = "ae-roles/invalid-overlay";
      constructor(message) {
        super(message);
        this.name = "RoleOverlayValidationError";
      }
    };
  }
});

// src/role-catalog-io.ts
import { mkdir as mkdir3, readFile as readFile4, rename as rename2, unlink as unlink2, writeFile as writeFile2 } from "node:fs/promises";
import { dirname as dirname3, join as join4 } from "node:path";
function resolveRolesFilePath(rolesPath) {
  const explicit = rolesPath?.trim();
  if (explicit) return explicit;
  const home = process.env.DSH_HOME?.trim();
  if (!home) return void 0;
  return join4(home, "ai-agent-engine", "roles.json");
}
async function readOverlayDocument(path, warn = () => void 0) {
  let text2;
  try {
    text2 = await readFile4(path, "utf8");
  } catch (error) {
    const code = error.code;
    if (code === "ENOENT") return void 0;
    warn("Failed to read role overlay at %s (%s); refusing editor load", path, code ?? "error");
    throw error;
  }
  try {
    return validateRolesFile(JSON.parse(text2));
  } catch (error) {
    const failure = error instanceof SyntaxError ? new RoleOverlayValidationError("Role overlay JSON is corrupt") : error;
    warn(
      "Invalid role overlay at %s (%s); refusing editor load",
      path,
      failure instanceof Error ? failure.message : failure
    );
    throw failure;
  }
}
async function writeRolesFile(path, raw) {
  const document = validateRolesFile(raw);
  const directory = dirname3(path);
  await mkdir3(directory, { recursive: true, mode: 448 });
  const temporary = `${path}.${process.pid}.${Date.now()}.tmp`;
  const payload = `${JSON.stringify({ version: 1, roles: document.roles }, null, 2)}
`;
  try {
    await writeFile2(temporary, payload, { mode: 384, flag: "wx" });
    await rename2(temporary, path);
  } catch (error) {
    try {
      await unlink2(temporary);
    } catch {
    }
    throw error;
  }
  return document;
}
async function deleteRolesFile(path) {
  try {
    await unlink2(path);
  } catch (error) {
    const code = error.code;
    if (code === "ENOENT") return;
    throw error;
  }
}
async function resolveRoleCatalog(options) {
  const warn = options.warn ?? (() => void 0);
  const builtin = BUILTIN_ROLES.map((role) => ({ ...role }));
  if (!options.enabled) return { roles: builtin, source: "builtin" };
  const path = resolveRolesFilePath(options.path);
  if (!path) return { roles: builtin, source: "builtin" };
  let text2;
  try {
    text2 = await readFile4(path, "utf8");
  } catch (error) {
    const code = error.code;
    if (code === "ENOENT") return { roles: builtin, source: "builtin", path };
    warn("Failed to read role overlay at %s (%s); using builtin roles", path, code ?? "error");
    return { roles: builtin, source: "builtin", path };
  }
  const overlay = parseRolesFile(text2, warn);
  if (!overlay) return { roles: builtin, source: "builtin", path };
  return { roles: mergeRoleCatalog(builtin, overlay), source: "merged", path };
}
var init_role_catalog_io = __esm({
  "src/role-catalog-io.ts"() {
    "use strict";
    init_role_catalog();
  }
});

// src/roles-service.ts
var roles_service_exports = {};
__export(roles_service_exports, {
  RoleCatalogService: () => RoleCatalogService
});
import { Remote as Remote3, RemoteError as RemoteError3, TypertRemoteService as TypertRemoteService3 } from "@deepseek-ai/dsh-typert-protocol";
function reject(message, code = "ae-roles/rejected") {
  throw new RemoteError3(code, message, {});
}
var _restoreDefaults_dec, _putOverlay_dec, _getOverlay_dec, _getCatalog_dec, _a3, _init3, RoleCatalogService;
var init_roles_service = __esm({
  "src/roles-service.ts"() {
    "use strict";
    init_role_catalog();
    init_role_catalog_io();
    RoleCatalogService = class extends (_a3 = TypertRemoteService3, _getCatalog_dec = [Remote3("getCatalog")], _getOverlay_dec = [Remote3("getOverlay")], _putOverlay_dec = [Remote3("putOverlay")], _restoreDefaults_dec = [Remote3("restoreDefaults")], _a3) {
      constructor(ctx, config) {
        super(ctx, "aeRoles");
        this.config = config;
        __runInitializers(_init3, 5, this);
      }
      authorize() {
        if (this.ctx.invocation?.peer.principal.kind !== "owner") {
          reject("Only the Host owner can manage engineering roles");
        }
      }
      resolvePath() {
        const path = resolveRolesFilePath(this.config.rolesPath);
        if (!path) reject("Role overlay path is unavailable (set DSH_HOME or rolesPath)", "ae-roles/path-unavailable");
        return path;
      }
      warn(message, ...args) {
        this.ctx.logger.warn(message, ...args);
      }
      async emitUpdated() {
        this.ctx.emit("ai-agent-engine/roles-updated");
      }
      async getCatalog(_request = {}) {
        this.authorize();
        const enabled = this.config.enabled();
        const catalog = await resolveRoleCatalog({
          enabled,
          path: this.config.rolesPath,
          warn: (message, ...args) => this.warn(message, ...args)
        });
        return {
          roles: catalog.roles.map((role) => ({ ...role })),
          source: catalog.source,
          path: catalog.path,
          enabled
        };
      }
      async getOverlay(_request = {}) {
        this.authorize();
        const path = resolveRolesFilePath(this.config.rolesPath);
        if (!path) return { version: 1, roles: [], exists: false };
        let document;
        try {
          document = await readOverlayDocument(path, (message, ...args) => this.warn(message, ...args));
        } catch (error) {
          if (error instanceof RoleOverlayValidationError) reject(error.message, "ae-roles/invalid-overlay");
          const code = error.code;
          reject(`Could not read role overlay${typeof code === "string" ? ` (${code})` : ""}. Existing configuration was not changed; retry loading.`);
        }
        if (!document) return { version: 1, roles: [], path, exists: false };
        return { version: 1, roles: document.roles.map((role) => ({ ...role })), path, exists: true };
      }
      async putOverlay(request) {
        this.authorize();
        const path = this.resolvePath();
        let written;
        try {
          written = await writeRolesFile(path, request);
        } catch (error) {
          if (error instanceof RoleOverlayValidationError) {
            reject(error.message, "ae-roles/invalid-overlay");
          }
          throw error;
        }
        const roles = mergeRoleCatalog(BUILTIN_ROLES, written.roles).map((role) => ({ ...role }));
        await this.emitUpdated();
        return {
          path,
          roles,
          source: "merged"
        };
      }
      async restoreDefaults(_request = {}) {
        this.authorize();
        const path = resolveRolesFilePath(this.config.rolesPath);
        if (path) await deleteRolesFile(path);
        await this.emitUpdated();
        return {
          restored: true,
          path,
          roles: BUILTIN_ROLES.map((role) => ({ ...role }))
        };
      }
    };
    _init3 = __decoratorStart(_a3);
    __decorateElement(_init3, 1, "getCatalog", _getCatalog_dec, RoleCatalogService);
    __decorateElement(_init3, 1, "getOverlay", _getOverlay_dec, RoleCatalogService);
    __decorateElement(_init3, 1, "putOverlay", _putOverlay_dec, RoleCatalogService);
    __decorateElement(_init3, 1, "restoreDefaults", _restoreDefaults_dec, RoleCatalogService);
    __decoratorMetadata(_init3, RoleCatalogService);
    __publicField(RoleCatalogService, "inject", ["typert"]);
  }
});

// src/browser-config.ts
import { mkdir as mkdir4, readFile as readFile5, rename as rename3, unlink as unlink3, writeFile as writeFile3 } from "node:fs/promises";
import { dirname as dirname4, join as join5 } from "node:path";
function record(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return void 0;
  return value;
}
function validateBrowserConfig(raw) {
  const value = record(raw);
  if (!value) throw new BrowserConfigError("Browser configuration must be a JSON object");
  if (value.version !== 1) throw new BrowserConfigError("Browser configuration version must be 1");
  const provider = value.provider ?? DEFAULT_BROWSER_CONFIG.provider;
  if (!PROVIDERS.includes(provider)) throw new BrowserConfigError("Invalid browser provider");
  const obscuraSource = value.obscuraSource ?? DEFAULT_BROWSER_CONFIG.obscuraSource;
  if (!SOURCES.includes(obscuraSource)) throw new BrowserConfigError("Invalid Obscura source");
  const obscuraPath = value.obscuraPath ?? "";
  if (typeof obscuraPath !== "string" || obscuraPath.length > 4096) {
    throw new BrowserConfigError("Invalid Obscura path");
  }
  const flag = (name3, fallback) => {
    const item = value[name3];
    if (item === void 0) return fallback;
    if (typeof item !== "boolean") throw new BrowserConfigError(`Invalid ${name3} flag`);
    return item;
  };
  return {
    version: 1,
    provider,
    obscuraSource,
    obscuraPath: obscuraPath.trim(),
    allowPrivateNetwork: flag("allowPrivateNetwork", DEFAULT_BROWSER_CONFIG.allowPrivateNetwork),
    mcpEnabled: flag("mcpEnabled", DEFAULT_BROWSER_CONFIG.mcpEnabled),
    autoUpdateBundled: flag("autoUpdateBundled", DEFAULT_BROWSER_CONFIG.autoUpdateBundled)
  };
}
function resolveBrowserConfigPath(home) {
  const root = home?.trim() || process.env.DSH_HOME?.trim();
  if (!root) return void 0;
  return join5(root, "ai-agent-engine", "browser.json");
}
async function readBrowserConfig(path, warn = () => void 0) {
  if (!path) return { config: { ...DEFAULT_BROWSER_CONFIG }, exists: false };
  let text2;
  try {
    text2 = await readFile5(path, "utf8");
  } catch (error) {
    const code = error.code;
    if (code === "ENOENT") return { config: { ...DEFAULT_BROWSER_CONFIG }, exists: false, path };
    warn("Failed to read browser overlay at %s (%s); refusing editor load", path, code ?? "error");
    throw error;
  }
  try {
    return { config: validateBrowserConfig(JSON.parse(text2)), exists: true, path };
  } catch (error) {
    warn(
      "Invalid browser overlay at %s (%s); refusing editor load",
      path,
      error instanceof Error ? error.message : error
    );
    throw error;
  }
}
async function writeBrowserConfig(path, raw) {
  const config = validateBrowserConfig(raw);
  await mkdir4(dirname4(path), { recursive: true, mode: 448 });
  const temporary = `${path}.${process.pid}.${Date.now()}.tmp`;
  const payload = `${JSON.stringify(config, null, 2)}
`;
  try {
    await writeFile3(temporary, payload, { mode: 384, flag: "wx" });
    await rename3(temporary, path);
  } catch (error) {
    try {
      await unlink3(temporary);
    } catch {
    }
    throw error;
  }
  return config;
}
var DEFAULT_BROWSER_CONFIG, BrowserConfigError, PROVIDERS, SOURCES;
var init_browser_config = __esm({
  "src/browser-config.ts"() {
    "use strict";
    DEFAULT_BROWSER_CONFIG = {
      version: 1,
      provider: "auto",
      obscuraSource: "auto",
      obscuraPath: "",
      allowPrivateNetwork: true,
      mcpEnabled: true,
      autoUpdateBundled: true
    };
    BrowserConfigError = class extends Error {
    };
    PROVIDERS = ["auto", "obscura", "slipwing", "playwright"];
    SOURCES = ["auto", "user", "bundled"];
  }
});

// src/browser-resolve.ts
import { execFile as execFile2 } from "node:child_process";
import { lstat as lstat2 } from "node:fs/promises";
import { delimiter, join as join6 } from "node:path";
import { promisify } from "node:util";
function obscuraBinaryName(platform = process.platform) {
  return platform === "win32" ? "obscura.exe" : "obscura";
}
function managedObscuraPath(home, version, platform = process.platform) {
  return join6(home, "ai-agent-engine", "browser", "obscura", version, `${platform}-${process.arch}`, obscuraBinaryName(platform));
}
function parseObscuraVersion(output) {
  const match = /\b(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\b/.exec(output);
  return match?.[1];
}
async function isFile(path) {
  try {
    return (await lstat2(path)).isFile();
  } catch {
    return false;
  }
}
async function defaultProbe(path) {
  try {
    const { stdout, stderr } = await run(path, ["--version"], {
      encoding: "utf8",
      timeout: 5e3,
      windowsHide: true,
      maxBuffer: 1024 * 1024
    });
    return parseObscuraVersion(`${stdout}
${stderr}`);
  } catch {
    return void 0;
  }
}
function pathCandidates(platform, pathEnv) {
  const names = platform === "win32" ? ["obscura.exe", "obscura"] : ["obscura"];
  return pathEnv.split(platform === "win32" ? ";" : delimiter).map((entry) => entry.trim().replace(/^"(.*)"$/, "$1")).filter(Boolean).flatMap((entry) => names.map((name3) => join6(entry, name3)));
}
async function probeCandidate(path, source, probe, minimum) {
  if (!await isFile(path)) return { path, source, state: "missing" };
  const version = await probe(path);
  if (!version || !parseVersion(version)) return { path, source, state: "invalid" };
  if (compareVersions(version, minimum) < 0) return { path, source, state: "outdated", version };
  return { path, source, state: "ready", version };
}
async function resolveObscura(options) {
  const platform = options.platform ?? process.platform;
  const env = options.env ?? process.env;
  const probe = options.probe ?? defaultProbe;
  const minimum = options.minimumVersion ?? MINIMUM_OBSCURA_VERSION;
  const checked = [];
  const explicit = options.obscuraPath?.trim();
  if (explicit) {
    const result3 = await probeCandidate(explicit, "configured", probe, minimum);
    checked.push(result3);
    if (result3.state === "ready") return { state: "ready", binary: { path: result3.path, version: result3.version, source: "configured" }, checked };
    const error = result3.state === "missing" ? "Configured Obscura path does not exist" : result3.state === "outdated" ? `Configured Obscura is older than ${minimum}` : "Configured Obscura did not report a valid version";
    return { state: "configured-invalid", error, checked };
  }
  if (options.obscuraSource !== "bundled") {
    const envPath = env.AE_OBSCURA_BIN?.trim();
    if (envPath) {
      const result3 = await probeCandidate(envPath, "env", probe, minimum);
      checked.push(result3);
      if (result3.state === "ready") return { state: "ready", binary: { path: result3.path, version: result3.version, source: "env" }, checked };
    }
    for (const candidate of pathCandidates(platform, options.pathEnv ?? env.PATH ?? "")) {
      const result3 = await probeCandidate(candidate, "path", probe, minimum);
      checked.push(result3);
      if (result3.state === "ready") return { state: "ready", binary: { path: result3.path, version: result3.version, source: "path" }, checked };
    }
  }
  if (options.obscuraSource !== "user" && options.managed) {
    const result3 = await probeCandidate(options.managed.path, "bundled", probe, minimum);
    checked.push(result3);
    if (result3.state === "ready") return { state: "ready", binary: { path: result3.path, version: result3.version, source: "bundled" }, checked };
  }
  const outdated = checked.find((item) => item.state === "outdated");
  if (outdated) {
    return { state: "outdated", error: `Obscura ${outdated.version ?? "unknown"} is older than ${minimum}`, checked };
  }
  const invalid = checked.find((item) => item.state === "invalid");
  if (invalid) return { state: "invalid", error: "Obscura did not report a valid version", checked };
  return { state: "missing", checked };
}
var run, MINIMUM_OBSCURA_VERSION;
var init_browser_resolve = __esm({
  "src/browser-resolve.ts"() {
    "use strict";
    init_update_sources();
    run = promisify(execFile2);
    MINIMUM_OBSCURA_VERSION = "0.2.6";
  }
});

// src/browser-install.ts
import { execFile as execFile3 } from "node:child_process";
import { createHash as createHash2 } from "node:crypto";
import { createReadStream as createReadStream2 } from "node:fs";
import { lstat as lstat3, mkdir as mkdir5, readFile as readFile6, readdir, rename as rename4, rm as rm2, stat as stat2, writeFile as writeFile4 } from "node:fs/promises";
import { dirname as dirname5, join as join7 } from "node:path";
import { fileURLToPath as fileURLToPath2 } from "node:url";
import { promisify as promisify2 } from "node:util";
function manifestPath(root) {
  return join7(root, "assets", "obscura", "manifest.json");
}
function binaryName(platform) {
  return platform === "win32" ? "obscura.exe" : "obscura";
}
function isSafeEntry(name3) {
  const normalized = name3.replaceAll("\\", "/");
  if (!normalized || normalized.startsWith("/") || /^[A-Za-z]:/.test(normalized)) return false;
  return !normalized.split("/").some((part) => part === "..");
}
function record2(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return void 0;
  return value;
}
async function readBundledManifest(packageRoot = DEFAULT_OBSCURA_PACKAGE_ROOT) {
  let raw;
  try {
    raw = JSON.parse(await readFile6(manifestPath(packageRoot), "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return void 0;
    throw error;
  }
  const value = record2(raw);
  if (!value || value.schemaVersion !== 1 || value.platform !== PLATFORM) throw new Error("Invalid bundled Obscura manifest");
  for (const key of ["version", "asset", "sha256", "source", "license"]) {
    if (typeof value[key] !== "string" || !value[key]) throw new Error(`Invalid bundled Obscura manifest: ${key}`);
  }
  if (parseVersion(value.version) === void 0) throw new Error("Invalid bundled Obscura version");
  if (typeof value.size !== "number" || !Number.isSafeInteger(value.size) || value.size <= 0) {
    throw new Error("Invalid bundled Obscura size");
  }
  if (!/^[a-f0-9]{64}$/i.test(value.sha256)) throw new Error("Invalid bundled Obscura checksum");
  if (!/^[a-z0-9._-]+\.zip$/i.test(value.asset)) throw new Error("Invalid bundled Obscura asset name");
  return value;
}
async function sha256File2(path) {
  const hash = createHash2("sha256");
  await new Promise((resolvePromise, reject4) => {
    const stream = createReadStream2(path);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("error", reject4);
    stream.on("end", () => resolvePromise());
  });
  return hash.digest("hex");
}
async function verifyBundledAsset(manifest, packageRoot = DEFAULT_OBSCURA_PACKAGE_ROOT) {
  const zip = join7(packageRoot, "assets", "obscura", manifest.asset);
  const info = await stat2(zip).catch(() => void 0);
  if (!info || !info.isFile()) throw new Error("Bundled Obscura archive is missing");
  if (info.size !== manifest.size) throw new Error("Bundled Obscura archive size does not match the manifest");
  const digest = await sha256File2(zip);
  if (digest.toLowerCase() !== manifest.sha256.toLowerCase()) throw new Error("Bundled Obscura archive checksum does not match");
  return zip;
}
async function listZipEntries(zip) {
  const { stdout } = await run2("tar", ["-tf", zip], { encoding: "utf8", timeout: 3e4, windowsHide: true, maxBuffer: 8 * 1024 * 1024 });
  return stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}
async function extractZip(zip, target) {
  try {
    await run2("tar", ["-xf", zip, "-C", target], { timeout: 12e4, windowsHide: true });
  } catch {
    if (process.platform !== "win32") throw new Error("Could not extract the Obscura archive");
    await run2("powershell.exe", [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      `Expand-Archive -LiteralPath '${zip.replaceAll("'", "''")}' -DestinationPath '${target.replaceAll("'", "''")}' -Force`
    ], { timeout: 12e4, windowsHide: true });
  }
}
async function defaultProbe2(path) {
  try {
    const { stdout, stderr } = await run2(path, ["--version"], { encoding: "utf8", timeout: 5e3, windowsHide: true });
    return /\b(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\b/.exec(`${stdout}
${stderr}`)?.[1];
  } catch {
    return void 0;
  }
}
async function installedBundledObscura(home, platform = process.platform) {
  const root = join7(home, "ai-agent-engine", "browser", "obscura");
  let versions;
  try {
    versions = (await readdir(root, { withFileTypes: true })).filter((entry) => entry.isDirectory() && parseVersion(entry.name)).map((entry) => entry.name);
  } catch {
    return void 0;
  }
  for (const version of versions.sort((a, b) => compareVersions(b, a))) {
    const path = join7(root, version, PLATFORM);
    try {
      const manifest = JSON.parse(await readFile6(join7(path, "manifest.json"), "utf8"));
      const binary = join7(path, binaryName(platform));
      const info = await lstat3(binary);
      if (!info.isFile() || manifest.version !== version) continue;
      return { version, path, binary, manifest };
    } catch {
    }
  }
  return void 0;
}
async function installBundledObscura(options) {
  const platform = options.platform ?? process.platform;
  const arch = options.arch ?? process.arch;
  if (platform !== "win32" || arch !== "x64") throw new Error("The bundled Obscura archive supports Windows x64 only");
  const packageRoot = options.packageRoot ?? DEFAULT_OBSCURA_PACKAGE_ROOT;
  const manifest = options.manifest ?? await readBundledManifest(packageRoot);
  if (!manifest) throw new Error("Bundled Obscura manifest is missing");
  const zip = await verifyBundledAsset(manifest, packageRoot);
  const entries = await (options.listEntries ?? listZipEntries)(zip);
  if (!entries.length || entries.some((entry) => !isSafeEntry(entry))) throw new Error("Bundled Obscura archive contains unsafe paths");
  const target = join7(options.home, "ai-agent-engine", "browser", "obscura", manifest.version, PLATFORM);
  const existing = await readFile6(join7(target, "manifest.json"), "utf8").then(JSON.parse, () => void 0);
  const probe = options.probe ?? defaultProbe2;
  if (existing?.version === manifest.version && existing.sha256 === manifest.sha256) {
    const version = await probe(join7(target, binaryName(platform)));
    if (version === manifest.version) {
      return { version: manifest.version, path: target, binary: join7(target, binaryName(platform)), manifest: existing };
    }
  }
  const parent = dirname5(target);
  await mkdir5(parent, { recursive: true, mode: 448 });
  const temporary = `${target}.tmp-${process.pid}-${Date.now()}`;
  await rm2(temporary, { recursive: true, force: true });
  await mkdir5(temporary, { recursive: true });
  try {
    await (options.extract ?? extractZip)(zip, temporary);
    const binary = join7(temporary, binaryName(platform));
    const version = await probe(binary);
    if (version !== manifest.version) throw new Error(`Bundled Obscura reported ${version ?? "no version"}; expected ${manifest.version}`);
    await writeFile4(join7(temporary, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", { flag: "wx" });
    const backup = `${target}.old-${Date.now()}`;
    let hadTarget = false;
    try {
      await lstat3(target);
      hadTarget = true;
      await rename4(target, backup);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    try {
      await rename4(temporary, target);
    } catch (error) {
      if (hadTarget) await rename4(backup, target).catch(() => void 0);
      throw error;
    }
    return { version: manifest.version, path: target, binary: join7(target, binaryName(platform)), manifest };
  } catch (error) {
    await rm2(temporary, { recursive: true, force: true }).catch(() => void 0);
    throw error;
  }
}
var run2, DEFAULT_OBSCURA_PACKAGE_ROOT, PLATFORM;
var init_browser_install = __esm({
  "src/browser-install.ts"() {
    "use strict";
    init_update_sources();
    run2 = promisify2(execFile3);
    DEFAULT_OBSCURA_PACKAGE_ROOT = fileURLToPath2(new URL("../", import.meta.url));
    PLATFORM = "win32-x64";
  }
});

// src/browser-service.ts
var browser_service_exports = {};
__export(browser_service_exports, {
  BrowserService: () => BrowserService
});
import { Service } from "@deepseek-ai/cordis";
import { Remote as Remote4, RemoteError as RemoteError4, TypertRemoteService as TypertRemoteService4 } from "@deepseek-ai/dsh-typert-protocol";
import { lstat as lstat4 } from "node:fs/promises";
import { join as join8 } from "node:path";
function reject2(message, code = "ae-browser/rejected") {
  throw new RemoteError4(code, message, {});
}
function messageOf2(error) {
  return error instanceof Error ? error.message : String(error);
}
function statusText(status3) {
  if (status3 === null || typeof status3 !== "object") return "unknown";
  const value = status3;
  const state2 = typeof value.state === "string" ? value.state : "unknown";
  const reason = typeof value.reason === "string" ? `:${value.reason}` : "";
  return state2 + reason;
}
async function exists(path) {
  try {
    return (await lstat4(path)).isFile();
  } catch {
    return false;
  }
}
var _restartMcp_dec, _installBundled_dec, _saveConfig_dec, _getStatus_dec2, _a4, _init4, _b, BrowserService;
var init_browser_service = __esm({
  "src/browser-service.ts"() {
    "use strict";
    init_browser_config();
    init_browser_resolve();
    init_browser_install();
    init_update_sources();
    BrowserService = class extends (_b = TypertRemoteService4) {
      constructor(ctx, options = {}) {
        super(ctx, "aeBrowser");
        this.options = options;
        __runInitializers(_init4, 5, this);
        __publicField(this, "home");
        __publicField(this, "packageRoot");
        __publicField(this, "platform");
        __publicField(this, "arch");
        __publicField(this, "env");
        __publicField(this, "probe");
        __publicField(this, "config", { ...DEFAULT_BROWSER_CONFIG });
        __publicField(this, "configPath");
        __publicField(this, "configExists", false);
        __publicField(this, "bundled");
        __publicField(this, "manager");
        __publicField(this, "registration");
        __publicField(this, "installing", false);
        __publicField(this, "error");
        __publicField(this, "ready");
        __publicField(this, "autoUpdate");
        this.home = options.home ?? process.env.DSH_HOME?.trim() ?? "";
        this.packageRoot = options.packageRoot ?? "";
        this.platform = options.platform ?? process.platform;
        this.arch = options.arch ?? process.arch;
        this.env = options.env ?? process.env;
        this.probe = options.probe;
        this.ready = this.initialize();
        this.attachManager();
        this.ctx.effect(() => async () => {
          this.registration?.();
          this.registration = void 0;
          await this.autoUpdate?.catch(() => {
          });
        }, "aeBrowser.registration()");
      }
      async [(_a4 = Service.init, _getStatus_dec2 = [Remote4("getStatus")], _saveConfig_dec = [Remote4("saveConfig")], _installBundled_dec = [Remote4("installBundled")], _restartMcp_dec = [Remote4("restartMcp")], _a4)]() {
        await this.ready;
      }
      warn(message, ...args) {
        this.ctx.logger.warn(message, ...args);
      }
      profileHome() {
        try {
          const profile = this.ctx.get("profileContext");
          const home = profile && typeof profile === "object" ? profile.home : void 0;
          return typeof home === "string" && home.trim() ? home.trim() : void 0;
        } catch {
          return void 0;
        }
      }
      async initialize() {
        this.home = this.options.home ?? this.profileHome() ?? process.env.DSH_HOME?.trim() ?? "";
        this.configPath = resolveBrowserConfigPath(this.home);
        try {
          const loaded = await readBrowserConfig(this.configPath, (message, ...args) => this.warn(message, ...args));
          this.config = loaded.config;
          this.configExists = loaded.exists;
        } catch (error) {
          this.error = messageOf2(error);
        }
        try {
          this.bundled = await readBundledManifest(this.options.packageRoot);
        } catch (error) {
          this.error = messageOf2(error);
        }
        const pending = this.maybeAutoUpdate();
        void pending.catch(() => {
        });
        this.autoUpdate = pending;
      }
      attachManager() {
        this.ctx.inject(["mcpManager"], (ready) => {
          this.manager = ready.get("mcpManager");
          void this.syncRegistration();
        });
      }
      async installed() {
        if (!this.home) return void 0;
        return installedBundledObscura(this.home, this.platform);
      }
      async resolve(installedInput) {
        const installed2 = installedInput ?? await this.installed();
        const managed = installed2 ? { path: managedObscuraPath(this.home, installed2.version, this.platform), version: installed2.version } : void 0;
        return resolveObscura({
          obscuraSource: this.config.obscuraSource,
          obscuraPath: this.config.obscuraPath,
          managed,
          platform: this.platform,
          env: this.env,
          probe: this.probe
        });
      }
      async maybeAutoUpdate() {
        if (!this.config.autoUpdateBundled || !this.bundled || !this.home) return;
        if (this.config.obscuraPath.trim()) return;
        const installed2 = await this.installed();
        if (installed2 && compareVersions(installed2.version, this.bundled.version) >= 0) return;
        if (this.config.obscuraSource === "user") return;
        if (this.config.obscuraSource === "auto") {
          const resolution = await this.resolve(installed2);
          if (resolution.binary && resolution.binary.source !== "bundled") return;
        }
        await this.installCore();
      }
      async installCore() {
        if (this.installing || !this.bundled || !this.home) return;
        this.installing = true;
        try {
          await installBundledObscura({
            home: this.home,
            packageRoot: this.options.packageRoot,
            platform: this.platform,
            arch: this.arch,
            manifest: this.bundled,
            probe: this.probe
          });
          this.error = void 0;
          await this.syncRegistration();
        } catch (error) {
          this.error = messageOf2(error);
          this.warn("Bundled Obscura installation failed: %s", messageOf2(error));
        } finally {
          this.installing = false;
        }
      }
      managerEntry() {
        try {
          return this.manager?.list().find((item) => item.name === "obscura");
        } catch {
          return void 0;
        }
      }
      async syncRegistration() {
        this.registration?.();
        this.registration = void 0;
        if (!this.manager || !this.config.mcpEnabled) return;
        const existing = this.managerEntry();
        if (existing?.configured) return;
        const resolution = await this.resolve();
        if (!resolution.binary) return;
        try {
          this.registration = this.manager.register("obscura", {
            transport: "stdio",
            command: resolution.binary.path,
            args: ["mcp"],
            env: {
              ...this.config.allowPrivateNetwork ? { OBSCURA_ALLOW_PRIVATE_NETWORK: "1" } : {},
              OBSCURA_SCRIPT_DEADLINE_MS: "60000"
            },
            startupTimeoutMs: 3e4,
            toolCallTimeoutMs: 12e4,
            reconnect: { enabled: true, maxAttempts: 3 }
          });
          this.error = void 0;
        } catch (error) {
          this.error = messageOf2(error);
          this.warn("Obscura MCP registration failed: %s", messageOf2(error));
        }
      }
      async status() {
        const installed2 = await this.installed();
        const resolution = await this.resolve(installed2);
        const bundledPresent = this.bundled ? await exists(join8(this.options.packageRoot ?? DEFAULT_OBSCURA_PACKAGE_ROOT, "assets", "obscura", this.bundled.asset)) : false;
        const user = resolution.checked.find((item) => item.state === "ready" && item.source !== "bundled");
        const active = resolution.binary;
        const updateAvailable = bundledPresent && this.bundled !== void 0 && (installed2 === void 0 || compareVersions(this.bundled.version, installed2.version) > 0);
        const entry = this.managerEntry();
        return {
          config: { ...this.config },
          configPath: this.configPath,
          configExists: this.configExists,
          platform: this.platform,
          arch: this.arch,
          bundled: this.bundled ? {
            version: this.bundled.version,
            asset: this.bundled.asset,
            present: bundledPresent,
            sha256: this.bundled.sha256
          } : void 0,
          installed: installed2 ? { version: installed2.version, path: installed2.path } : void 0,
          user: user && user.version ? { path: user.path, version: user.version, source: user.source } : void 0,
          active: active ? { path: active.path, version: active.version, source: active.source } : void 0,
          resolution: resolution.state,
          updateAvailable,
          installing: this.installing,
          mcp: {
            hostSupports: this.manager !== void 0,
            registered: this.registration !== void 0,
            configured: entry?.configured === true,
            status: entry ? statusText(entry.status) : this.registration ? "registered" : "not-registered",
            name: "obscura"
          },
          error: this.error ?? resolution.error
        };
      }
      authorize() {
        if (this.ctx.invocation?.peer.principal.kind !== "owner") {
          reject2("Only the Host owner can manage browser acceptance settings");
        }
      }
      requireConfigPath() {
        if (!this.configPath) reject2("Browser settings path is unavailable (set DSH_HOME)", "ae-browser/path-unavailable");
        return this.configPath;
      }
      async getStatus(_request = {}) {
        this.authorize();
        return this.status();
      }
      async saveConfig(request) {
        this.authorize();
        const path = this.requireConfigPath();
        let config;
        try {
          config = validateBrowserConfig(request);
          await writeBrowserConfig(path, config);
        } catch (error) {
          reject2(messageOf2(error));
        }
        this.config = config;
        this.configExists = true;
        this.error = void 0;
        await this.syncRegistration();
        return this.status();
      }
      async installBundled(_request = {}) {
        this.authorize();
        if (!this.home) reject2("DSH_HOME is unavailable", "ae-browser/path-unavailable");
        await this.installCore();
        if (this.error) reject2(this.error, "ae-browser/install-failed");
        return this.status();
      }
      async restartMcp(_request = {}) {
        this.authorize();
        try {
          if (this.manager && this.managerEntry()) await this.manager.restart("obscura");
          else await this.syncRegistration();
        } catch (error) {
          this.error = messageOf2(error);
        }
        return this.status();
      }
    };
    _init4 = __decoratorStart(_b);
    __decorateElement(_init4, 1, "getStatus", _getStatus_dec2, BrowserService);
    __decorateElement(_init4, 1, "saveConfig", _saveConfig_dec, BrowserService);
    __decorateElement(_init4, 1, "installBundled", _installBundled_dec, BrowserService);
    __decorateElement(_init4, 1, "restartMcp", _restartMcp_dec, BrowserService);
    __decoratorMetadata(_init4, BrowserService);
    __publicField(BrowserService, "inject", ["typert"]);
  }
});

// src/runtime-method.ts
import { symbols } from "@deepseek-ai/cordis";
function wrapMethod(service, key, wrap) {
  const raw = service[symbols.original] ?? service;
  const descriptor = Object.getOwnPropertyDescriptor(raw, key);
  const original = raw[key];
  const adapted = wrap(original);
  if (typeof original !== "function" || typeof adapted !== "function") throw new TypeError("Expected a service method");
  let active = true;
  const replacement = function(...args) {
    return Reflect.apply(active ? adapted : original, this, args);
  };
  Object.defineProperty(raw, key, { configurable: true, writable: true, value: replacement });
  return () => {
    active = false;
    if (raw[key] !== replacement) return;
    if (descriptor) Object.defineProperty(raw, key, descriptor);
    else Reflect.deleteProperty(raw, key);
  };
}
var init_runtime_method = __esm({
  "src/runtime-method.ts"() {
    "use strict";
  }
});

// src/disabled-search-index.ts
import { stat as stat3 } from "node:fs/promises";
import { resolve as resolve3 } from "node:path";
async function validateSearchIndex(path) {
  if (!path || path === ":memory:") return;
  try {
    await stat3(path);
  } catch (error) {
    if (error.code === "ENOENT") return;
    throw error;
  }
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(resolve3(path), { readOnly: true });
  try {
    if (db.prepare("PRAGMA application_id").get()?.application_id !== 1146308689 || db.prepare("PRAGMA user_version").get()?.user_version !== 8) {
      throw new Error("The search index is not a recognized Harness index");
    }
    db.prepare("SELECT session_id FROM persisted_docs LIMIT 0").all();
    db.prepare("SELECT id FROM persisted_sessions LIMIT 0").all();
    db.prepare("SELECT global_generation FROM search_state WHERE singleton = 1").get();
  } finally {
    db.close();
  }
}
async function clearDisabledSearchIndex(path, ids) {
  if (!path) throw new Error("The disabled search index has no known storage path");
  if (path === ":memory:") return;
  const target = resolve3(path);
  try {
    await stat3(target);
  } catch (error) {
    if (error.code === "ENOENT") return;
    throw error;
  }
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(target);
  try {
    const application = db.prepare("PRAGMA application_id").get();
    const version = db.prepare("PRAGMA user_version").get();
    if (application?.application_id !== 1146308689 || version?.user_version !== 8) {
      throw new Error("The search index is not a recognized Harness rc.3 index");
    }
    db.exec("PRAGMA busy_timeout = 5000");
    db.exec("BEGIN IMMEDIATE");
    try {
      const documents = db.prepare("DELETE FROM persisted_docs WHERE session_id = ?");
      const sessions = db.prepare("DELETE FROM persisted_sessions WHERE id = ?");
      for (const id of ids) {
        documents.run(id);
        sessions.run(id);
      }
      db.exec("UPDATE search_state SET global_generation = global_generation + 1 WHERE singleton = 1");
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  } finally {
    db.close();
  }
}
var init_disabled_search_index = __esm({
  "src/disabled-search-index.ts"() {
    "use strict";
  }
});

// src/conversation-deletion.ts
var conversation_deletion_exports = {};
__export(conversation_deletion_exports, {
  ConversationDeletion: () => ConversationDeletion,
  loadDeletionJournalFile: () => loadDeletionJournalFile,
  supportsConversationDeletionPersistence: () => supportsConversationDeletionPersistence
});
import { createHash as createHash3, randomUUID } from "node:crypto";
import { mkdir as mkdir6, readFile as readFile7, readdir as readdir2, realpath as realpath3, rename as rename5, rm as rm3, writeFile as writeFile5 } from "node:fs/promises";
import { dirname as dirname6, isAbsolute, join as join9, relative, resolve as resolve4, sep } from "node:path";
import { Service as Service2 } from "@deepseek-ai/cordis";
import { Remote as Remote5, RemoteError as RemoteError5, TypertRemoteService as TypertRemoteService5 } from "@deepseek-ai/dsh-typert-protocol";
function reject3(message, code = "ae-conversations/delete-rejected") {
  throw new RemoteError5(code, message, {});
}
function encodeSegment(text2) {
  if (text2 === "." || text2 === "..") return text2.replaceAll(".", "~002E");
  return text2.replace(/[^A-Za-z0-9._-]/g, (character) => `~${character.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}`);
}
function sessionDirectory(root, header) {
  const project = header.cwd === void 0 ? "_no-cwd" : `--${(encodeSegment(header.cwd.replace(/[\\/:]+/g, "-")).replace(/^-+/, "") || "root").slice(0, 251)}--`;
  return join9(root, project, encodeSegment(header.id));
}
function ownedParent(header) {
  return header?.origin === "subagent" ? header.parentSession : void 0;
}
function fingerprint(headers) {
  return createHash3("sha256").update(JSON.stringify(headers.map((header) => [header.id, header.createdAt, header.cwd, header.parentSession, header.origin]))).digest("hex");
}
function supportsConversationDeletionPersistence(persistence) {
  const root = persistence.config?.root;
  if (typeof root !== "string" || root.length === 0) return false;
  return persistence.name === "session-persistence-jsonl" || typeof persistence.locate === "function";
}
function liveParentId(options) {
  if (options === null || typeof options !== "object") return void 0;
  const parent = options.parentAgent;
  if (parent === null || typeof parent !== "object") return void 0;
  const id = parent.id;
  return typeof id === "string" ? id : void 0;
}
function isValidDeletionRecord(record3, filename) {
  return record3.version === 1 && record3.fingerprint === filename.slice(0, -5) && typeof record3.rootId === "string" && typeof record3.complete === "boolean" && Array.isArray(record3.headers) && record3.headers.length > 0 && record3.headers.every((header) => header && typeof header.id === "string" && header.id.length > 0 && typeof header.createdAt === "number" && (header.cwd === void 0 || typeof header.cwd === "string")) && record3.headers.some((header) => header.id === record3.rootId) && fingerprint(record3.headers) === record3.fingerprint;
}
async function loadDeletionJournalFile(directory, filename, log) {
  if (!/^[a-f0-9]{64}\.json$/.test(filename)) return void 0;
  const path = join9(directory, filename);
  let text2;
  try {
    text2 = await readFile7(path, "utf8");
  } catch (error) {
    log("Failed to read conversation deletion journal %s; preserving it for recovery (%s)", filename, error);
    throw error;
  }
  try {
    const record3 = JSON.parse(text2);
    if (!isValidDeletionRecord(record3, filename)) throw new Error("Invalid conversation deletion record");
    return record3;
  } catch (error) {
    const quarantine = `${path}.corrupt`;
    try {
      await rename5(path, quarantine);
      log("Quarantined corrupt conversation deletion journal %s -> %s (%s)", filename, quarantine, error);
    } catch (renameError) {
      log("Failed to quarantine corrupt conversation deletion journal %s (%s); original error: %s", filename, renameError, error);
    }
    return void 0;
  }
}
var _delete_dec, _deletePreview_dec, _a5, _init5, _b2, ConversationDeletion;
var init_conversation_deletion = __esm({
  "src/conversation-deletion.ts"() {
    "use strict";
    init_runtime_method();
    init_disabled_search_index();
    init_module_runtime();
    ConversationDeletion = class extends (_b2 = TypertRemoteService5) {
      constructor(ctx, config) {
        super(ctx, "aeConversations");
        this.config = config;
        __runInitializers(_init5, 5, this);
        __publicField(this, "handles", /* @__PURE__ */ new Map());
        __publicField(this, "inflight", /* @__PURE__ */ new Map());
        __publicField(this, "pending", /* @__PURE__ */ new Set());
        __publicField(this, "deleted", /* @__PURE__ */ new Set());
        __publicField(this, "previews", /* @__PURE__ */ new Map());
        __publicField(this, "operations", /* @__PURE__ */ new Set());
        __publicField(this, "root");
        __publicField(this, "directory");
        __publicField(this, "rawOpen");
        __publicField(this, "rawStat");
        __publicField(this, "ready");
        __publicField(this, "active", /* @__PURE__ */ new Set());
        __publicField(this, "closing", false);
        __publicField(this, "unsupported", false);
        __publicField(this, "stopUsesSessionIds", false);
        this.ready = this.initialize();
      }
      async [(_a5 = Service2.init, _deletePreview_dec = [Remote5("deletePreview")], _delete_dec = [Remote5("delete")], _a5)]() {
        await this.ready;
      }
      async initialize() {
        const ctx = this.ctx;
        const persistence = ctx.sessionPersistence;
        if (!supportsConversationDeletionPersistence(persistence)) {
          this.unsupported = true;
          this.config.onUnsupported?.();
          ctx.logger.warn("Conversation deletion disabled: storage backend is not a supported JSONL backend with a configured root");
          return;
        }
        requireMethods(ctx, {
          agents: ["create", "resume", "get"],
          sessions: ["list", "get"],
          sessionPersistence: ["create", "open", "stat", "list"],
          sessionQuery: ["searchSessions"],
          storageDomain: ["get"],
          workspaceRegistry: ["list", "unarchiveSession", "unpinSession"],
          remoteAccess: ["allows"]
        });
        const { SESSION_FORMAT_VERSION } = await import("@deepseek-ai/dsh-session");
        if (SESSION_FORMAT_VERSION !== 4) {
          this.config.onUnsupported?.();
          throw new Error("Unsupported session storage format");
        }
        await this.validateStorage();
        this.stopUsesSessionIds = typeof ctx.workspaceRegistry.deleteSession === "function";
        this.root = resolve4(String(persistence.config.root));
        this.directory = join9(this.root, ".ai-agent-engine", "deletions");
        await mkdir6(this.directory, { recursive: true, mode: 448 });
        const remember = (operation, id, parent) => {
          const remembered = operation.then(async (handle) => {
            if (this.blocked(handle.agent.id) || this.blocked(parent) || this.blocked(ownedParent(handle.agent.session.header))) {
              await handle.dispose();
              reject3("This conversation is being deleted");
            }
            this.handles.set(handle.agent.id, handle);
            return handle;
          }).finally(() => {
            this.inflight.delete(remembered);
          });
          this.inflight.set(remembered, { id, parent });
          return remembered;
        };
        const owner = this;
        const restore = [];
        ctx.effect(() => async () => {
          this.closing = true;
          await Promise.allSettled([...this.active]);
          for (const dispose of restore.reverse()) dispose();
        }, "ai-agent-engine.deletionDrain()");
        restore.push(wrapMethod(ctx.agents, "create", (original) => async function(options) {
          const parent = ownedParent(options.meta) ?? liveParentId(options);
          owner.assertWritable(options.sessionId, parent);
          return remember(original.call(this, options), options.sessionId, parent);
        }));
        restore.push(wrapMethod(ctx.agents, "resume", (original) => async function(options) {
          const parent = liveParentId(options);
          owner.assertWritable(options.resumeSessionId, parent);
          return remember(original.call(this, options), options.resumeSessionId, parent);
        }));
        restore.push(wrapMethod(persistence, "create", (original) => async function(header, options) {
          owner.assertWritable(header.id, ownedParent(header));
          return original.call(this, header, options);
        }));
        const rawPersistence = persistence;
        restore.push(wrapMethod(persistence, "open", (original) => {
          this.rawOpen = original.bind(rawPersistence);
          return async function(id, access, options) {
            if (owner.deleted.has(id) || access === "write" && owner.pending.has(id)) reject3("Conversation was deleted");
            return original.call(this, id, access, options);
          };
        }));
        restore.push(wrapMethod(persistence, "stat", (original) => {
          this.rawStat = original.bind(rawPersistence);
          return function(id, options) {
            return owner.deleted.has(id) ? Promise.resolve(void 0) : original.call(this, id, options);
          };
        }));
        restore.push(wrapMethod(persistence, "list", (original) => async function(options) {
          return (await original.call(this, options)).filter((row) => !owner.deleted.has(row.header.id));
        }));
        ctx.on("session/created", (session) => {
          this.assertWritable(session.id, ownedParent(session.header));
        });
        ctx.on("agent/disposed", ({ agent }) => {
          this.handles.delete(agent.id);
        });
        const cache = ctx.storageDomain.get("session_projcache")?.table("sessions");
        if (cache) restore.push(wrapMethod(cache, "put", (original) => function(id, value) {
          return owner.blocked(id) ? Promise.resolve() : original.call(this, id, value);
        }));
        for (const filename of await readdir2(this.directory)) {
          let record3;
          try {
            record3 = await loadDeletionJournalFile(this.directory, filename, (format, ...args) => {
              ctx.logger.warn(format, ...args);
            });
          } catch (error) {
            this.config.onUnsupported?.();
            throw error;
          }
          if (!record3) continue;
          for (const header of record3.headers) this.deleted.add(header.id);
          if (!record3.complete) {
            const locks = [];
            try {
              for (const header of record3.headers) {
                if (await this.rawStat(header.id)) locks.push(await this.rawOpen(header.id, "write"));
              }
              await this.cleanup(record3);
            } finally {
              await Promise.all(locks.map((handle) => handle.close()));
            }
          }
        }
      }
      blocked(id) {
        return id !== void 0 && (this.pending.has(id) || this.deleted.has(id));
      }
      assertWritable(id, parent) {
        if (this.blocked(id) || this.blocked(parent)) reject3("Conversation is being deleted or has been deleted");
      }
      /**
       * Stop one conversation's providers. 0.3.x addressed a single session with
       * `{ sessionId }`; 0.4.0 passes a deletion set as `{ sessionIds }`.
       */
      async stopSessionActivity(id) {
        const payload = this.stopUsesSessionIds ? { sessionIds: [id] } : { sessionId: id };
        const parallel = this.ctx.parallel;
        await parallel.call(this.ctx, "workspace/session-stop", payload);
      }
      authorize(ids) {
        const ctx = this.ctx;
        if (this.closing || !this.config.enabled()) reject3("Conversation management is disabled");
        if (ctx.invocation?.peer.principal.kind !== "owner") reject3("Only the Host owner can delete conversations");
        for (const id of ids) {
          if (!ctx.remoteAccess.allows({ kind: "session", id })) reject3("Conversation access denied");
        }
      }
      async collect(id) {
        const headers = new Map((await this.ctx.sessionPersistence.list()).map((row) => [row.header.id, row.header]));
        for (const session of this.ctx.sessions.list()) headers.set(session.id, session.header);
        const root = headers.get(id);
        if (!root || root.origin === "subagent") reject3("Select the owning conversation");
        const ids = /* @__PURE__ */ new Set([id]);
        let previous = 0;
        while (ids.size !== previous) {
          previous = ids.size;
          for (const header of headers.values()) {
            if (header.origin === "subagent" && header.parentSession && ids.has(header.parentSession)) ids.add(header.id);
          }
        }
        return [...ids].sort().map((key) => headers.get(key));
      }
      async deletePreview(request) {
        await this.ready;
        if (this.unsupported) reject3("This storage backend is not supported by conversation deletion", "ae-conversations/delete-unsupported");
        if (!request || typeof request.sessionId !== "string" || !request.sessionId) reject3("Invalid conversation identity");
        this.authorize([request.sessionId]);
        const headers = await this.collect(request.sessionId);
        const sessionIds = headers.map((header) => header.id);
        this.authorize(sessionIds);
        const key = fingerprint(headers);
        this.previews.set(key, { version: 1, rootId: request.sessionId, fingerprint: key, headers, complete: false });
        return {
          sessionId: request.sessionId,
          sessionIds,
          fingerprint: key,
          runningSessionIds: sessionIds.filter((id) => this.ctx.agents.get(id)?.status === "running")
        };
      }
      async delete(request) {
        await this.ready;
        if (this.unsupported) reject3("This storage backend is not supported by conversation deletion", "ae-conversations/delete-unsupported");
        const operation = this.performDeletion(request);
        this.active.add(operation);
        try {
          return await operation;
        } finally {
          this.active.delete(operation);
        }
      }
      async performDeletion(request) {
        if (!request || request.stopRunning !== true || !Array.isArray(request.sessionIds) || request.sessionIds.some((id) => typeof id !== "string")) reject3("Invalid deletion confirmation");
        this.authorize(request.sessionIds);
        await this.validateStorage();
        const record3 = this.previews.get(request.fingerprint);
        if (!record3 || record3.rootId !== request.sessionId || JSON.stringify(record3.headers.map((header) => header.id)) !== JSON.stringify(request.sessionIds)) {
          reject3("Preview the conversation again", "ae-conversations/delete-scope-changed");
        }
        if (this.operations.has(record3.fingerprint) || request.sessionIds.some((id) => this.pending.has(id))) reject3("Deletion is already running");
        this.operations.add(record3.fingerprint);
        for (const id of request.sessionIds) this.pending.add(id);
        const locks = [];
        try {
          const committed = request.sessionIds.every((id) => this.deleted.has(id));
          if (!committed) {
            await Promise.allSettled([...this.inflight].filter(([, item]) => this.pending.has(item.id) || item.parent !== void 0 && this.pending.has(item.parent)).map(([operation]) => operation));
            if (fingerprint(await this.collect(request.sessionId)) !== record3.fingerprint) reject3("Conversation family changed", "ae-conversations/delete-scope-changed");
            for (const id of request.sessionIds) {
              const agent = this.ctx.agents.get(id);
              if (agent && this.handles.get(id)?.agent !== agent) {
                reject3("Restart Desktop once after enabling the plugin", "ae-conversations/delete-restart-required");
              }
              if (!agent && this.ctx.sessions.get(id)) reject3("Conversation is still in use");
            }
            for (const id of [...request.sessionIds].reverse()) {
              const agent = this.ctx.agents.get(id);
              if (agent) {
                const handle = this.handles.get(id);
                if (handle?.agent !== agent) reject3("Restart Desktop once after enabling the plugin", "ae-conversations/delete-restart-required");
                agent.cancel({ kind: "user" }, { keepInbox: false });
                await this.stopSessionActivity(id);
                await handle.dispose();
              }
              if (this.ctx.sessions.get(id)) reject3("Conversation is still in use");
            }
          }
          for (const id of request.sessionIds) {
            if (await this.rawStat(id)) locks.push(await this.rawOpen(id, "write"));
          }
          if (!committed) {
            await this.save(record3);
            for (const id of request.sessionIds) this.deleted.add(id);
          }
          await this.cleanup(record3);
          return request.sessionIds;
        } finally {
          try {
            await Promise.all(locks.map((handle) => handle.close()));
          } finally {
            for (const id of request.sessionIds) this.pending.delete(id);
            this.operations.delete(record3.fingerprint);
          }
        }
      }
      async save(record3) {
        const target = join9(this.directory, `${record3.fingerprint}.json`);
        const temporary = `${target}.${randomUUID()}.tmp`;
        await writeFile5(temporary, JSON.stringify(record3), { mode: 384, flag: "wx" });
        await rename5(temporary, target);
      }
      /**
       * Resolve one session's storage directory. 0.3.0 reports the exact artifact
       * through `stat().location`; older hosts and unmaterialized sessions keep
       * the documented root/project/id layout.
       */
      async sessionDirectoryOf(header) {
        let location;
        try {
          const snapshot = await this.rawStat(header.id);
          location = snapshot?.location;
        } catch {
          location = void 0;
        }
        if (location !== void 0) {
          if (location.kind !== "jsonl") {
            reject3("This storage backend is not supported by conversation deletion", "ae-conversations/delete-unsupported");
          }
          return dirname6(location.path);
        }
        return sessionDirectory(this.root, header);
      }
      async cleanup(record3) {
        await this.validateStorage();
        const root = await realpath3(this.root);
        for (const header of record3.headers) {
          const directory = await this.sessionDirectoryOf(header);
          let actual;
          try {
            actual = await realpath3(directory);
          } catch (error) {
            if (error.code === "ENOENT") continue;
            throw error;
          }
          const within = relative(root, actual);
          if (!within || within === ".." || within.startsWith(`..${sep}`) || isAbsolute(within)) reject3("Unsafe conversation storage path");
          for (const entry of await readdir2(directory, { withFileTypes: true })) {
            if (entry.name === "session.lock") continue;
            await rm3(join9(directory, entry.name), { recursive: entry.isDirectory(), force: true });
          }
        }
        const ctx = this.ctx;
        const ids = record3.headers.map((header) => header.id);
        const cache = ctx.storageDomain.get("session_projcache")?.table("sessions");
        for (const id of ids) {
          await cache?.delete(id);
          for (const workspace of ctx.workspaceRegistry.list()) await workspace.detachSession(id);
          await ctx.workspaceRegistry.unarchiveSession(id);
          await ctx.workspaceRegistry.unpinSession(id);
        }
        try {
          await ctx.sessionQuery.searchSessions({ query: "ai-agent-engine-deletion", limit: 1 });
        } catch (error) {
          if (error.code !== "SESSION_QUERY_SEARCH_DISABLED") throw error;
          const query = ctx.sessionQuery;
          await clearDisabledSearchIndex(query.config?.path, ids);
        }
        record3.complete = true;
        await this.save(record3);
        for (const id of ids) ctx.emit("api-session/removed", id);
      }
      async validateStorage() {
        const query = this.ctx.sessionQuery;
        try {
          await validateSearchIndex(query.config?.path);
        } catch (error) {
          this.config.onUnsupported?.();
          throw error;
        }
        const cache = this.ctx.storageDomain.get("session_projcache")?.table("sessions");
        if (cache && (typeof cache.put !== "function" || typeof cache.delete !== "function")) {
          throw new Error("Unsupported session projection cache");
        }
        for (const workspace of this.ctx.workspaceRegistry.list()) {
          if (typeof workspace.detachSession !== "function") throw new Error("Unsupported workspace session interface");
        }
      }
    };
    _init5 = __decoratorStart(_b2);
    __decorateElement(_init5, 1, "deletePreview", _deletePreview_dec, ConversationDeletion);
    __decorateElement(_init5, 1, "delete", _delete_dec, ConversationDeletion);
    __decoratorMetadata(_init5, ConversationDeletion);
    __publicField(ConversationDeletion, "inject", ["agents", "sessions", "sessionPersistence", "sessionQuery", "storageDomain", "workspaceRegistry", "typert", "remoteAccess"]);
  }
});

// src/engineering.ts
var engineering_exports = {};
__export(engineering_exports, {
  Config: () => Config,
  apply: () => apply,
  buildEngineeringPolicy: () => buildEngineeringPolicy,
  inject: () => inject,
  name: () => name
});
import z from "@deepseek-ai/schemastery";
import { readFile as readFile8 } from "node:fs/promises";
function rolesEnabledOf(config) {
  const value = config.rolesEnabled;
  if (typeof value === "function") return value();
  return value !== false;
}
async function buildEngineeringPolicy(config, warn) {
  const template = await readFile8(new URL("../prompts/lead.md", import.meta.url), "utf8");
  const catalog = await resolveRoleCatalog({
    enabled: rolesEnabledOf(config),
    path: config.rolesPath,
    warn
  });
  return renderLeadPolicy(template, catalog.roles);
}
async function apply(ctx, config) {
  const warn = (message, ...args) => {
    ctx.logger.warn(message, ...args);
  };
  const installed2 = /* @__PURE__ */ new Map();
  let disposed = false;
  let generation = 0;
  let initializing = true;
  let policy = "";
  ctx.on("ai-agent-engine/roles-updated", () => {
    if (initializing) generation++;
    else refreshPolicy();
  });
  ctx.effect(() => () => {
    disposed = true;
    generation++;
    for (const dispose of installed2.values()) dispose();
    installed2.clear();
  }, "ai-agent-engine.scopedPolicy()");
  const reconcile = (agent) => {
    if (initializing || disposed) return;
    const preset = ctx.agentPresets.composedPreset(agent.ctx);
    const enabled = preset === "standard" || preset === "ai-agent-engine";
    if (!enabled) {
      installed2.get(agent)?.();
      installed2.delete(agent);
    } else if (!installed2.has(agent)) {
      installed2.set(agent, agent.ctx.systemPrompt.section({
        name: "ai-agent-engine:engineering",
        order: 700,
        text: policy,
        interpolate: false
      }));
    }
  };
  const reconcileAll = () => {
    for (const agent of [...installed2.keys()]) {
      installed2.get(agent)?.();
      installed2.delete(agent);
    }
    for (const agent of ctx.agents.list()) reconcile(agent);
  };
  ctx.on("agent/created", ({ agent }) => {
    reconcile(agent);
    return void 0;
  });
  ctx.on("agent-preset/selected", (sessionId) => {
    const agent = ctx.agents.get(sessionId);
    if (agent) {
      installed2.get(agent)?.();
      installed2.delete(agent);
      reconcile(agent);
    }
  });
  ctx.on("agent/disposed", ({ agent }) => {
    installed2.get(agent)?.();
    installed2.delete(agent);
  });
  const refreshPolicy = () => {
    const current = ++generation;
    void (async () => {
      try {
        const next = await buildEngineeringPolicy(config, warn);
        if (disposed || current !== generation || next === policy) return;
        policy = next;
        reconcileAll();
      } catch (error) {
        if (!disposed && current === generation) {
          warn("Failed to refresh engineering role policy: %s", error instanceof Error ? error.message : error);
        }
      }
    })();
  };
  if (config.teamTools) {
    await mountFirstPlugin(ctx, generationOrder(
      ctx,
      "@deepseek-ai/dsh-tool-agent-team",
      "@deepseek-ai/dsh-experimental-tool-agent-team"
    ).map((specifier) => ({ specifier })));
  }
  if (disposed) return;
  let initialGeneration;
  do {
    initialGeneration = generation;
    policy = await buildEngineeringPolicy(config, warn);
    if (disposed) return;
  } while (initialGeneration !== generation);
  initializing = false;
  reconcileAll();
}
var name, inject, Config;
var init_engineering = __esm({
  "src/engineering.ts"() {
    "use strict";
    init_role_catalog();
    init_role_catalog_io();
    init_host_plugins();
    name = "ai-agent-engine-engineering";
    inject = ["systemPrompt", "tools", "agents", "agentTeams", "agentPresets"];
    Config = z.object({
      teamTools: z.boolean().default(true),
      rolesEnabled: z.any().default(true),
      rolesPath: z.string().default("")
    });
  }
});

// src/skills.ts
var skills_exports = {};
__export(skills_exports, {
  installSkills: () => installSkills,
  skillNames: () => skillNames
});
import { readFile as readFile9 } from "node:fs/promises";
import { fileURLToPath as fileURLToPath3 } from "node:url";
import { BUNDLED_SKILL_RANK } from "@deepseek-ai/dsh-skill";
import { parse } from "yaml";
function installSkills(ctx) {
  const provider = "ai-agent-engine";
  const candidate = async (name3) => {
    const resourceBase = { kind: "directory", path: fileURLToPath3(new URL(`../skills/${name3}/`, import.meta.url)) };
    const text2 = await readFile9(new URL(`../skills/${name3}/SKILL.md`, import.meta.url), "utf8");
    const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text2);
    if (!frontmatter) throw new Error(`Missing skill frontmatter: ${name3}`);
    const data = parse(frontmatter[1]);
    if (data.name !== name3 || !data.description) throw new Error(`Invalid skill metadata: ${name3}`);
    return {
      name: name3,
      description: data.description,
      provider,
      source: "bundled",
      rank: BUNDLED_SKILL_RANK,
      invocation: { modelInvocable: true, userInvocable: true },
      resourceBase,
      locator: name3
    };
  };
  ctx.skills.registerProvider(() => ({
    name: provider,
    list: () => Promise.all(skillNames.map(candidate)),
    async get(selected) {
      if (!skillNames.some((name3) => name3 === selected.name)) return void 0;
      const text2 = await readFile9(new URL(`../skills/${selected.name}/SKILL.md`, import.meta.url), "utf8");
      return { ...selected, content: text2.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "") };
    }
  }));
}
var skillNames;
var init_skills = __esm({
  "src/skills.ts"() {
    "use strict";
    skillNames = [
      "ae-grill",
      "ae-spec",
      "ae-frontend",
      "ae-backend",
      "ae-unit-test",
      "ae-integration-test",
      "ae-e2e-test",
      "ae-e2e-suite"
    ];
  }
});

// src/index.ts
import z2 from "@deepseek-ai/schemastery";

// src/deletion-rpc.ts
import { array as z_array, literal as z_literal, strictObject as z_strictObject, string as z_string } from "zod";
var namespace = "aeConversations";
var identity = z_string().min(1);
var previewRequest = z_strictObject({ sessionId: identity });
var preview = z_strictObject({
  sessionId: identity,
  sessionIds: z_array(identity).min(1),
  fingerprint: z_string().regex(/^[a-f0-9]{64}$/),
  runningSessionIds: z_array(identity)
});
var confirmation = preview.extend({ stopRunning: z_literal(true) });
function codec(schema, name3) {
  return { mode: "strict", typeSymbol: `ai-agent-engine-deepseek#${name3}`, create: () => schema };
}
var deletionRpc = {
  package: "ai-agent-engine-deepseek",
  descriptors: ["deletePreview", "delete"].map((method) => ({
    id: `ai-agent-engine-deepseek#${namespace}/${method}`,
    service: "aeConversations",
    namespace,
    method,
    invocation: { kind: "direct" },
    parameters: [{
      name: "request",
      wire: "request",
      source: "json",
      codec: codec(method === "deletePreview" ? previewRequest : confirmation, `${method}Request`)
    }],
    result: codec(method === "deletePreview" ? preview : z_array(identity), `${method}Result`)
  }))
};

// src/roles-rpc.ts
import { array as z_array2, boolean as z_boolean, literal as z_literal2, strictObject as z_strictObject2, string as z_string2, union as z_union } from "zod";
var namespace2 = "aeRoles";
var roleId = z_string2().regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/).refine((id) => id !== "lead");
var routeToken = z_string2().min(1).max(128).regex(/^[A-Za-z0-9][A-Za-z0-9._:-]*$/);
var reasoningToken = z_string2().min(1).max(64).regex(/^[A-Za-z0-9][A-Za-z0-9._:-]*$/);
var optionalRoute = z_union([z_literal2(""), routeToken]).optional();
var overlayEntry = z_strictObject2({
  id: roleId,
  skill: z_string2().min(1).optional(),
  responsibility: z_string2().optional(),
  provider: optionalRoute,
  model: optionalRoute,
  reasoning: z_union([z_literal2(""), reasoningToken]).optional()
});
var putRequest = z_strictObject2({
  version: z_literal2(1),
  roles: z_array2(overlayEntry)
});
var roleDefinition = z_strictObject2({
  id: z_string2().min(1),
  skill: z_string2().min(1).optional(),
  responsibility: z_string2().optional(),
  provider: routeToken.optional(),
  model: routeToken.optional(),
  reasoning: reasoningToken.optional()
});
var catalogResult = z_strictObject2({
  roles: z_array2(roleDefinition),
  source: z_union([z_literal2("builtin"), z_literal2("merged")]),
  path: z_string2().optional(),
  enabled: z_boolean()
});
var overlayResult = z_strictObject2({
  version: z_literal2(1),
  roles: z_array2(overlayEntry),
  path: z_string2().optional(),
  exists: z_boolean()
});
var putResult = z_strictObject2({
  path: z_string2().min(1),
  roles: z_array2(roleDefinition),
  source: z_union([z_literal2("builtin"), z_literal2("merged")])
});
var restoreResult = z_strictObject2({
  restored: z_literal2(true),
  path: z_string2().optional(),
  roles: z_array2(roleDefinition)
});
function codec2(schema, name3) {
  return { mode: "strict", typeSymbol: `ai-agent-engine-deepseek#${name3}`, create: () => schema };
}
var emptyRequest = z_strictObject2({});
var rolesRpc = {
  package: "ai-agent-engine-deepseek",
  descriptors: [
    {
      method: "getCatalog",
      parameters: [{ name: "request", wire: "request", source: "json", codec: codec2(emptyRequest, "getCatalogRequest") }],
      result: codec2(catalogResult, "getCatalogResult")
    },
    {
      method: "getOverlay",
      parameters: [{ name: "request", wire: "request", source: "json", codec: codec2(emptyRequest, "getOverlayRequest") }],
      result: codec2(overlayResult, "getOverlayResult")
    },
    {
      method: "putOverlay",
      parameters: [{ name: "request", wire: "request", source: "json", codec: codec2(putRequest, "putOverlayRequest") }],
      result: codec2(putResult, "putOverlayResult")
    },
    {
      method: "restoreDefaults",
      parameters: [{ name: "request", wire: "request", source: "json", codec: codec2(emptyRequest, "restoreDefaultsRequest") }],
      result: codec2(restoreResult, "restoreDefaultsResult")
    }
  ].map((method) => ({
    id: `ai-agent-engine-deepseek#${namespace2}/${method.method}`,
    service: "aeRoles",
    namespace: namespace2,
    method: method.method,
    invocation: { kind: "direct" },
    parameters: method.parameters,
    result: method.result
  }))
};

// src/compatibility-rpc.ts
import { enum as z_enum, strictObject as z_strictObject3, string as z_string3 } from "zod";
var status = z_strictObject3({
  state: z_enum(["waiting", "ready", "unavailable"]),
  reason: z_enum(["services", "interface", "initialization", "storage"]).optional(),
  detail: z_string3().max(600).optional()
});
var compatibilityRpc = {
  package: "ai-agent-engine-deepseek",
  descriptors: [{
    id: "ai-agent-engine-deepseek#aeCompatibility/getStatus",
    service: "aeCompatibility",
    namespace: "aeCompatibility",
    method: "getStatus",
    invocation: { kind: "direct" },
    parameters: [{
      name: "request",
      wire: "request",
      source: "json",
      codec: { mode: "strict", typeSymbol: "ai-agent-engine-deepseek#statusRequest", create: () => z_strictObject3({}) }
    }],
    result: {
      mode: "strict",
      typeSymbol: "ai-agent-engine-deepseek#statusResult",
      create: () => z_strictObject3({ engineering: status, roles: status, browser: status, deletion: status, update: status })
    }
  }]
};

// src/update-rpc.ts
import { array as z_array3, boolean as z_boolean2, enum as z_enum2, number as z_number, strictObject as z_strictObject4, string as z_string4 } from "zod";
var namespace3 = "aeUpdate";
var release = z_strictObject4({
  version: z_string4().min(1),
  tag: z_string4().min(1),
  notes: z_string4().optional(),
  pageUrl: z_string4().optional(),
  assetUrl: z_string4().optional(),
  assetName: z_string4().optional(),
  checksumUrl: z_string4().optional(),
  publishedAt: z_string4().optional()
});
var installResult = z_strictObject4({
  changed: z_boolean2(),
  application: z_enum2(["applied", "restart-required", "overridden", "failed", "cancelled"]),
  error: z_strictObject4({ code: z_string4(), diagnostic: z_string4().optional() }).optional(),
  packageResult: z_strictObject4({
    exitCode: z_number().int(),
    output: z_string4(),
    truncated: z_boolean2(),
    logPath: z_string4(),
    kind: z_string4().optional(),
    timedOut: z_boolean2().optional()
  }).optional(),
  warnings: z_array3(z_string4()).optional(),
  pendingBuilds: z_array3(z_string4()).optional()
});
var state = z_strictObject4({
  pluginName: z_string4().min(1),
  currentVersion: z_string4().min(1),
  runtimeVersion: z_string4().optional(),
  verifiedThrough: z_string4().optional(),
  runtimeSupport: z_enum2(["verified", "untested-newer", "untested-older", "unknown"]),
  channel: z_enum2(["package", "checkout"]),
  installSpec: z_string4().optional(),
  latest: release.optional(),
  pendingCommits: z_number().int().nonnegative().optional(),
  pendingCheckout: z_strictObject4({
    target: z_string4(),
    stage: z_enum2(["install", "build", "merge", "activate"])
  }).optional(),
  installResult: installResult.optional(),
  outdated: z_boolean2(),
  canApply: z_boolean2(),
  blocked: z_enum2([
    "busy",
    "no-plugin-manager",
    "host-runtime-unavailable",
    "no-release",
    "no-asset",
    "checksum-mismatch",
    "incompatible-version",
    "dirty-worktree",
    "no-upstream",
    "no-update",
    "checksum-missing",
    "checksum-invalid",
    "package-identity-mismatch",
    "install-failed",
    "install-cancelled",
    "install-overridden",
    "checkout-changed",
    "build-failed",
    "activation-failed"
  ]).optional(),
  phase: z_enum2(["idle", "checking", "downloading", "installing", "rebuilding", "applied", "failed"]),
  message: z_string4().optional(),
  error: z_string4().optional(),
  restartRequired: z_boolean2(),
  checkedAt: z_number().optional()
});
var emptyRequest2 = z_strictObject4({});
function codec3(schema, name3) {
  return { mode: "strict", typeSymbol: `ai-agent-engine-deepseek#${name3}`, create: () => schema };
}
var result = codec3(state, "updateState");
var updateRpc = {
  package: "ai-agent-engine-deepseek",
  descriptors: [
    { method: "getState", name: "getStateRequest" },
    { method: "check", name: "checkUpdateRequest" },
    { method: "apply", name: "applyUpdateRequest" }
  ].map((method) => ({
    id: `ai-agent-engine-deepseek#${namespace3}/${method.method}`,
    service: "aeUpdate",
    namespace: namespace3,
    method: method.method,
    invocation: { kind: "direct" },
    parameters: [{ name: "request", wire: "request", source: "json", codec: codec3(emptyRequest2, method.name) }],
    result: { ...result, typeSymbol: `ai-agent-engine-deepseek#${method.method}Result` }
  }))
};

// src/browser-rpc.ts
import {
  boolean as z_boolean3,
  enum as z_enum3,
  number as z_number2,
  strictObject as z_strictObject5,
  string as z_string5
} from "zod";
var namespace4 = "aeBrowser";
var browserConfig = z_strictObject5({
  version: z_number2().int(),
  provider: z_enum3(["auto", "obscura", "slipwing", "playwright"]),
  obscuraSource: z_enum3(["auto", "user", "bundled"]),
  obscuraPath: z_string5().max(4096),
  allowPrivateNetwork: z_boolean3(),
  mcpEnabled: z_boolean3(),
  autoUpdateBundled: z_boolean3()
});
var bundled = z_strictObject5({
  version: z_string5().min(1),
  asset: z_string5().min(1),
  present: z_boolean3(),
  sha256: z_string5().optional()
});
var installed = z_strictObject5({
  version: z_string5().min(1),
  path: z_string5().min(1)
});
var detected = z_strictObject5({
  path: z_string5().min(1),
  version: z_string5().min(1),
  source: z_enum3(["configured", "env", "path", "bundled"])
});
var mcp = z_strictObject5({
  hostSupports: z_boolean3(),
  registered: z_boolean3(),
  configured: z_boolean3(),
  status: z_string5(),
  name: z_string5()
});
var status2 = z_strictObject5({
  config: browserConfig,
  configPath: z_string5().optional(),
  configExists: z_boolean3(),
  platform: z_string5(),
  arch: z_string5(),
  bundled: bundled.optional(),
  installed: installed.optional(),
  user: detected.optional(),
  active: detected.optional(),
  resolution: z_enum3(["ready", "missing", "configured-invalid", "invalid", "outdated"]),
  updateAvailable: z_boolean3(),
  installing: z_boolean3(),
  mcp,
  error: z_string5().optional()
});
var emptyRequest3 = z_strictObject5({});
function codec4(schema, name3) {
  return { mode: "strict", typeSymbol: `ai-agent-engine-deepseek#${name3}`, create: () => schema };
}
var result2 = codec4(status2, "browserStatus");
var methods = [
  { method: "getStatus", request: emptyRequest3, name: "getBrowserStatusRequest" },
  { method: "saveConfig", request: browserConfig, name: "saveBrowserConfigRequest" },
  { method: "installBundled", request: emptyRequest3, name: "installBundledRequest" },
  { method: "restartMcp", request: emptyRequest3, name: "restartBrowserMcpRequest" }
];
var browserRpc = {
  package: "ai-agent-engine-deepseek",
  descriptors: methods.map((item) => ({
    id: `ai-agent-engine-deepseek#${namespace4}/${item.method}`,
    service: "aeBrowser",
    namespace: namespace4,
    method: item.method,
    invocation: { kind: "direct" },
    parameters: [{ name: "request", wire: "request", source: "json", codec: codec4(item.request, item.name) }],
    result: { ...result2, typeSymbol: `ai-agent-engine-deepseek#${item.method}Result` }
  }))
};

// src/rpc.ts
var pluginRpc = {
  package: deletionRpc.package,
  descriptors: [
    ...deletionRpc.descriptors,
    ...rolesRpc.descriptors,
    ...compatibilityRpc.descriptors,
    ...updateRpc.descriptors,
    ...browserRpc.descriptors
  ]
};

// src/compatibility-service.ts
import { Remote, RemoteError, TypertRemoteService } from "@deepseek-ai/dsh-typert-protocol";
var _getStatus_dec, _a, _init;
var CompatibilityService = class extends (_a = TypertRemoteService, _getStatus_dec = [Remote("getStatus")], _a) {
  constructor(ctx, config) {
    super(ctx, "aeCompatibility");
    this.config = config;
    __runInitializers(_init, 5, this);
  }
  async getStatus(_request = {}) {
    if (this.ctx.invocation?.peer.principal.kind !== "owner") {
      throw new RemoteError("ae-compatibility/rejected", "Only the Host owner can inspect module status", {});
    }
    return structuredClone(this.config.statuses);
  }
};
_init = __decoratorStart(_a);
__decorateElement(_init, 1, "getStatus", _getStatus_dec, CompatibilityService);
__decoratorMetadata(_init, CompatibilityService);
__publicField(CompatibilityService, "inject", ["typert"]);

// src/index.ts
init_module_runtime();
init_host_plugins();

// src/preset-yaml.ts
import { parseDocument } from "yaml";
function isJsExpr(value) {
  return typeof value === "object" && value !== null && typeof value.__jsExpr === "string";
}
var jsExprTag = {
  tag: "tag:yaml.org,2002:js",
  resolve: (source) => ({ __jsExpr: source }),
  identify: isJsExpr,
  stringify: (item) => isJsExpr(item.value) ? item.value.__jsExpr : ""
};
function parsePresetRows(content) {
  const document = parseDocument(content, { customTags: [jsExprTag] });
  if (document.errors.length > 0) throw document.errors[0];
  return document.toJS();
}

// src/index.ts
var name2 = "ai-agent-engine";
var inject2 = ["typert"];
var Config2 = z2.object({
  engineering: z2.boolean().default(true),
  conversationManagement: z2.boolean().default(true).volatile(),
  maxMembers: z2.natural().min(1).default(8),
  rolesEnabled: z2.boolean().default(true).volatile(),
  rolesPath: z2.string().default(""),
  updateFeed: z2.string().default("")
});
async function apply2(ctx, config) {
  ctx.typert.register({
    package: pluginRpc.package,
    face: "host",
    schemas: [],
    model: { services: [], events: [], objects: [] },
    invocations: pluginRpc.descriptors
  });
  const statuses = initialModuleStatuses();
  ctx.on("loader/volatile-update", (paths) => {
    if (paths.some((path) => path.length === 1 && path[0] === "rolesEnabled")) {
      ctx.emit("ai-agent-engine/roles-updated");
    }
  });
  await ctx.plugin(CompatibilityService, { statuses });
  mountModule(ctx, "update", ["typert"], {}, statuses, async (scope) => {
    const { UpdateService: UpdateService2 } = await Promise.resolve().then(() => (init_update_service(), update_service_exports));
    await scope.plugin(UpdateService2, {
      pluginName: "ai-agent-engine-deepseek",
      feed: config.updateFeed,
      repository: "YaoGUanquan/ai-agent-engine-deepseek"
    });
  });
  mountModule(ctx, "roles", ["typert"], {}, statuses, async (scope) => {
    const { RoleCatalogService: RoleCatalogService2 } = await Promise.resolve().then(() => (init_roles_service(), roles_service_exports));
    await scope.plugin(RoleCatalogService2, {
      enabled: () => config.rolesEnabled.get(),
      rolesPath: config.rolesPath
    });
  });
  mountModule(ctx, "browser", ["typert"], {}, statuses, async (scope) => {
    const { BrowserService: BrowserService2 } = await Promise.resolve().then(() => (init_browser_service(), browser_service_exports));
    await scope.plugin(BrowserService2);
  });
  mountModule(ctx, "deletion", [
    "agents",
    "sessions",
    "sessionPersistence",
    "sessionQuery",
    "storageDomain",
    "workspaceRegistry",
    "typert",
    "remoteAccess"
  ], {}, statuses, async (scope) => {
    const { ConversationDeletion: ConversationDeletion2 } = await Promise.resolve().then(() => (init_conversation_deletion(), conversation_deletion_exports));
    await scope.plugin(ConversationDeletion2, {
      enabled: () => config.conversationManagement.get(),
      onUnsupported: () => {
        statuses.deletion = { state: "unavailable", reason: "storage" };
      }
    });
    if (statuses.deletion.state === "unavailable") throw new Error("Unsupported deletion storage");
  });
  if (!config.engineering) {
    statuses.engineering = { state: "unavailable" };
    return;
  }
  mountModule(ctx, "engineering", [
    "loader",
    "agentPresets",
    "agents",
    "sessions",
    "sessionPersistence",
    "sessionProjections",
    "subagents",
    "skills",
    "typert",
    "systemPrompt",
    "tools"
  ], {
    loader: ["entries"],
    agentPresets: ["readDocument", "composedPreset", "register"],
    agents: ["list", "get"],
    skills: ["registerProvider"],
    systemPrompt: ["section"],
    tools: ["register"]
  }, statuses, (scope) => installEngineering(scope, config, statuses));
}
async function installEngineering(ctx, config, statuses) {
  const [
    engineering,
    { installSkills: installSkills2 },
    { entryListProblem }
  ] = await Promise.all([
    Promise.resolve().then(() => (init_engineering(), engineering_exports)),
    Promise.resolve().then(() => (init_skills(), skills_exports)),
    import("@deepseek-ai/dsh-agent-preset-registry")
  ]);
  installSkills2(ctx);
  const configuredTeam = [...ctx.loader.entries()].some((entry) => ["@deepseek-ai/dsh-agent-team", "@deepseek-ai/dsh-experimental-agent-team"].includes(entry.options.name) && !entry.disabled);
  if (!ctx.get("agentTeams") && !configuredTeam) {
    await mountFirstPlugin(ctx, generationOrder(
      ctx,
      "@deepseek-ai/dsh-agent-team",
      "@deepseek-ai/dsh-experimental-agent-team"
    ).map((specifier) => ({
      specifier,
      // 0.3.0's official service rejects the removed maxMembers option.
      config: specifier === "@deepseek-ai/dsh-agent-team" ? {} : { maxMembers: config.maxMembers }
    })));
  }
  const standard = await ctx.agentPresets.readDocument("standard");
  const plugins = parsePresetRows(standard.content);
  const problem = entryListProblem(plugins);
  if (problem) throw new Error(`The Standard preset cannot be used as the engineering base: ${problem}`);
  const globalTeamTools = [...ctx.loader.entries()].some((entry) => ["@deepseek-ai/dsh-tool-agent-team", "@deepseek-ai/dsh-experimental-tool-agent-team"].includes(entry.options.name) && !entry.disabled);
  mountModule(ctx, "engineering", ["agentTeams"], {}, statuses, async (ready) => {
    await ready.plugin(engineering, {
      teamTools: !globalTeamTools,
      rolesEnabled: () => config.rolesEnabled.get(),
      rolesPath: config.rolesPath
    });
    await ready.effect(async () => ready.agentPresets.register({
      id: "ai-agent-engine",
      name: "AI Agent Engine",
      description: "\u6309\u9700\u7EC4\u961F\u7684\u5DE5\u7A0B\u534F\u4F5C\uFF1A\u9700\u6C42\u3001\u524D\u540E\u7AEF\u5B9E\u73B0\u4E0E\u5206\u5C42\u9A8C\u8BC1\u3002",
      plugins: [...plugins]
    }), "ai-agent-engine.preset()");
  });
  return false;
}
export {
  Config2 as Config,
  apply2 as apply,
  inject2 as inject,
  name2 as name
};
