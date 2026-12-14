// src/engineering.ts
import z from "@deepseek-ai/schemastery";
import { readFile as readFile2 } from "node:fs/promises";

// src/role-catalog.ts
var BUILTIN_ROLES = [
  { id: "requirements", skill: "ae-grill", responsibility: "Resolve decisions that materially affect acceptance." },
  { id: "prototype", skill: "ae-spec", responsibility: "Turn requirements into reviewable prototypes using available Host surfaces, with revision-based offline delivery when needed." },
  { id: "frontend", skill: "ae-frontend", responsibility: "Implement accessible UI and all relevant interaction states." },
  { id: "backend", skill: "ae-backend", responsibility: "Implement compatible services, authorization and persistence." },
  { id: "unit-test", skill: "ae-unit-test", responsibility: "Exercise meaningful isolated behavior and regressions." },
  { id: "integration-test", skill: "ae-integration-test", responsibility: "Verify real cross-module contracts in isolation." },
  { id: "browser-test", skill: "ae-e2e-test", responsibility: "Verify requested user journeys with browser evidence." },
  { id: "e2e-engineer", skill: "ae-e2e-suite", responsibility: "Maintain suite infrastructure and CI when requested." }
];
var ROLE_ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
var ROUTE_TOKEN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
var REASONING_TOKEN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/;
var RESERVED = /* @__PURE__ */ new Set(["lead"]);
function isValidRoleId(id) {
  return typeof id === "string" && ROLE_ID.test(id) && !RESERVED.has(id);
}
function isNonEmptyString(value) {
  return typeof value === "string" && value.length > 0;
}
function routeField(row, name2, pattern, warn) {
  if (!(name2 in row)) return void 0;
  const value = row[name2];
  if (value === "") return "";
  if (typeof value !== "string" || !pattern.test(value)) {
    warn("Ignoring invalid %s on role overlay entry %o", name2, row.id);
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
function parseRolesFile(text, warn) {
  let parsed;
  try {
    parsed = JSON.parse(text);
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

// src/role-catalog-io.ts
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
function resolveRolesFilePath(rolesPath) {
  const explicit = rolesPath?.trim();
  if (explicit) return explicit;
  const home = process.env.DSH_HOME?.trim();
  if (!home) return void 0;
  return join(home, "ai-agent-engine", "roles.json");
}
async function resolveRoleCatalog(options) {
  const warn = options.warn ?? (() => void 0);
  const builtin = BUILTIN_ROLES.map((role) => ({ ...role }));
  if (!options.enabled) return { roles: builtin, source: "builtin" };
  const path = resolveRolesFilePath(options.path);
  if (!path) return { roles: builtin, source: "builtin" };
  let text;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    const code = error.code;
    if (code === "ENOENT") return { roles: builtin, source: "builtin", path };
    warn("Failed to read role overlay at %s (%s); using builtin roles", path, code ?? "error");
    return { roles: builtin, source: "builtin", path };
  }
  const overlay = parseRolesFile(text, warn);
  if (!overlay) return { roles: builtin, source: "builtin", path };
  return { roles: mergeRoleCatalog(builtin, overlay), source: "merged", path };
}

// src/host-plugins.ts
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join as join2 } from "node:path";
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
      const hostRequire = createRequire(join2(anchor, "package.json"));
      for (const name2 of ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh"]) {
        try {
          const manifest = JSON.parse(readFileSync(hostRequire.resolve(`${name2}/package.json`), "utf8"));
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

// src/engineering.ts
var name = "ai-agent-engine-engineering";
var inject = ["systemPrompt", "tools", "agents", "agentTeams", "agentPresets"];
var Config = z.object({
  teamTools: z.boolean().default(true),
  rolesEnabled: z.any().default(true),
  rolesPath: z.string().default("")
});
function rolesEnabledOf(config) {
  const value = config.rolesEnabled;
  if (typeof value === "function") return value();
  return value !== false;
}
async function buildEngineeringPolicy(config, warn) {
  const template = await readFile2(new URL("../prompts/lead.md", import.meta.url), "utf8");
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
  const installed = /* @__PURE__ */ new Map();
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
    for (const dispose of installed.values()) dispose();
    installed.clear();
  }, "ai-agent-engine.scopedPolicy()");
  const reconcile = (agent) => {
    if (initializing || disposed) return;
    const preset = ctx.agentPresets.composedPreset(agent.ctx);
    const enabled = preset === "standard" || preset === "ai-agent-engine";
    if (!enabled) {
      installed.get(agent)?.();
      installed.delete(agent);
    } else if (!installed.has(agent)) {
      installed.set(agent, agent.ctx.systemPrompt.section({
        name: "ai-agent-engine:engineering",
        order: 700,
        text: policy,
        interpolate: false
      }));
    }
  };
  const reconcileAll = () => {
    for (const agent of [...installed.keys()]) {
      installed.get(agent)?.();
      installed.delete(agent);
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
      installed.get(agent)?.();
      installed.delete(agent);
      reconcile(agent);
    }
  });
  ctx.on("agent/disposed", ({ agent }) => {
    installed.get(agent)?.();
    installed.delete(agent);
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
export {
  Config,
  apply,
  buildEngineeringPolicy,
  inject,
  name
};
