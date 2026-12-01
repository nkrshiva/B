import { GIVEN_LENGTHS, SURVEY_PLANS, type PlanVersion } from '../data/surveyMath';

/**
 * Generates a completely self-contained, zero-dependency, responsive HTML file
 * featuring both V1 (Locked) and V2 (60% Road-Swap) interactive 2D archival SVG
 * land survey maps, separate EHBA/EHCD details panel, Light/Dark mode, Kadi/Feet
 * toggle, keyboard accessibility, and live coordinate-derived math.
 */
export function buildStandaloneSurveyHtml(initialVersion: PlanVersion = 'v2'): string {
  const serializePlan = (ver: PlanVersion) => {
    const plan = SURVEY_PLANS[ver];
    return {
      version: plan.version,
      badge: plan.badge,
      title: plan.title,
      summary: plan.summary,
      points: plan.points,
      regions: plan.regions.map((r) => ({
        id: r.id,
        name: r.name,
        shortName: r.shortName,
        shareLabel: r.shareLabel,
        sub: r.subtitle,
        category: r.category,
        lockedInVersion: r.lockedInVersion,
        colors: r.colors,
        pieces: r.pieces.map((p) => ({
          label: p.label,
          zone: p.zone,
          v: p.vertexIds,
        })),
      })),
    };
  };

  const plansJson = JSON.stringify({
    v1: serializePlan('v1'),
    v2: serializePlan('v2'),
  });
  const givenJson = JSON.stringify(GIVEN_LENGTHS);

  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Land Survey Map — Plot ABCD (V1 &amp; V2)</title>
  <style>
    :root {
      --bg: #f5efe4;
      --surface: #fcf9f2;
      --surface-alt: #f0e8d9;
      --ink: #1f2421;
      --ink-muted: #5d625c;
      --border: #ddd3c1;
      --accent: #9a632c;
      --accent-ink: #fcf9f2;
      --road-fill: #5a5751;
      --road-stroke: #3f3d38;
      --label-bg: rgba(252, 249, 242, 0.94);
    }
    [data-theme="dark"] {
      --bg: #141716;
      --surface: #1d211f;
      --surface-alt: #252a27;
      --ink: #ede7dc;
      --ink-muted: #9fa69e;
      --border: #303733;
      --accent: #d49b54;
      --accent-ink: #141716;
      --road-fill: #2c302e;
      --road-stroke: #49504c;
      --label-bg: rgba(29, 33, 31, 0.94);
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Georgia, serif;
      background: var(--bg); color: var(--ink);
      min-height: 100vh;
    }
    .app {
      display: grid;
      grid-template-rows: auto 1fr;
      min-height: 100vh;
    }
    header {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 12px 18px;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
    }
    .brand { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .title {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 1.1rem; font-weight: 600; letter-spacing: -0.01em; margin: 0;
    }
    .plan-note { font-size: 0.78rem; color: var(--ink-muted); }
    .controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .seg {
      display: inline-flex; background: var(--surface-alt);
      border: 1px solid var(--border); border-radius: 8px; padding: 2px;
    }
    button {
      font: inherit; cursor: pointer; border: none; background: transparent;
      color: var(--ink); border-radius: 6px; padding: 7px 12px; font-size: 0.82rem;
      min-height: 36px; transition: background 150ms ease, color 150ms ease;
    }
    button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    .seg button.active {
      background: var(--surface); color: var(--ink); font-weight: 600;
      box-shadow: 0 1px 2px rgba(0,0,0,0.08);
    }
    .seg-version button.active {
      background: var(--accent); color: var(--accent-ink); font-weight: 600;
    }
    .btn-outline {
      border: 1px solid var(--border); background: var(--surface);
    }
    .btn-outline:hover { background: var(--surface-alt); }
    main {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 396px;
      min-height: 0;
    }
    @media (max-width: 960px) {
      main { grid-template-columns: 1fr; }
      aside { border-left: none; border-top: 1px solid var(--border); }
    }
    .map-stage {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 20px; position: relative; overflow: hidden;
    }
    svg.survey-svg {
      width: 100%; max-width: 760px; height: auto; max-height: calc(100vh - 130px);
      display: block; user-select: none;
    }
    .region-group { cursor: pointer; transition: opacity 180ms ease; outline: none; }
    .region-group.dimmed { opacity: 0.24; }
    .region-group:hover polygon { filter: brightness(1.05); }
    .region-group:focus-visible polygon { stroke: var(--accent); stroke-width: 2.6; }
    .region-group.selected polygon { stroke: var(--accent); stroke-width: 2.2; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-variant-numeric: tabular-nums; }
    aside {
      background: var(--surface); border-left: 1px solid var(--border);
      padding: 20px; overflow-y: auto; max-height: calc(100vh - 67px);
    }
    @media (max-width: 960px) { aside { max-height: none; } }
    h2 { font-family: Georgia, serif; font-size: 1.15rem; margin: 0 0 4px 0; font-weight: 600; }
    h3 { font-size: 0.84rem; margin: 18px 0 8px 0; color: var(--ink-muted); font-weight: 600; }
    .sub { font-size: 0.8rem; color: var(--ink-muted); margin: 0 0 12px 0; line-height: 1.45; }
    .metrics {
      display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
      padding: 12px; background: var(--surface-alt); border: 1px solid var(--border);
      border-radius: 10px; margin-bottom: 14px;
    }
    .metric-label { font-size: 0.72rem; color: var(--ink-muted); }
    .metric-val { font-size: 1.02rem; font-weight: 600; margin-top: 2px; }
    .region-list { display: flex; flex-direction: column; gap: 6px; }
    .region-row {
      display: flex; flex-direction: column; align-items: stretch; gap: 6px;
      width: 100%; text-align: left; padding: 10px 12px; border-radius: 8px;
      border: 1px solid var(--border); background: var(--surface);
    }
    .region-row:hover { background: var(--surface-alt); }
    .swatch { width: 12px; height: 12px; border-radius: 3px; flex-shrink: 0; border: 1px solid rgba(0,0,0,0.22); }
    table { width: 100%; border-collapse: collapse; font-size: 0.8rem; }
    th, td { padding: 7px 6px; border-bottom: 1px solid var(--border); text-align: left; }
    th { color: var(--ink-muted); font-weight: 500; font-size: 0.75rem; }
    td.num, th.num { text-align: right; }
    .back-bar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; gap: 8px; }
    .hint { font-size: 0.74rem; color: var(--ink-muted); margin-top: 10px; text-align: center; }
  </style>
</head>
<body>
  <div class="app">
    <header>
      <div class="brand">
        <div class="seg seg-version" role="group" aria-label="Partition plan version">
          <button id="btnV1" class="${initialVersion === 'v1' ? 'active' : ''}" type="button">V1</button>
          <button id="btnV2" class="${initialVersion === 'v2' ? 'active' : ''}" type="button">V2</button>
        </div>
        <h1 class="title">Plot ABCD</h1>
        <span id="planNote" class="plan-note"></span>
      </div>
      <div class="controls">
        <div class="seg" role="group" aria-label="Measurement unit">
          <button id="btnKadi" class="active" type="button">Kadi</button>
          <button id="btnFeet" type="button">Feet</button>
        </div>
        <button id="btnWhole" class="btn-outline" type="button">Whole Land</button>
        <button id="btnTheme" class="btn-outline" type="button" aria-label="Toggle light or dark mode">Light Mode</button>
      </div>
    </header>
    <main>
      <section class="map-stage" aria-label="Interactive land survey map">
        <svg id="surveySvg" class="survey-svg" viewBox="-42 -42 296 385" role="img" aria-label="Cadastral survey map of plot ABCD"></svg>
        <p class="hint">Click any parcel or use Arrow keys to inspect. Press V to switch V1 / V2, Esc for overview.</p>
      </section>
      <aside id="detailsPanel" aria-live="polite"></aside>
    </main>
  </div>
  <script>
    (function() {
      const KADI_PER_FT = 1.5;
      const SQ_KADI_PER_SQ_FT = 2.25;
      const RAW_PLANS = ${plansJson};
      const GIVEN = ${givenJson};

      function shoelace(pts) {
        let s = 0;
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          s += a.x * b.y - b.x * a.y;
        }
        return Math.abs(s) / 2;
      }

      function centroid(pts) {
        return {
          x: pts.reduce((a, p) => a + p.x, 0) / pts.length,
          y: pts.reduce((a, p) => a + p.y, 0) / pts.length
        };
      }

      function compileVersion(raw) {
        const POINTS = raw.points;
        const wholeAreaK = shoelace(['A','B','C','D'].map(id => POINTS[id]));
        const ehbaTotalK = shoelace(['E','H','B','A'].map(id => POINTS[id]));
        const ehcdTotalK = shoelace(['E','H','C','D'].map(id => POINTS[id]));

        const REGIONS = raw.regions.map(def => {
          const pieces = def.pieces.map(p => {
            const pts = p.v.map(id => POINTS[id]);
            const areaK = shoelace(pts);
            const edges = pts.map((a, i) => {
              const b = pts[(i + 1) % pts.length];
              const lenK = Math.hypot(b.x - a.x, b.y - a.y);
              return { from: a.id, to: b.id, lenK, mid: { x: (a.x + b.x)/2, y: (a.y + b.y)/2 } };
            });
            return { label: p.label, zone: p.zone, v: p.v, pts, areaK, areaFt: areaK / SQ_KADI_PER_SQ_FT, c: centroid(pts), edges };
          });
          const areaK = pieces.reduce((acc, p) => acc + p.areaK, 0);
          const ehbaK = def.id === 'whole-land' ? ehbaTotalK : pieces.filter(p => p.zone === 'EHBA').reduce((acc, p) => acc + p.areaK, 0);
          const ehcdK = def.id === 'whole-land' ? ehcdTotalK : pieces.filter(p => p.zone === 'EHCD').reduce((acc, p) => acc + p.areaK, 0);
          const seen = new Set();
          const verts = [];
          pieces.forEach(p => p.pts.forEach(pt => { if (!seen.has(pt.id)) { seen.add(pt.id); verts.push(pt); } }));
          return {
            ...def, pieces, areaK, areaFt: areaK / SQ_KADI_PER_SQ_FT,
            ehbaK, ehbaFt: ehbaK / SQ_KADI_PER_SQ_FT,
            ehcdK, ehcdFt: ehcdK / SQ_KADI_PER_SQ_FT,
            pct: (areaK / wholeAreaK) * 100, verts
          };
        });

        return {
          ...raw,
          POINTS,
          REGIONS,
          wholeAreaK,
          ehbaTotalK,
          ehcdTotalK
        };
      }

      const PLANS = {
        v1: compileVersion(RAW_PLANS.v1),
        v2: compileVersion(RAW_PLANS.v2)
      };

      let state = { version: '${initialVersion}', selected: null, unit: 'kadi', theme: 'dark' };
      const svg = document.getElementById('surveySvg');
      const panel = document.getElementById('detailsPanel');
      const planNote = document.getElementById('planNote');
      const NS = 'http://www.w3.org/2000/svg';

      const sx = x => x;
      const sy = y => 300 - y;

      function getPlan() { return PLANS[state.version]; }

      function fmtLen(k) {
        return state.unit === 'kadi' ? k.toFixed(2) + ' kadi' : (k / KADI_PER_FT).toFixed(2) + ' ft';
      }
      function fmtShort(k) {
        return state.unit === 'kadi' ? k.toFixed(1) + 'k' : (k / KADI_PER_FT).toFixed(1) + 'ft';
      }
      function fmtCoord(k) {
        return state.unit === 'kadi' ? k.toFixed(2) : (k / KADI_PER_FT).toFixed(2);
      }
      function fmtNum(n) { return n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }

      function el(tag, attrs, text) {
        const node = document.createElementNS(NS, tag);
        for (const [k, v] of Object.entries(attrs || {})) node.setAttribute(k, String(v));
        if (text != null) node.textContent = text;
        return node;
      }

      function renderMap() {
        const plan = getPlan();
        const POINTS = plan.POINTS;
        const REGIONS = plan.REGIONS;
        const paletteKey = state.theme === 'dark' ? 'dark' : 'light';
        planNote.textContent = plan.badge;
        svg.innerHTML = '';

        // Tilted Approach Road directly below edge AB
        const ptA = POINTS.A, ptB = POINTS.B;
        const abDx = ptB.x - ptA.x, abDy = ptB.y - ptA.y;
        const abLen = Math.hypot(abDx, abDy);
        const ux = abDx / abLen, uy = abDy / abLen;
        const nx = abDy / abLen, ny = -abDx / abLen;
        const ext = 22, gap = 3, rw = 24;
        const r1 = { x: ptA.x - ux * ext + nx * gap, y: ptA.y - uy * ext + ny * gap };
        const r2 = { x: ptB.x + ux * ext + nx * gap, y: ptB.y + uy * ext + ny * gap };
        const r3 = { x: r2.x + nx * rw, y: r2.y + ny * rw };
        const r4 = { x: r1.x + nx * rw, y: r1.y + ny * rw };
        const roadPts = [r1, r2, r3, r4].map(p => sx(p.x) + ',' + sy(p.y)).join(' ');
        svg.appendChild(el('polygon', { points: roadPts, fill: 'var(--road-fill)', stroke: 'var(--road-stroke)', 'stroke-width': 1 }));
        const c1 = { x: (r1.x + r4.x) / 2, y: (r1.y + r4.y) / 2 };
        const c2 = { x: (r2.x + r3.x) / 2, y: (r2.y + r3.y) / 2 };
        svg.appendChild(el('line', { x1: sx(c1.x), y1: sy(c1.y), x2: sx(c2.x), y2: sy(c2.y), stroke: '#efe7d8', 'stroke-width': 1.2, 'stroke-dasharray': '7 6', opacity: 0.75 }));
        const roadMidX = sx((c1.x + c2.x) / 2), roadMidY = sy((c1.y + c2.y) / 2);
        const roadDeg = (Math.atan2(sy(c2.y) - sy(c1.y), sx(c2.x) - sx(c1.x)) * 180) / Math.PI;
        svg.appendChild(el('text', {
          x: roadMidX, y: roadMidY + 2.5, 'text-anchor': 'middle',
          transform: 'rotate(' + roadDeg.toFixed(2) + ' ' + roadMidX.toFixed(2) + ' ' + roadMidY.toFixed(2) + ')',
          fill: '#f8f2e6', 'font-size': 7.5, 'letter-spacing': '0.12em'
        }, 'ROAD (ALONG AB)'));

        // Draw surface regions
        REGIONS.filter(r => r.id !== 'whole-land').forEach(r => {
          const isSel = state.selected === r.id;
          const isDim = state.selected && state.selected !== 'whole-land' && !isSel;
          const col = r.colors[paletteKey];
          const g = el('g', {
            class: 'region-group' + (isSel ? ' selected' : '') + (isDim ? ' dimmed' : ''),
            tabindex: 0,
            role: 'button',
            'aria-label': r.name + ', ' + fmtNum(r.areaFt) + ' square feet',
            'aria-pressed': isSel ? 'true' : 'false'
          });
          r.pieces.forEach(p => {
            const ptsStr = p.pts.map(pt => sx(pt.x) + ',' + sy(pt.y)).join(' ');
            g.appendChild(el('polygon', { points: ptsStr, fill: col.fill, stroke: col.stroke, 'stroke-width': isSel ? 2.2 : 1.1 }));
            const lbl = r.id === 'mutual-road' ? 'Mutual Road (EHJI)' : r.name;
            g.appendChild(el('text', {
              x: sx(p.c.x), y: sy(p.c.y) + 2.5, 'text-anchor': 'middle',
              fill: r.lockedInVersion ? 'var(--ink-muted)' : 'var(--ink)',
              'font-size': r.id === 'mutual-road' ? 6.5 : r.id === 'part-5' ? 6.4 : 7.5,
              'font-weight': 600,
              'pointer-events': 'none'
            }, lbl));
          });
          g.addEventListener('click', (e) => { e.stopPropagation(); selectRegion(isSel ? null : r.id); });
          g.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectRegion(isSel ? null : r.id); }
          });
          svg.appendChild(g);
        });

        // Outer boundary ABCD
        const wholePts = ['A','B','C','D'].map(id => sx(POINTS[id].x) + ',' + sy(POINTS[id].y)).join(' ');
        svg.appendChild(el('polygon', {
          points: wholePts, fill: 'none',
          stroke: state.selected === 'whole-land' ? 'var(--accent)' : 'var(--ink)',
          'stroke-width': state.selected === 'whole-land' ? 2.6 : 1.5,
          'pointer-events': 'none'
        }));

        // Vertex labels
        const selReg = REGIONS.find(r => r.id === state.selected);
        const visibleIds = new Set(['A','B','C','D','E','F','G','H','I','J']);
        if (selReg) selReg.verts.forEach(v => visibleIds.add(v.id));
        visibleIds.forEach(id => {
          const pt = POINTS[id];
          svg.appendChild(el('circle', { cx: sx(pt.x), cy: sy(pt.y), r: pt.tier === 'primary' ? 2.5 : 2, fill: 'var(--accent)' }));
          const dx = pt.x < 5 ? -9 : pt.x > 205 ? 9 : 0;
          const dy = pt.y < 32 ? 10 : pt.y > 290 ? -6 : -5;
          svg.appendChild(el('text', {
            x: sx(pt.x) + dx, y: sy(pt.y) + dy, 'text-anchor': 'middle',
            fill: 'var(--ink)', 'font-size': 7.5, 'font-weight': 600, 'pointer-events': 'none'
          }, id));
        });

        // Selected region edge lengths on map
        if (selReg) {
          selReg.pieces.forEach(p => {
            p.edges.forEach(edge => {
              const mx = sx(edge.mid.x), my = sy(edge.mid.y);
              const txt = fmtShort(edge.lenK);
              const w = txt.length * 4.4 + 8;
              svg.appendChild(el('rect', {
                x: mx - w / 2, y: my - 6.5, width: w, height: 11, rx: 3,
                fill: 'var(--label-bg)', stroke: 'var(--accent)', 'stroke-width': 0.8
              }));
              svg.appendChild(el('text', {
                x: mx, y: my + 1.5, 'text-anchor': 'middle',
                fill: 'var(--ink)', 'font-size': 6.4, class: 'mono', 'font-weight': 600
              }, txt));
            });
          });
        }
      }

      function renderPanel() {
        const plan = getPlan();
        const REGIONS = plan.REGIONS;
        const paletteKey = state.theme === 'dark' ? 'dark' : 'light';
        const sel = REGIONS.find(r => r.id === state.selected);

        if (!sel) {
          const rows = REGIONS.map(r => {
            const col = r.colors[paletteKey];
            const showSplit = r.category === 'partition' || r.id === 'whole-land';
            const splitRow = showSplit ? \`
              <div class="mono" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:6px 8px;border-radius:6px;background:var(--surface-alt);font-size:0.72rem;width:100%;">
                <div><span style="color:var(--ink-muted)">EHBA:</span> <strong>\${fmtNum(r.ehbaFt)} ft²</strong><br/><span style="color:var(--ink-muted)">\${fmtNum(r.ehbaK)} sq k</span></div>
                <div style="border-left:1px solid var(--border);padding-left:6px;"><span style="color:var(--ink-muted)">EHCD:</span> <strong>\${fmtNum(r.ehcdFt)} ft²</strong><br/><span style="color:var(--ink-muted)">\${r.ehcdK === 0 ? 'Road-facing only' : fmtNum(r.ehcdK) + ' sq k'}</span></div>
              </div>
            \` : '';
            return \`
              <button type="button" class="region-row" data-select="\${r.id}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;">
                  <span style="display:flex;align-items:center;gap:8px;min-width:0;">
                    <span class="swatch" style="background:\${r.id === 'whole-land' ? 'var(--surface-alt)' : col.fill};border-color:\${col.stroke}"></span>
                    <span style="min-width:0;">
                      <span style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;color:\${r.lockedInVersion ? 'var(--ink-muted)' : 'var(--ink)'}">\${r.name}</span>
                      <span style="display:block;font-size:0.7rem;color:var(--ink-muted);">\${r.shareLabel}</span>
                    </span>
                  </span>
                  <span class="mono" style="text-align:right;font-size:0.78rem;white-space:nowrap;">
                    <strong>\${fmtNum(r.areaFt)} sq ft</strong><br/>
                    <span style="color:var(--ink-muted)">\${fmtNum(r.areaK)} sq k · \${r.pct.toFixed(1)}%</span>
                  </span>
                </div>
                \${splitRow}
              </button>
            \`;
          }).join('');
          const givenRows = GIVEN.map(g => \`
            <tr>
              <td><strong>\${g.segment}</strong><br/><span style="color:var(--ink-muted);font-size:0.73rem;">\${g.breakdown}</span></td>
              <td class="num mono">\${g.approx ? '≈ ' : ''}\${fmtLen(g.valueKadi)}</td>
            </tr>
          \`).join('');
          panel.innerHTML = \`
            <h2>\${plan.title}</h2>
            <p class="sub">\${plan.summary}</p>
            <div class="metrics">
              <div><div class="metric-label">Whole Land Area</div><div class="metric-val mono">\${fmtNum(plan.wholeAreaK / SQ_KADI_PER_SQ_FT)} sq ft</div></div>
              <div><div class="metric-label">In Square Kadi</div><div class="metric-val mono">\${fmtNum(plan.wholeAreaK)} sq k</div></div>
            </div>
            <h3>Shares &amp; Separate EHBA / EHCD Areas</h3>
            <div class="region-list">\${rows}</div>
            <h3>Given Survey Lengths</h3>
            <table>
              <thead><tr><th>Segment</th><th class="num">Length</th></tr></thead>
              <tbody>\${givenRows}</tbody>
            </table>
          \`;
          panel.querySelectorAll('[data-select]').forEach(btn => {
            btn.addEventListener('click', () => selectRegion(btn.getAttribute('data-select')));
          });
          return;
        }

        const edgeRows = sel.pieces.flatMap(p => p.edges.map(e => \`
          <tr><td>\${e.from}–\${e.to} <span style="color:var(--ink-muted);font-size:0.7rem;">(\${p.zone})</span></td><td class="num mono">\${fmtLen(e.lenK)}</td></tr>
        \`)).join('');

        const coordRows = sel.verts.map(v => \`
          <tr><td class="mono"><strong>\${v.id}</strong></td><td class="num mono">(\${fmtCoord(v.x)}, \${fmtCoord(v.y)}) \${state.unit === 'kadi' ? 'k' : 'ft'}</td></tr>
        \`).join('');

        panel.innerHTML = \`
          <div class="back-bar">
            <button type="button" class="btn-outline" id="btnBack">← All Regions</button>
            <span class="mono" style="font-size:0.78rem;color:var(--ink-muted)">\${plan.badge} · \${sel.pct.toFixed(2)}%</span>
          </div>
          <h2>\${sel.name}</h2>
          <p class="sub">\${sel.sub}</p>
          <div class="metrics">
            <div><div class="metric-label">Total Area (Sq Feet)</div><div class="metric-val mono">\${fmtNum(sel.areaFt)} sq ft</div></div>
            <div><div class="metric-label">Total Area (Sq Kadi)</div><div class="metric-val mono">\${fmtNum(sel.areaK)} sq k</div></div>
          </div>
          <h3>Separate Area by Rectangle</h3>
          <div class="metrics">
            <div>
              <div class="metric-label">From Rectangle EHBA</div>
              <div class="metric-val mono" style="font-size:0.95rem;">\${fmtNum(sel.ehbaFt)} sq ft</div>
              <div class="mono" style="font-size:0.74rem;color:var(--ink-muted);">\${fmtNum(sel.ehbaK)} sq kadi</div>
            </div>
            <div>
              <div class="metric-label">In Rectangle EHCD</div>
              <div class="metric-val mono" style="font-size:0.95rem;">\${fmtNum(sel.ehcdFt)} sq ft</div>
              <div class="mono" style="font-size:0.74rem;color:var(--ink-muted);">\${sel.ehcdK === 0 ? 'Road-facing only' : fmtNum(sel.ehcdK) + ' sq kadi'}</div>
            </div>
          </div>
          <h3>Edge Lengths</h3>
          <table><thead><tr><th>Edge</th><th class="num">Computed Length</th></tr></thead><tbody>\${edgeRows}</tbody></table>
          <h3>Corner Coordinates</h3>
          <table><thead><tr><th>Point</th><th class="num">(x, y)</th></tr></thead><tbody>\${coordRows}</tbody></table>
        \`;
        document.getElementById('btnBack').addEventListener('click', () => selectRegion(null));
      }

      function selectRegion(id) {
        state.selected = id;
        renderMap();
        renderPanel();
      }

      function setVersion(ver) {
        state.version = ver;
        document.getElementById('btnV1').classList.toggle('active', ver === 'v1');
        document.getElementById('btnV2').classList.toggle('active', ver === 'v2');
        renderMap();
        renderPanel();
      }

      svg.addEventListener('click', () => { if (state.selected) selectRegion(null); });
      document.getElementById('btnV1').addEventListener('click', () => setVersion('v1'));
      document.getElementById('btnV2').addEventListener('click', () => setVersion('v2'));
      document.getElementById('btnWhole').addEventListener('click', () => selectRegion(state.selected === 'whole-land' ? null : 'whole-land'));
      document.getElementById('btnKadi').addEventListener('click', () => {
        state.unit = 'kadi';
        document.getElementById('btnKadi').classList.add('active');
        document.getElementById('btnFeet').classList.remove('active');
        renderMap(); renderPanel();
      });
      document.getElementById('btnFeet').addEventListener('click', () => {
        state.unit = 'feet';
        document.getElementById('btnFeet').classList.add('active');
        document.getElementById('btnKadi').classList.remove('active');
        renderMap(); renderPanel();
      });
      document.getElementById('btnTheme').addEventListener('click', () => {
        state.theme = state.theme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', state.theme);
        document.getElementById('btnTheme').textContent = state.theme === 'light' ? 'Dark Mode' : 'Light Mode';
        renderMap(); renderPanel();
      });
      window.addEventListener('keydown', (e) => {
        const REGIONS = getPlan().REGIONS;
        if (e.key === 'Escape') { selectRegion(null); return; }
        if (e.key === 'v' || e.key === 'V') { setVersion(state.version === 'v1' ? 'v2' : 'v1'); return; }
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          const idx = REGIONS.findIndex(r => r.id === state.selected);
          selectRegion(REGIONS[(idx + 1) % REGIONS.length].id);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          const idx = REGIONS.findIndex(r => r.id === state.selected);
          selectRegion(REGIONS[(idx - 1 + REGIONS.length) % REGIONS.length].id);
        }
      });

      renderMap();
      renderPanel();
    })();
  </script>
</body>
</html>`;
}

export function downloadStandaloneSurveyHtml(initialVersion: PlanVersion = 'v2'): void {
  const html = buildStandaloneSurveyHtml(initialVersion);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `land-survey-map-abcd-${initialVersion}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
