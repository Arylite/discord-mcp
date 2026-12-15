import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ResultCache } from "../dist/cache.js";
import { createLogger } from "../dist/logger.js";
import { Metrics } from "../dist/metrics.js";
import { createServer } from "../dist/server.js";

const read = (path) => readFileSync(path, "utf8");
const json = (path) => JSON.parse(read(path));

function allToolNames() {
  const fake = { application: { id: "0" }, user: { id: "0" }, guilds: { cache: new Map() }, rest: {} };
  const config = { readOnly: false, toolsets: undefined, maxOutputChars: 1000 };
  return createServer({
    client: fake,
    config,
    resolve: {},
    cache: new ResultCache(0),
    logger: createLogger("silent"),
    metrics: new Metrics(),
  }).toolNames;
}

test("every manifest carries the same version", () => {
  const version = json("package.json").version;
  assert.equal(json("manifest.json").version, version);
  assert.match(readFileSync("src/server.ts", "utf8"), new RegExp(`version: "${version}"`));
  assert.equal(json(".claude-plugin/plugin.json").version, version);
  for (const plugin of json(".claude-plugin/marketplace.json").plugins) assert.equal(plugin.version, version);
});

test("plugin and MCPB manifests only reference declared user options", () => {
  const plugin = json(".claude-plugin/plugin.json");
  const used = [...JSON.stringify(plugin.mcpServers).matchAll(/\$\{user_config\.(\w+)\}/g)].map((m) => m[1]);
  assert.ok(used.length > 0);
  for (const key of used) assert.ok(key in plugin.userConfig, `plugin.json: ${key} is not declared in userConfig`);
  for (const [key, option] of Object.entries(plugin.userConfig)) {
    assert.deepEqual(
      Object.keys(option).filter(
        (k) => !["type", "title", "description", "required", "default", "sensitive"].includes(k),
      ),
      [],
      key,
    );
  }
  const mcpb = json("manifest.json");
  for (const [, key] of JSON.stringify(mcpb.server).matchAll(/\$\{user_config\.(\w+)\}/g)) {
    assert.ok(key in mcpb.user_config, `manifest.json: ${key} is not declared in user_config`);
  }
});

test("the bundle exists and is committed output of the current build entry", () => {
  assert.match(read("bundle/discord-mcp.mjs").slice(0, 400), /createRequire/);
});

test("tool names are unique, snake_case and short enough for every client", () => {
  const names = allToolNames();
  assert.equal(new Set(names).size, names.length);
  for (const name of names) assert.match(name, /^[a-z][a-z0-9_]{1,62}$/, name);
});

test("every tool has an access level reflected in its annotations and a real description", async () => {
  const { Client } = await import("@modelcontextprotocol/sdk/client/index.js");
  const { InMemoryTransport } = await import("@modelcontextprotocol/sdk/inMemory.js");
  const fake = { application: { id: "0" }, user: { id: "0" }, guilds: { cache: new Map() }, rest: {} };
  const config = { readOnly: false, toolsets: undefined, maxOutputChars: 1000 };
  const { server } = createServer({
    client: fake,
    config,
    resolve: {},
    cache: new ResultCache(0),
    logger: createLogger("silent"),
    metrics: new Metrics(),
  });
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "t", version: "0" });
  await Promise.all([server.connect(a), client.connect(b)]);
  const { tools } = await client.listTools();
  const banned = /\$ref|propertyNames|prefixItems|\$defs|oneOf/;
  for (const tool of tools) {
    assert.ok(tool.description && tool.description.length >= 10, `${tool.name}: description too short`);
    assert.ok(tool.annotations && typeof tool.annotations.readOnlyHint === "boolean", `${tool.name}: annotations`);
    assert.equal(tool.inputSchema.type, "object", tool.name);
    assert.doesNotMatch(
      JSON.stringify(tool.inputSchema),
      banned,
      `${tool.name}: schema keyword unsupported by some clients`,
    );
  }
  const destructive = tools.filter((t) => t.annotations.destructiveHint);
  assert.ok(destructive.length > 0 && destructive.every((t) => !t.annotations.readOnlyHint));
});

test("the skill only names tools that exist", () => {
  const known = new Set([...allToolNames(), "search_tools"]);
  const root = "skills/discord-server-admin";
  const files = [
    join(root, "SKILL.md"),
    ...readdirSync(join(root, "references")).map((f) => join(root, "references", f)),
  ];
  const unknown = [];
  for (const file of files) {
    for (const [, name] of read(file).matchAll(/`([a-z][a-z0-9]*(?:_[a-z0-9]+)+)`/g)) {
      const looksLikeTool =
        /^(get|list|create|edit|delete|send|set|add|remove|search|ban|kick|timeout|purge|lock|unlock|clone|reorder|bulk|pin|unpin|end|execute|discord|clear|prune|move|publish|crosspost|leave|consume|play|trigger|sync|read|fetch|clone)_/.test(
          name,
        );
      if (looksLikeTool && !/_(seconds|minutes|ids?)$/.test(name) && !known.has(name)) unknown.push(`${file}: ${name}`);
    }
  }
  assert.deepEqual(unknown, []);
});

test("skill frontmatter and linked references are valid", () => {
  const skill = read("skills/discord-server-admin/SKILL.md");
  assert.match(skill, /^---\nname: discord-server-admin\n/);
  for (const [, link] of skill.matchAll(/\]\((references\/[^)]+)\)/g)) {
    assert.doesNotThrow(() => read(join("skills/discord-server-admin", link)), link);
  }
});

test("the repository holds no personal paths or secrets", () => {
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (["node_modules", "dist", ".git", "bundle"].includes(entry.name)) continue;
      const path = join(dir, entry.name);
      entry.isDirectory() ? walk(path) : files.push(path);
    }
  };
  walk(".");
  const forbidden = [
    /C:\\Users\\(?!\w*path)/i,
    /\/Users\/[a-z]/,
    /\/home\/[a-z]/i,
    /AppData/,
    /[\w.-]+@(gmail|outlook|hotmail)\./i,
  ];
  const tokenShape = /[MNO][A-Za-z\d_-]{23,25}\.[\w-]{6}\.[\w-]{27,}/;
  for (const file of files) {
    if (file.endsWith("package-lock.json") || file.endsWith("repository.test.mjs")) continue;
    const text = read(file);
    for (const pattern of forbidden) assert.doesNotMatch(text, pattern, `${file} matches ${pattern}`);
    assert.doesNotMatch(text, tokenShape, `${file} looks like it contains a bot token`);
  }
});
