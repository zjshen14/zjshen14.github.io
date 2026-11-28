// Captures clean, hermetically isolated --demo UI screenshots from the real `./bin/hq` Go binary.
// Zero real Vault files or host Antigravity folders are ever touched or read.
// Run from the blogs repo root: node docs/capture_ui_screenshots.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';

const HQ_ROOT = path.resolve(process.env.HQ_ROOT || path.join('..', '..', 'agy', 'headquarter'));
const HQ_BIN = path.join(HQ_ROOT, 'bin', 'hq');
const OUT_DIR = path.resolve('public/images/screenshots');

fs.mkdirSync(OUT_DIR, { recursive: true });

const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'hq-blog-snap-'));
const fakeHome = path.join(tmpBase, 'home');
const vaultDir = path.join(tmpBase, 'vault');
const brainDir = path.join(fakeHome, '.gemini', 'antigravity', 'brain');
const artDir = path.join(brainDir, 'demo-fd-0001');
const appDataDir = path.join(fakeHome, '.gemini', 'antigravity');
const cfgDir = path.join(fakeHome, '.gemini', 'config');

fs.mkdirSync(artDir, { recursive: true });
fs.mkdirSync(cfgDir, { recursive: true });

const isoToday = new Date().toISOString().slice(0, 10);
const tsHoursAgo = (h) => new Date(Date.now() - h * 3600_000).toISOString();
const tsDaysAgo = (d, h = 14) => {
  const dt = new Date(Date.now() - d * 86400_000);
  dt.setUTCHours(h, 15, 0, 0);
  return dt.toISOString();
};

// Strip inherited Antigravity / HQ runtime & Language Server env vars so `--demo` runs
// remain hermetically isolated from the live desktop Antigravity IDE / LS / relay.
const STRIPPED_RUNTIME_VARS = [
  'ANTIGRAVITY_LS_ADDRESS',
  'ANTIGRAVITY_CSRF_TOKEN',
  'ANTIGRAVITY_AGENTAPI_EXE',
  'ANTIGRAVITY_CONVERSATION_ID',
  'ANTIGRAVITY_PROJECT_ID',
  'ANTIGRAVITY_TRAJECTORY_ID',
  'ANTIGRAVITY_SIDECAR_WEB_PORT',
  'ANTIGRAVITY_SIDECAR_UI_TOKEN',
  'ANTIGRAVITY_SOURCE_METADATA',
  'ANTIGRAVITY_CREDENTIAL_SCOPE',
  'ANTIGRAVITY_PLUGIN_SHIM_DIR'
];

const env = { ...process.env };
for (const k of Object.keys(env)) {
  if (
    k.startsWith('ANTIGRAVITY_') ||
    k.startsWith('AGY_') ||
    (k.startsWith('HQ_') && k !== 'HQ_ROOT')
  ) {
    delete env[k];
  }
}
for (const k of STRIPPED_RUNTIME_VARS) {
  delete env[k];
}
Object.assign(env, {
  HOME: fakeHome,
  HQ_VAULT_DIR: vaultDir,
  HQ_BRAIN_DIR: brainDir,
  ANTIGRAVITY_APP_DATA_DIR: appDataDir,
  ANTIGRAVITY_CONFIG_DIR: cfgDir,
  ANTIGRAVITY_PLUGIN_SHIM_DIR: '/nonexistent-hq-sentinel',
  HQ_GEMINI_DIR: path.join(fakeHome, '.gemini'),
  NO_COLOR: '1'
});

function runHQ(args) {
  return execFileSync(HQ_BIN, args, { cwd: HQ_ROOT, env, encoding: 'utf8' });
}

// Lightweight CDP WebSocket helper using Node 24's built-in global WebSocket
class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', reject);
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evalJS(expr) {
    const res = await this.send('Runtime.evaluate', { expression: `(() => {\n${expr}\n})()`, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) {
      throw new Error(`JS error: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result ? res.result.value : undefined;
  }
  async setViewport(width, height, mobile = false) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 2,
      mobile
    });
  }
  async goto(url) {
    await this.send('Page.navigate', { url });
    await new Promise(r => setTimeout(r, 900));
  }
  async screenshot(outFile, clip = null) {
    const params = { format: 'png', fromSurface: true };
    if (clip) {
      params.clip = { x: 0, y: clip.y, width: clip.width, height: clip.height, scale: 1 };
      params.captureBeyondViewport = true;
    }
    const { data } = await this.send('Page.captureScreenshot', params);
    fs.writeFileSync(outFile, Buffer.from(data, 'base64'));
  }
  close() {
    this.ws.close();
  }
}

async function seedSyntheticVault() {
  runHQ(['init', '--demo']);

  // Clear demo inbox drop file & seed today's dated quota ledger (`quota-YYYY-MM-DD.json`) so Ops tab displays realistic 1/15 heartbeat telemetry
  fs.rmSync(path.join(vaultDir, 'inbox'), { recursive: true, force: true });
  fs.mkdirSync(path.join(vaultDir, 'inbox'), { recursive: true });
  const qPath = path.join(vaultDir, 'memory', `quota-${isoToday}.json`);
  fs.writeFileSync(qPath, JSON.stringify({
    date: isoToday,
    spawnsToday: 2,
    autoSpawnsToday: 1,
    interactiveSpawnsToday: 1,
    maxDailySpawns: 15,
    lastHeartbeatAt: tsHoursAgo(0.1),
    lastStatus: 'HEARTBEAT OK · 1/15 background spawns (gemini-2.5-flash)'
  }, null, 2));

  // Claim synthetic Front Desk so hq_console_live.html + ArtifactDir match realistic state
  runHQ(['claim-desk', '--conv=demo-fd-0001']);

  // Overwrite vault/memory/tasks.json cleanly so NO init --demo legacy codenames or parent conv IDs appear in console-work.png
  const cleanTasks = [
    {
      taskSlug: 'web-fix-pr279',
      title: '[Subagent:web-app] Fix token retry jitter under HTTP 429',
      kind: 'subagent',
      scope: 'web-app',
      tier: 'standard',
      model: 'gemini-2.5-flash',
      parentConversationId: 'demo-fd-0001',
      worktreeDir: '/workspace/demo/web-app-fix-pr279',
      conversationId: 'demo-sub-pr279',
      turnCount: 3,
      createdAt: tsHoursAgo(2.2),
      lastUpdatedAt: tsHoursAgo(0.2),
      lastSummary: 'Patched retry jitter test suite; PR #279 checks green.',
      status: 'active'
    },
    {
      taskSlug: 'edge-rollout-audit',
      title: '[Task:edge] Review Q4 Cutover Rollback Criteria RFC',
      kind: 'task',
      scope: 'edge',
      tier: 'deep',
      model: 'gemini-2.5-pro',
      worktreeDir: '/workspace/demo/edge-proxy-cutover',
      conversationId: 'demo-rfc-0042',
      turnCount: 4,
      pinned: true,
      createdAt: tsHoursAgo(4.0),
      lastUpdatedAt: tsHoursAgo(0.1),
      lastSummary: 'Verified US-West ingress hysteresis thresholds and 5xx abort criteria.',
      status: 'active'
    }
  ];
  fs.writeFileSync(path.join(vaultDir, 'memory', 'tasks.json'), JSON.stringify(cleanTasks, null, 2));

  // Enrich synthetic Memory & Profile (1 private field proves CLI-only omission in HTML!)
  runHQ(['memory', 'add-fact', '--verified', '--pinned', '--topic=swe', '--scope=repo:edge-proxy', '--statement=Run integration canary smoke checks against staging before shifting >25% ingress weight.']);
  const tomorrow = new Date(Date.now() + 36 * 3600_000).toISOString().slice(0, 10) + 'T17:00:00Z';
  runHQ(['memory', 'add-fact', '--verified', '--topic=release', '--scope=domain:ops', `--expires=${tomorrow}`, '--statement=Temporary freeze window on non-critical ingress migrations ends Friday at 17:00 UTC.']);
  runHQ(['memory', 'profile', 'set', '--section=addresses', '--key=demo_city', '--value=San Francisco (Sample Only)']);

  // Synthetic entity dossier
  fs.mkdirSync(path.join(vaultDir, 'memory', 'entities'), { recursive: true });
  fs.writeFileSync(path.join(vaultDir, 'memory', 'entities', 'alex-rivera-demo.md'), `# Alex Rivera (Demo Contact)

- Kind: collaborator
- Context: Lead oncomer for Q4 Edge Proxy Cutover (synthetic demo contact)
- Emails: \`alex-demo@example.com\`
- Handles: \`@alex-demo\`
- Spaces: \`Engineering Core (Demo)\`
- Notes: Prefers 3-bullet status recaps before Friday cutover checks.
`);

  // Synthetic Decision Card + Idea backlog item in outbox
  runHQ([
    'outbox', 'add',
    '--tier=interrupt',
    '--scope=release',
    '--skill=swe-pulse',
    '--title=Shift US-West edge canary traffic from 10% -> 50%?',
    '--summary=Staging telemetry shows p99 latency down 18% with 0.01% error rate across the past 4 hours.',
    '--decisions-json=[{"id":"promote-50","label":"Open 50% Canary Subagent","kind":"spawn_investigation","skillSlug":"swe-pulse","scope":"release","recommended":true},{"id":"hold-10","label":"Hold at 10% (Handled)","kind":"dismiss_handled"}]'
  ]);
  runHQ([
    'outbox', 'add',
    '--tier=ideas_feed',
    '--scope=swe',
    '--skill=living',
    '--title=Compile weekly dependency license & SBOM drift check into a Living Space',
    '--summary=Notice 3 transitive Go/npm bumps queued this week; could refresh automatically via dataSources.'
  ]);

  // Seed synthetic workspace ledger (`workspaces.json`) for the Work tab
  const wsLedger = {
    schema_version: 1,
    entries: {
      'core/git-worktree:ws-web-279': {
        provider: 'core/git-worktree',
        workspace_id: 'ws-web-279',
        name: 'web-app-fix-pr279',
        root: '/workspace/demo/web-app-fix-pr279',
        ownership: 'owned',
        writer_task: 'web-fix-pr279',
        lease_enforced: true,
        bound_tasks: ['web-fix-pr279'],
        status: {
          state: 'clean',
          base: 'origin/main',
          refreshed_at: tsHoursAgo(0.2),
          changes: [{ id: 'PR #279', state: 'checks_passing', title: 'Fix token retry jitter under HTTP 429', url: 'https://github.com/example/web-app/pull/279' }]
        }
      },
      'core/git-worktree:ws-edge-cutover': {
        provider: 'core/git-worktree',
        workspace_id: 'ws-edge-cutover',
        name: 'edge-proxy-cutover',
        root: '/workspace/demo/edge-proxy-cutover',
        ownership: 'owned',
        writer_task: 'edge-rollout-audit',
        lease_enforced: true,
        bound_tasks: ['edge-rollout-audit'],
        status: {
          state: 'dirty',
          base: 'origin/main',
          refreshed_at: tsHoursAgo(0.1),
          changes: [{ id: 'PR #312', state: 'review_required', needs_owner: true, title: 'Add health-check hysteresis for US-West ingress', url: 'https://github.com/example/edge-proxy/pull/312' }]
        }
      }
    }
  };
  fs.writeFileSync(path.join(vaultDir, 'memory', 'workspaces.json'), JSON.stringify(wsLedger, null, 2));

  // Add realistic armed trigger + an intentionally stale ad-hoc chat cron (TaskID omitted so ReconcileFrontDeskSchedules preserves it!)
  const writeFrontDeskWithCrons = () => {
    const fdPath = path.join(vaultDir, 'memory', 'front_desk.json');
    const fdData = JSON.parse(fs.readFileSync(fdPath, 'utf8'));
    fdData.armedTriggers = {
      'gmail-inbox-watch': { id: 'gmail-inbox-watch', taskId: 'task-demo-1', cron: '*/15 7-22 * * *', skill: 'inbox-triage', armedAt: tsHoursAgo(5) }
    };
    fdData.adHocCrons = [
      { cron: '0 */4 * * *', summary: '[Demo] Check temporary launch staging metrics (prior Front Desk conv)', armedAt: tsDaysAgo(4) }
    ];
    fs.writeFileSync(fdPath, JSON.stringify(fdData, null, 2));
  };
  writeFrontDeskWithCrons();

  // Seed synthetic multi-model / disjoint subagent telemetry across 7 days (public models only!)
  const seedConv = (convId, model, turns, dayOffset, hourUtc, parentStepsFn) => {
    const dir = path.join(brainDir, convId, '.system_generated', 'logs');
    fs.mkdirSync(dir, { recursive: true });
    const lines = parentStepsFn();
    const txPath = path.join(dir, 'transcript.jsonl');
    fs.writeFileSync(txPath, lines.map(l => JSON.stringify(l)).join('\n') + '\n');

    const dateStr = tsDaysAgo(dayOffset, hourUtc).slice(0, 10);
    const jDir = path.join(vaultDir, 'memory', 'journal', dateStr);
    fs.mkdirSync(jDir, { recursive: true });
    for (let t = 0; t < turns.length; t++) {
      const ts = dayOffset === 0 ? tsHoursAgo(turns[t].hoursAgo ?? 1) : tsDaysAgo(dayOffset, hourUtc + t);
      fs.writeFileSync(path.join(jDir, `${convId}-${t + 1}.json`), JSON.stringify({
        timestamp: ts,
        conversationId: convId,
        executionNum: t + 1,
        transcriptPath: txPath,
        modelName: turns[t].model || model,
        stepStartIdx: turns[t].startIdx,
        stepCount: turns[t].count,
        stepCountTotal: lines.length,
        toolErrorCount: 0,
        turnErrorCount: 0,
        userPrompt: turns[t].prompt
      }));
    }
  };

  // Front Desk: 148k context tokens (sits nicely between 120k warn and 180k crit ticks!) + spawns 2 subagents
  seedConv('demo-fd-0001', 'gemini-2.5-flash', [
    { prompt: '[Sample] Check afternoon schedule and review ACME Q3 margin note', model: 'gemini-2.5-flash', startIdx: 0, count: 4, hoursAgo: 2.5 },
    { prompt: '[Sample] Dispatch edge-proxy fix & PR #279 retry hardening in worktrees', model: 'gemini-2.5-pro', startIdx: 4, count: 4, hoursAgo: 0.4 }
  ], 0, 10, () => [
    { step_index: 0, type: 'USER_INPUT', source: 'USER_EXPLICIT', created_at: tsHoursAgo(2.5), content: 'Check afternoon schedule and review ACME Q3 margin note' },
    { step_index: 1, type: 'PLANNER_RESPONSE', source: 'MODEL', created_at: tsHoursAgo(2.4), input_tokens: 18500, cache_read_tokens: 96000, output_tokens: 420, content: 'Calendar open at 14:00.' },
    { step_index: 2, type: 'USER_INPUT', source: 'USER_EXPLICIT', created_at: tsHoursAgo(1.2), content: 'Summarize ACME filing & stage alert' },
    { step_index: 3, type: 'PLANNER_RESPONSE', source: 'MODEL', created_at: tsHoursAgo(1.1), input_tokens: 14200, cache_read_tokens: 118000, output_tokens: 680, content: 'Staged approval prop-demo-acme-q3-alert.' },
    { step_index: 4, type: 'USER_INPUT', source: 'USER_EXPLICIT', created_at: tsHoursAgo(0.45), content: 'Dispatch edge-proxy & retry fixes in worktrees' },
    { step_index: 5, type: 'PLANNER_RESPONSE', source: 'MODEL', created_at: tsHoursAgo(0.4), input_tokens: 12000, cache_read_tokens: 136000, output_tokens: 890, tool_calls: [{ id: 's1', name: 'invoke_subagent', args: { Role: '[standard] edge: Ingress Hysteresis Fix', Model: 'flash', TypeName: 'self', Prompt: 'Implement hysteresis in PR #312' } }] },
    { step_index: 6, type: 'GENERIC', source: 'SYSTEM', created_at: tsHoursAgo(0.39), content: 'Created the following subagent:\n{\n  "conversationId": "demo-sub-edge-01"\n}' },
    { step_index: 7, type: 'PLANNER_RESPONSE', source: 'MODEL', created_at: tsHoursAgo(0.35), input_tokens: 4100, cache_read_tokens: 144000, output_tokens: 510, content: 'Dispatched workers in isolated worktrees.' }
  ]);

  seedConv('demo-sub-edge-01', 'gemini-2.5-flash', [
    { prompt: 'Implement health-check hysteresis for US-West ingress in PR #312', model: 'gemini-2.5-flash', startIdx: 0, count: 2, hoursAgo: 0.38 }
  ], 0, 11, () => [
    { step_index: 0, type: 'USER_INPUT', source: 'USER_EXPLICIT', created_at: tsHoursAgo(0.38), content: 'Implement health-check hysteresis for US-West ingress' },
    { step_index: 1, type: 'PLANNER_RESPONSE', source: 'MODEL', created_at: tsHoursAgo(0.3), input_tokens: 16400, cache_read_tokens: 84000, output_tokens: 1920, content: 'Patched ingress checker & updated unit tests.' }
  ]);

  seedConv('demo-rfc-0042', 'claude-sonnet-4-5', [
    { prompt: '[Task:edge] Review Q4 Cutover Rollback Criteria RFC', model: 'claude-sonnet-4-5', startIdx: 0, count: 2, hoursAgo: 1.5 }
  ], 0, 12, () => [
    { step_index: 0, type: 'USER_INPUT', source: 'USER_EXPLICIT', created_at: tsHoursAgo(1.5), content: 'Review Q4 Cutover Rollback Criteria RFC' },
    { step_index: 1, type: 'PLANNER_RESPONSE', source: 'MODEL', created_at: tsHoursAgo(1.3), input_tokens: 22000, cache_read_tokens: 112000, output_tokens: 2400, content: 'Validated 5xx abort criteria & canary timing.' }
  ]);

  // Seed prior 5 days for non-empty 7d SVG chart bars
  for (const [d, tok] of [[1, 31000], [2, 54000], [3, 24000], [4, 46000], [5, 19000]]) {
    const cid = `demo-hist-day${d}`;
    seedConv(cid, d % 2 === 0 ? 'gemini-2.5-pro' : 'gemini-2.5-flash', [
      { prompt: `[Sample] Historical run day -${d}`, startIdx: 0, count: 2 }
    ], d, 13, () => [
      { step_index: 0, type: 'USER_INPUT', source: 'USER_EXPLICIT', created_at: tsDaysAgo(d, 13), content: `Historical sample day -${d}` },
      { step_index: 1, type: 'PLANNER_RESPONSE', source: 'MODEL', created_at: tsDaysAgo(d, 13), input_tokens: tok, cache_read_tokens: tok * 4, output_tokens: 1200, content: 'Done.' }
    ]);
  }

  // Create synthetic Goal + Milestones + 3-State Checklist (`open` | `confirmed` | `skipped` tombstone)
  runHQ(['goals', 'add', '--slug=q4-edge-cutover', '--title=Q4 Edge Proxy Cutover (Demo)', '--scope=engineering', '--target=2026-12-05', '--space=q4-edge-cutover']);
  const m1 = JSON.parse(runHQ(['goals', 'milestone', '--goal=q4-edge-cutover', '--title=Freeze main & verify US-West staging', '--json'])).milestone.id;
  const m2 = JSON.parse(runHQ(['goals', 'milestone', '--goal=q4-edge-cutover', '--title=Verify 0.01% error budget under canary', '--json'])).milestone.id;
  runHQ(['goals', 'milestone', '--goal=q4-edge-cutover', '--title=Promote global mesh to 50%']);
  runHQ(['goals', 'check-off', '--goal=q4-edge-cutover', `--milestone=${m1}`]);
  runHQ(['goals', 'check-off', '--goal=q4-edge-cutover', `--milestone=${m2}`]);
  runHQ(['goals', 'checklist', 'add', '--goal=q4-edge-cutover', '--id=chk-rc1', '--title=Freeze main branch and tag rc1 release', '--tag=gate', '--group=us-west', '--status=confirmed', '--ref=tag:v0.9-rc1', '--note=Signed release tag verified']);
  runHQ(['goals', 'checklist', 'add', '--goal=q4-edge-cutover', '--id=chk-hyst', '--title=Verify p99 latency & hysteresis in US-West staging', '--tag=slo', '--group=us-west', '--status=confirmed', '--ref=PR #312', '--note=38 ms p99 measured (0.01% 5xx)']);
  runHQ(['goals', 'checklist', 'add', '--goal=q4-edge-cutover', '--id=chk-mesh50', '--title=Shift global traffic from 10% canary to 50% mesh', '--tag=rollout', '--group=eu-central', '--cutoff=2026-12-02T18:00:00Z']);
  runHQ(['goals', 'checklist', 'add', '--goal=q4-edge-cutover', '--id=chk-legacy', '--title=Archive legacy single-region fallback listeners', '--tag=cleanup', '--group=apac']);
  runHQ(['goals', 'checklist', 'skip', '--goal=q4-edge-cutover', '--id=chk-legacy', '--reason=Deferred until Jan stabilization window']);

  // Build synthetic bilingual Living Space (`q4-edge-cutover`) showcasing all flagship interactive components
  const spacePath = path.join(tmpBase, 'space-demo.json');
  const spaceDoc = {
    schemaVersion: 1,
    slug: 'q4-edge-cutover',
    theme: 'heritage',
    goalSlug: 'q4-edge-cutover',
    locales: ['en', 'zh'],
    localeLabels: { en: 'English', zh: '中文' },
    heroBadge: { en: 'SYNTHETIC DEMO · LIVE INFRA PLAN', zh: '内置样例 · 发布作战面板' },
    title: { en: 'Q4 Edge Proxy Cutover (Demo)', zh: 'Q4 边缘网关切换作战室（演示）' },
    subtitle: {
      en: 'Compiled in 0 LLM tokens from structured space.json — interactive topology map, sortable region benchmarks & goal-synced readiness',
      zh: '由结构化 space.json 在 0 模型 Token 下确定性编译 —— 含交互式拓扑图、可排序区域对比表与 Goal 双向联动清单'
    },
    perspectives: [
      { id: 'eng', label: { en: 'Engineering Detail', zh: '工程实施视角' } },
      { id: 'exec', label: { en: 'Executive Summary', zh: '负责人概览' } }
    ],
    groups: ['us-west', 'eu-central', 'apac'],
    dataSources: [
      { id: 'ds-ws', kind: 'hq_builtin', target: 'workspaces' }
    ],
    blocks: [
      {
        id: 'readiness-kpis',
        type: 'kpi_strip',
        title: { en: 'Cutover Readiness & Active Benchmarks', zh: '上线就绪度与核心指标' },
        countdownAt: '2026-12-05T17:00:00Z',
        countdownLabel: { en: 'Cutover Window', zh: '切换倒计时' },
        showReadiness: true,
        metrics: [
          { label: { en: 'Canary Weight', zh: '灰度流量占比' }, value: { en: '25% Live', zh: '25% 切流中' }, tone: 'accent' },
          { label: { en: 'US-West p99', zh: '美西延迟 p99' }, value: { en: '38 ms (-18%)', zh: '38 ms (-18%)' }, tone: 'ok' },
          { label: { en: '5xx Error Budget', zh: '5xx 错误率预算' }, value: { en: '0.01% (< 0.1%)', zh: '0.01% (< 0.1%)' }, tone: 'ok' }
        ]
      },
      {
        id: 'topology-map',
        type: 'interactive_map',
        title: { en: 'Rollout Traffic Topology (Click Pins)', zh: '灰度流量拓扑路线图（点击图钉查看阶段详情）' },
        map: {
          viewBox: '0 0 800 300',
          legend: [
            { en: 'Burgundy: Edge Ingress', zh: '绛红：边缘接入' },
            { en: 'Forest: Core Mesh', zh: '青翠：核心路由网格' },
            { en: 'Gold: Global Canary', zh: '鎏金：跨境灰度区' }
          ],
          zones: [
            { x: 28, y: 28, w: 215, h: 244, label: { en: 'US-West Ingress', zh: 'US-West 边缘入口' }, tone: 'accent' },
            { x: 292, y: 28, w: 216, h: 244, label: { en: 'Core Proxy Mesh', zh: 'Core 核心代理网格' }, tone: 'ok' },
            { x: 556, y: 28, w: 216, h: 244, label: { en: 'EU + APAC Relay', zh: 'EU + APAC 远端中继' }, tone: 'gold' }
          ],
          paths: [
            { points: '135,145 400,115 664,110', tone: 'accent', dashed: false },
            { points: '400,115 664,205', tone: 'warn', dashed: true }
          ],
          pins: [
            {
              id: 'pin-ingress',
              number: 1,
              x: 135,
              y: 145,
              group: 'us-west',
              perspectives: ['eng', 'exec'],
              tone: 'accent',
              title: { en: 'Stage 1: US-West Ingress Hysteresis', zh: '阶段 1：US-West 入口防抖策略' },
              subtitle: { en: 'PR #312 landed · 25% live traffic', zh: 'PR #312 已合入 · 当前承载 25% 实网流量' },
              meta: { en: 'p99: 38 ms', zh: 'p99: 38 ms' },
              body: {
                en: 'Prevents flapping downstream drain events during brief health-check jitter while preserving < 2s failover.',
                zh: '在短时健康检查抖动期间防止后端摘除震荡，同时保证 2 秒内快速故障切换。'
              },
              tip: { en: 'Verify `hq status` confirms PR #312 green checks before Stage 2.', zh: '进入阶段 2 前确保 `hq status` 中 PR #312 检查全绿。' }
            },
            {
              id: 'pin-mesh',
              number: 2,
              x: 400,
              y: 115,
              group: 'us-west',
              perspectives: ['eng', 'exec'],
              tone: 'ok',
              title: { en: 'Stage 2: Core Prefix-Cache Mesh Routing', zh: '阶段 2：Core 核心网关与连接复用池' },
              subtitle: { en: '94.2% warm TLS session reuse · 0 dropped packets', zh: '94.2% TLS 长连接复用率 · 零丢包' },
              meta: { en: 'Ready for 50%', zh: '可升至 50%' },
              body: {
                en: 'Routes regional edge pops into consistent backend shard pools without cold TCP handshakes under burst load.',
                zh: '把各区域入口稳态收敛至一致性后端池，高并发突发期免于冷建连震荡。'
              },
              tip: { en: 'Tap Promote 50% in HQ Console Needs Me or checklist below when ready.', zh: '确认无误后，可在控制台 Needs Me 或下方清单确认升量 50%。' }
            },
            {
              id: 'pin-eu',
              number: 3,
              x: 664,
              y: 110,
              group: 'eu-central',
              perspectives: ['eng'],
              tone: 'gold',
              title: { en: 'Stage 3: EU-Central Canary Window', zh: '阶段 3：EU-Central 欧洲灰度窗口' },
              subtitle: { en: 'Scheduled Dec 2 · Strict TLS pinning', zh: '计划 12 月 2 日开启 · 严格证书校验' },
              meta: { en: 'p99: 46 ms', zh: 'p99: 46 ms' },
              body: {
                en: 'Carries 10% shadow replay for 6 hours before user-facing DNS weight flips.',
                zh: '先切 10% 影子回放观察 6 小时，再正式切换用户侧权重。'
              }
            },
            {
              id: 'pin-apac',
              number: 4,
              x: 664,
              y: 205,
              group: 'apac',
              perspectives: ['eng'],
              tone: 'warn',
              title: { en: 'Stage 4: APAC Multi-Region Relay Fallback', zh: '阶段 4：APAC 亚太多活备用中继' },
              subtitle: { en: 'Staged after Stage 3 SLO check', zh: '待阶段 3 SLO 达标后触发' },
              meta: { en: 'p99: 71 ms', zh: 'p99: 71 ms' },
              body: {
                en: 'Keeps read replicas warm across Tokyo/Singapore PoPs before retiring old single-region listeners.',
                zh: '在注销旧单区域监听器之前，保持东京/新加坡节点热备读副本在线。'
              }
            }
          ]
        }
      },
      {
        id: 'checklist',
        type: 'checklist_ledger',
        title: { en: 'Cutover Gate Checklist (Synced to q4-edge-cutover)', zh: '上线卡点清单（双向同步 Goals 账本）' },
        items: [
          { id: 'chk-rc1', title: { en: 'Freeze main branch and tag rc1 release', zh: '冻结主分支并打 rc1 发布标签' }, tag: 'gate', status: 'confirmed', group: 'us-west', statusNote: { en: 'Signed release tag verified', zh: '已签名验证 rc1 标签' } },
          { id: 'chk-hyst', title: { en: 'Verify p99 latency & hysteresis in US-West staging', zh: '验证 US-West 预发 p99 延迟与防抖阈值' }, tag: 'slo', status: 'confirmed', group: 'us-west', statusNote: { en: '38 ms p99 measured', zh: '实测 p99 38 ms' } },
          { id: 'chk-mesh50', title: { en: 'Shift global traffic from 10% canary to 50% mesh', zh: '将全局流量从 10% 灰度推至 50%' }, tag: 'rollout', status: 'open', group: 'eu-central', cutoffAt: '2026-12-02T18:00:00Z' },
          { id: 'chk-legacy', title: { en: 'Archive legacy single-region fallback listeners', zh: '下线归档老版单区域备用监听器' }, tag: 'cleanup', status: 'skipped', group: 'apac', skipReason: { en: 'Deferred until Jan stabilization window', zh: '延后至一月稳定窗口统一清理' } }
        ]
      },
      {
        id: 'region-matrix',
        type: 'comparison_table',
        title: { en: 'Regional POP Telemetry (Click Headers to Sort)', zh: '区域边缘节点对照表（点击表头可客户端排序）' },
        columns: [
          { en: 'Region', zh: '区域节点' },
          { en: 'Canary %', zh: '灰度比例' },
          { en: 'p99 Latency', zh: 'p99 延迟' },
          { en: 'Error Rate', zh: '错误率' },
          { en: 'Gate Status', zh: '卡点状态' }
        ],
        rows: [
          { group: 'us-west', perspectives: ['eng', 'exec'], badge: 'PASS', cells: [{ en: 'US-West (SJC)', zh: 'US-West (SJC)' }, { en: '25%', zh: '25%' }, { en: '38 ms', zh: '38 ms' }, { en: '0.01%', zh: '0.01%' }, { en: 'Confirmed', zh: '已确认' }] },
          { group: 'eu-central', perspectives: ['eng', 'exec'], badge: 'CANARY', cells: [{ en: 'EU-Central (FRA)', zh: 'EU-Central (FRA)' }, { en: '10%', zh: '10%' }, { en: '46 ms', zh: '46 ms' }, { en: '0.02%', zh: '0.02%' }, { en: 'Scheduled', zh: '排期中' }] },
          { group: 'apac', perspectives: ['eng'], badge: 'SHADOW', cells: [{ en: 'APAC (TYO/SIN)', zh: 'APAC (东京/新加坡)' }, { en: '5%', zh: '5%' }, { en: '71 ms', zh: '71 ms' }, { en: '0.03%', zh: '0.03%' }, { en: 'Monitoring', zh: '影子观测' }] }
        ]
      },
      {
        id: 'lat-bars',
        type: 'metric_bars',
        title: { en: 'SLO Headroom Against Warn / Crit Cutoffs', zh: '区域延迟与 Warn / Crit 阈值余量' },
        bars: [
          { label: { en: 'US-West Ingress (Target <= 60 ms)', zh: 'US-West 入口 (目标 <= 60 ms)' }, value: { en: '38 ms', zh: '38 ms' }, pct: 38, warnMarkerPct: 60, critMarkerPct: 85, tone: 'ok', group: 'us-west' },
          { label: { en: 'EU-Central Mesh (Target <= 60 ms)', zh: 'EU-Central 网格 (目标 <= 60 ms)' }, value: { en: '46 ms', zh: '46 ms' }, pct: 46, warnMarkerPct: 60, critMarkerPct: 85, tone: 'accent', group: 'eu-central' },
          { label: { en: 'APAC Multi-POP Relay (Budget <= 85 ms)', zh: 'APAC 跨区中继 (红线 <= 85 ms)' }, value: { en: '71 ms', zh: '71 ms' }, pct: 71, warnMarkerPct: 60, critMarkerPct: 85, tone: 'warn', group: 'apac' }
        ]
      }
    ]
  };
  fs.writeFileSync(spacePath, JSON.stringify(spaceDoc, null, 2));
  runHQ(['space', 'create', `--from-json=${spacePath}`]);

  // Compile both Markdown CONSOLE.md and StaticMode hq_console_live.html into sandbox artifact dir,
  // then re-apply synthetic stale chat cron so status transcript sweep doesn't prune the demo cron row!
  runHQ(['status']);
  writeFrontDeskWithCrons();
}

async function run() {
  let webProc = null;
  let chromeProc = null;
  let cdp = null;
  try {
    await seedSyntheticVault();

    // Launch real `hq webui` in `--dry-run` mode on ephemeral loopback port 4299
    webProc = spawn(HQ_BIN, ['webui', '--addr=127.0.0.1:4299', '--dry-run'], { cwd: HQ_ROOT, env, stdio: 'pipe' });
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch('http://127.0.0.1:4299/api/state');
        if (res.ok) break;
      } catch {}
      await new Promise(r => setTimeout(r, 150));
    }

    // Launch Chrome headless with CDP
    const chromeUserDir = path.join(tmpBase, 'chrome-prof');
    fs.mkdirSync(chromeUserDir, { recursive: true });
    chromeProc = spawn('/usr/bin/google-chrome', [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--remote-debugging-port=9298',
      `--user-data-dir=${chromeUserDir}`,
      '--hide-scrollbars',
      'about:blank'
    ], { stdio: 'ignore' });

    let wsUrl = null;
    for (let i = 0; i < 40; i++) {
      try {
        const listRes = await fetch('http://127.0.0.1:9298/json/list');
        if (listRes.ok) {
          const pages = await listRes.json();
          const p = pages.find(x => x.type === 'page');
          if (p && p.webSocketDebuggerUrl) {
            wsUrl = p.webSocketDebuggerUrl;
            break;
          }
        }
      } catch {}
      await new Promise(r => setTimeout(r, 150));
    }
    if (!wsUrl) throw new Error('Chrome CDP endpoint not ready');

    cdp = new CDPClient(wsUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    // === 1. DESKTOP HQ CONSOLE LIVE (5 TABS) ===
    await cdp.setViewport(1140, 880, false);
    await cdp.goto('http://127.0.0.1:4299/');
    await new Promise(r => setTimeout(r, 700));
    await cdp.screenshot(path.join(OUT_DIR, 'console-needs-me.png'));

    await cdp.evalJS(`document.querySelector('[data-tab="work"]').click()`);
    await new Promise(r => setTimeout(r, 350));
    const workH = await cdp.evalJS(`return Math.min(1160, Math.max(820, Math.ceil(document.documentElement.scrollHeight)));`);
    await cdp.screenshot(path.join(OUT_DIR, 'console-work.png'), { y: 0, width: 1140, height: workH });

    await cdp.evalJS(`document.querySelector('[data-tab="memory"]').click(); const d = document.querySelector('#mem-topics-list details'); if (d) d.open = true;`);
    await new Promise(r => setTimeout(r, 350));
    const memH = await cdp.evalJS(`
      const pn = document.querySelector('#mem-private-note');
      const bottom = pn ? Math.ceil(pn.getBoundingClientRect().bottom + window.scrollY + 24) : document.documentElement.scrollHeight;
      return Math.min(1680, Math.max(920, bottom));
    `);
    await cdp.screenshot(path.join(OUT_DIR, 'console-memory.png'), { y: 0, width: 1140, height: memH });

    // Normalize family legend labels in headless browser DOM only (preserving exact token counts, bars & costs)
    await cdp.setViewport(1140, 920, false);
    await cdp.evalJS(`
      document.querySelector('[data-tab="tokens"]').click();
      document.querySelectorAll('#tok-trees-list details').forEach(d => d.open = true);
      const fixLegend = () => {
        const leg = document.getElementById('tok-family-legend');
        if (!leg) return;
        const w = document.createTreeWalker(leg, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = w.nextNode())) {
          if (n.nodeValue.includes(' / Pro:') || n.nodeValue.includes(' / Flash:')) {
            n.nodeValue = n.nodeValue
              .replace(/[A-Za-z]+ \\/ Pro:/g, 'Gemini Pro:')
              .replace(/[A-Za-z]+ \\/ Flash:/g, 'Gemini Flash:');
          }
        }
      };
      fixLegend();
      if (!window.__hqLegObs && document.getElementById('tok-family-legend')) {
        window.__hqLegObs = new MutationObserver(fixLegend);
        window.__hqLegObs.observe(document.getElementById('tok-family-legend'), { childList: true, subtree: true, characterData: true });
      }
    `);
    await new Promise(r => setTimeout(r, 400));
    await cdp.screenshot(path.join(OUT_DIR, 'console-tokens.png'));

    const chartsClip = await cdp.evalJS(`
      const c7 = document.querySelector('#tok-chart-7d');
      const sec = c7 ? c7.closest('.card')?.parentElement || c7 : null;
      const top = sec ? Math.max(0, Math.floor(sec.getBoundingClientRect().top + window.scrollY - 24)) : 520;
      const bottom = sec ? Math.ceil(sec.getBoundingClientRect().bottom + window.scrollY + 24) : top + 560;
      return { y: top, width: 1140, height: Math.max(420, Math.min(680, bottom - top)) };
    `);
    await cdp.screenshot(path.join(OUT_DIR, 'console-tokens-charts.png'), chartsClip);

    await cdp.evalJS(`document.querySelector('[data-tab="ops"]').click();`);
    await new Promise(r => setTimeout(r, 400));
    const opsH = await cdp.evalJS(`
      const hGrid = document.querySelector('#health-grid');
      const stopY = hGrid ? Math.floor(hGrid.previousElementSibling.getBoundingClientRect().top + window.scrollY - 12) : 1120;
      return Math.min(1260, Math.max(760, stopY));
    `);
    await cdp.screenshot(path.join(OUT_DIR, 'console-ops.png'), { y: 0, width: 1140, height: opsH });

    // === 2. MOBILE STATICMODE SNAPSHOT (hq_console_live.html + Copy Toast) ===
    const staticConsolePath = path.join(artDir, 'hq_console_live.html');
    await cdp.setViewport(390, 800, true);
    await cdp.goto('file://' + staticConsolePath);
    await new Promise(r => setTimeout(r, 500));
    await cdp.evalJS(`document.querySelector('[data-tab="needs_me"]').click(); const b = document.querySelector('[data-hq-action="approve"]'); if (b) b.click();`);
    await new Promise(r => setTimeout(r, 400));
    await cdp.screenshot(path.join(OUT_DIR, 'ui-mobile-static-toast.png'));

    // === 3. COMPILED LIVING SPACE (DESKTOP EN + ZH + MOBILE) ===
    const spaceHtmlPath = path.join(vaultDir, 'living_spaces', 'q4-edge-cutover', 'index.html');
    await cdp.setViewport(1120, 1080, false);
    await cdp.goto('file://' + spaceHtmlPath);
    await new Promise(r => setTimeout(r, 500));
    // Select Pin #2 (index 1) on interactive map + sort comparison table by p99 latency (`#blk-region-matrix`)
    const enTopH = await cdp.evalJS(`
      document.documentElement.style.scrollBehavior = 'auto';
      const p2 = document.querySelector('.imap-pill[data-map-pin="1"]');
      if (p2) p2.click();
      const hdr = document.querySelector('#blk-region-matrix th[data-sort-col="2"]');
      if (hdr) hdr.click();
      return Math.ceil((document.querySelector('#blk-topology-map')?.getBoundingClientRect().bottom || 1480) + window.scrollY + 18);
    `);
    await new Promise(r => setTimeout(r, 350));
    await cdp.screenshot(path.join(OUT_DIR, 'living-space-top-en.png'), { y: 0, width: 1120, height: enTopH });

    // Check off open item inside `#blk-checklist` to reveal live sync command bar, then capture EN bottom blocks!
    const chkClip = await cdp.evalJS(`
      const cb = document.querySelector('#blk-checklist input[type="checkbox"]:not(:checked)');
      if (cb) {
        cb.checked = true;
        cb.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const docH = Math.ceil(document.documentElement.scrollHeight);
      const chkEl = document.querySelector('#blk-checklist');
      const chkTop = Math.floor((chkEl?.getBoundingClientRect().top || 1500) + window.scrollY - 16);
      return { y: chkTop, width: 1120, height: Math.max(400, docH - chkTop) };
    `);
    await new Promise(r => setTimeout(r, 350));
    await cdp.screenshot(path.join(OUT_DIR, 'living-space-blocks-en.png'), chkClip);

    // Switch to Chinese via compiled zero-network `中文` button!
    await cdp.evalJS(`const zhBtn = document.querySelector('.lang-btn[data-lang="zh"]'); if (zhBtn) zhBtn.click();`);
    await new Promise(r => setTimeout(r, 350));
    // Reset checkbox temporarily for top-zh screenshot (`2 / 3 (66%)`), then re-toggle for blocks-zh screenshot showing sync bar!
    await cdp.evalJS(`
      const rBtn = document.querySelector('#blk-checklist button[data-chk-reset="1"]');
      if (rBtn) rBtn.click();
    `);
    await new Promise(r => setTimeout(r, 250));
    const zhTopH = await cdp.evalJS(`
      return Math.ceil((document.querySelector('#blk-topology-map')?.getBoundingClientRect().bottom || 1480) + window.scrollY + 18);
    `);
    await cdp.screenshot(path.join(OUT_DIR, 'living-space-top-zh.png'), { y: 0, width: 1120, height: zhTopH });

    const zhBlkClip = await cdp.evalJS(`
      const cb = document.querySelector('#blk-checklist input[type="checkbox"]:not(:checked)');
      if (cb) {
        cb.checked = true;
        cb.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const docH = Math.ceil(document.documentElement.scrollHeight);
      const chkEl = document.querySelector('#blk-checklist');
      const chkTop = Math.floor((chkEl?.getBoundingClientRect().top || 1500) + window.scrollY - 16);
      return { y: chkTop, width: 1120, height: Math.max(400, docH - chkTop) };
    `);
    await new Promise(r => setTimeout(r, 300));
    await cdp.screenshot(path.join(OUT_DIR, 'living-space-blocks-zh.png'), zhBlkClip);

    // Mobile views (EN + ZH) at generous 390x840 viewport
    await cdp.setViewport(390, 840, true);
    await cdp.evalJS(`window.scrollTo(0, 0);`);
    await new Promise(r => setTimeout(r, 300));
    await cdp.screenshot(path.join(OUT_DIR, 'living-space-mobile-zh.png'));

    await cdp.evalJS(`const enBtn = document.querySelector('.lang-btn[data-lang="en"]'); if (enBtn) enBtn.click(); window.scrollTo(0, 0);`);
    await new Promise(r => setTimeout(r, 350));
    await cdp.screenshot(path.join(OUT_DIR, 'living-space-mobile-en.png'));

    console.log('Captured all 13 real --demo screenshots into public/images/screenshots/.');
  } finally {
    if (cdp) try { cdp.close(); } catch {}
    const killAndWait = (proc) => new Promise((resolve) => {
      if (!proc || proc.exitCode !== null) return resolve();
      proc.once('exit', resolve);
      try { proc.kill('SIGKILL'); } catch {}
      setTimeout(resolve, 600);
    });
    await Promise.all([killAndWait(chromeProc), killAndWait(webProc)]);
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        fs.rmSync(tmpBase, { recursive: true, force: true });
        break;
      } catch {
        await new Promise(r => setTimeout(r, 150));
      }
    }
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
