import { DetectionThresholds, ScanResult, createSeededRandom } from './detectionEngine';
import { ExportRow } from './exportCsv';

function escapeHtml(value: string | number): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const imageCache = new Map<string, HTMLImageElement>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached && cached.complete) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

/**
 * Composites the real avocado photo, its deterministic rotation, disease lesions,
 * and status-colored bounding box into a self-contained JPEG data URL for PDF/print.
 */
export async function renderUnitThumbnailDataUrl(unit: ScanResult): Promise<string> {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Dark industrial background
  ctx.fillStyle = '#0b1017';
  ctx.fillRect(0, 0, size, size);

  const src = unit.customImageUrl ?? `${window.location.origin}/avocados/healthy.jpg`;
  try {
    const img = await loadImage(src);
    const rand = createSeededRandom(unit.seed);
    const rotRad = (((rand() - 0.5) * 16) * Math.PI) / 180;
    const scale = 0.94 + rand() * 0.12;

    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(rotRad);
    ctx.scale(scale, scale);

    if (!unit.customImageUrl && unit.status === 'CRITICAL') {
      ctx.filter = 'contrast(1.12) brightness(0.84) saturate(0.75) sepia(0.22)';
    } else if (!unit.customImageUrl && unit.status === 'INFECTED') {
      ctx.filter = 'contrast(1.08) brightness(0.92) saturate(0.88) sepia(0.14)';
    } else {
      ctx.filter = 'contrast(1.06) brightness(0.98)';
    }

    ctx.drawImage(img, -size / 2, -size / 2, size, size);
    ctx.restore();
    ctx.filter = 'none';

    // Draw procedural lesions on top of base photo
    if (!unit.customImageUrl && unit.status !== 'HEALTHY') {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      if (unit.disease === 'Stem-end Rot') {
        const g = ctx.createRadialGradient(
          size * 0.5,
          size * 0.26,
          1,
          size * 0.5,
          size * 0.26,
          size * 0.18
        );
        g.addColorStop(0, 'rgba(20, 9, 5, 0.95)');
        g.addColorStop(0.6, 'rgba(45, 21, 11, 0.8)');
        g.addColorStop(1, 'rgba(59, 32, 18, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(size * 0.5, size * 0.26, size * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const spot of unit.lesionPoints) {
        const cx = (spot.cx / 100) * size;
        const cy = (spot.cy / 100) * size;
        const r = (Math.max(spot.rx, spot.ry) / 100) * size * 1.25;
        const grad = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, r);
        if (unit.disease === 'Avocado Scab') {
          grad.addColorStop(0, 'rgba(194, 120, 40, 0.92)');
          grad.addColorStop(0.6, 'rgba(133, 77, 14, 0.78)');
          grad.addColorStop(1, 'rgba(69, 26, 3, 0)');
        } else {
          grad.addColorStop(0, 'rgba(20, 9, 5, 0.95)');
          grad.addColorStop(0.6, 'rgba(45, 21, 11, 0.8)');
          grad.addColorStop(1, 'rgba(59, 32, 18, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  } catch {
    // Fallback if image fails to load
  }

  // Status-colored bounding box corner brackets
  const boxColor =
    unit.status === 'HEALTHY'
      ? '#22c55e'
      : unit.status === 'CRITICAL'
        ? '#ef4444'
        : '#f59e0b';
  const pad = 10;
  const arm = 14;
  ctx.strokeStyle = boxColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  // TL
  ctx.moveTo(pad, pad + arm);
  ctx.lineTo(pad, pad);
  ctx.lineTo(pad + arm, pad);
  // TR
  ctx.moveTo(size - pad - arm, pad);
  ctx.lineTo(size - pad, pad);
  ctx.lineTo(size - pad, pad + arm);
  // BL
  ctx.moveTo(pad, size - pad - arm);
  ctx.lineTo(pad, size - pad);
  ctx.lineTo(pad + arm, size - pad);
  // BR
  ctx.moveTo(size - pad - arm, size - pad);
  ctx.lineTo(size - pad, size - pad);
  ctx.lineTo(size - pad, size - pad - arm);
  ctx.stroke();

  return canvas.toDataURL('image/jpeg', 0.88);
}

/**
 * Opens a styled, print-ready executive inspection report with embedded
 * specimen thumbnails for every verified avocado unit.
 */
export async function openExecutiveReport(
  rows: ExportRow[],
  thresholds: DetectionThresholds
): Promise<void> {
  const total = rows.length;
  const healthy = rows.filter((r) => r.result.status === 'HEALTHY').length;
  const critical = rows.filter((r) => r.result.status === 'CRITICAL').length;
  const scab = rows.filter((r) => r.result.status === 'INFECTED').length;

  const approved = rows.filter((r) => r.result.action === 'Approve').length;
  const isolated = rows.filter(
    (r) => r.result.action === 'Isolate' || r.result.action === 'Monitor'
  ).length;
  const discarded = rows.filter((r) => r.result.action === 'Discard').length;

  const healthyPct = total > 0 ? ((healthy / total) * 100).toFixed(1) : '0.0';
  const infectionPct = total > 0 ? (((critical + scab) / total) * 100).toFixed(1) : '0.0';
  const avgConf =
    total > 0 ? (rows.reduce((s, r) => s + r.result.confidence, 0) / total).toFixed(1) : '0.0';

  const thumbnails = await Promise.all(
    rows.map((row) => renderUnitThumbnailDataUrl(row.result))
  );

  const tableRowsHtml = rows
    .map(({ timestamp, batchNumber, result }, idx) => {
      const badgeClass =
        result.status === 'HEALTHY'
          ? 'badge-healthy'
          : result.status === 'CRITICAL'
            ? 'badge-critical'
            : 'badge-scab';
      const thumb = thumbnails[idx];
      return `
        <tr>
          <td>
            ${
              thumb
                ? `<img src="${thumb}" alt="Unit ${escapeHtml(result.unitId)}" class="thumb" />`
                : ''
            }
          </td>
          <td class="mono">${escapeHtml(timestamp.replace('T', ' ').slice(0, 19))}</td>
          <td class="mono"><strong>B#${String(batchNumber).padStart(3, '0')}</strong><br/>U-${escapeHtml(result.unitId)}</td>
          <td>${escapeHtml(result.variety)}</td>
          <td><span class="badge ${badgeClass}">${escapeHtml(result.status)}</span></td>
          <td><strong>${escapeHtml(result.disease)}</strong><br/><span class="muted">Severity: ${escapeHtml(result.severity)}</span></td>
          <td class="mono">${result.confidence.toFixed(1)}%</td>
          <td class="mono">${result.lesionCount} lesions<br/><span class="muted">${result.decayArea.toFixed(1)}% decay</span></td>
          <td class="mono">CAL-${result.caliber}<br/><span class="muted">${result.weightGrams} g • ${escapeHtml(result.ripeness)}</span></td>
          <td>${escapeHtml(result.destination)}</td>
          <td class="mono"><strong>${escapeHtml(result.action.toUpperCase())}</strong>${result.isOverridden ? '<br/><span class="ovr">OVERRIDE</span>' : ''}</td>
        </tr>
      `;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Avocado QA Visual Inspection Report</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Inter, system-ui, sans-serif;
      color: #0f172a;
      background: #f1f5f9;
      margin: 0;
      padding: 28px;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 14px;
      padding: 32px;
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 3px solid #0284c7;
      padding-bottom: 16px;
      margin-bottom: 22px;
    }
    .brand {
      display: inline-block;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #0284c7;
      background: #e0f2fe;
      padding: 3px 8px;
      border-radius: 4px;
      margin-bottom: 6px;
    }
    .title { font-size: 22px; font-weight: 800; letter-spacing: 0.03em; color: #0f172a; margin: 0; }
    .subtitle { font-size: 13px; color: #475569; margin: 4px 0 0; }
    .meta { text-align: right; font-size: 12px; color: #475569; line-height: 1.5; }
    .print-btn {
      background: linear-gradient(135deg, #0284c7, #0ea5e9);
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 9px 18px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(2, 132, 199, 0.25);
    }
    .kpis {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
      margin-bottom: 24px;
    }
    .kpi {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 14px;
    }
    .kpi-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 700; }
    .kpi-val { font-size: 24px; font-weight: 800; color: #0f172a; margin-top: 4px; }
    .kpi-sub { font-size: 11px; color: #475569; margin-top: 2px; }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    th {
      background: #0f172a;
      color: #f8fafc;
      text-align: left;
      padding: 10px 9px;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    td {
      padding: 8px 9px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: middle;
    }
    tr:nth-child(even) td { background: #f8fafc; }
    .thumb {
      width: 54px;
      height: 54px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      display: block;
      object-fit: cover;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; }
    .muted { font-size: 10px; color: #64748b; }
    .ovr {
      display: inline-block;
      margin-top: 2px;
      font-size: 9px;
      font-weight: 700;
      color: #0369a1;
      background: #e0f2fe;
      padding: 1px 4px;
      border-radius: 3px;
    }
    .badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.03em;
    }
    .badge-healthy { background: #dcfce7; color: #166534; }
    .badge-critical { background: #fee2e2; color: #991b1b; }
    .badge-scab { background: #fef3c7; color: #92400e; }
    @media print {
      body { background: #fff; padding: 0; }
      .container { border: none; box-shadow: none; padding: 0; }
      .no-print { display: none; }
      tr { page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="no-print" style="text-align:right;margin-bottom:12px">
      <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
    </div>
    <div class="header">
      <div>
        <span class="brand">Optical &amp; Spectral QA Certificate</span>
        <h1 class="title">AVOCADO DISEASE DETECTION SYSTEM</h1>
        <p class="subtitle">Visual Specimen Ledger &amp; Automated Packing Inspection Report</p>
      </div>
      <div class="meta">
        <div><strong>Generated:</strong> ${escapeHtml(new Date().toLocaleString())}</div>
        <div><strong>QA Calibration:</strong> Conf &ge; ${thresholds.minConfidence}% | Max Decay &le; ${thresholds.maxDecayArea}%</div>
        <div><strong>Alarm Threshold:</strong> ${thresholds.alarmThresholdPct}%</div>
      </div>
    </div>

    <div class="kpis">
      <div class="kpi">
        <div class="kpi-label">Total Inspected</div>
        <div class="kpi-val">${total}</div>
        <div class="kpi-sub">Avg Confidence: ${avgConf}%</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Healthy Rate</div>
        <div class="kpi-val" style="color:#16a34a">${healthyPct}%</div>
        <div class="kpi-sub">${healthy} units approved</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Disease Incidence</div>
        <div class="kpi-val" style="color:#dc2626">${infectionPct}%</div>
        <div class="kpi-sub">${critical} critical • ${scab} scab</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">Sorting Gates</div>
        <div class="kpi-val" style="font-size:16px;margin-top:8px">A:${approved} | B:${isolated} | C:${discarded}</div>
        <div class="kpi-sub">Approve / Isolate / Discard</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Specimen</th>
          <th>Timestamp</th>
          <th>Batch / Unit</th>
          <th>Variety</th>
          <th>Status</th>
          <th>Diagnosis</th>
          <th>Conf</th>
          <th>Lesions / Decay</th>
          <th>Packing</th>
          <th>Destination</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        ${tableRowsHtml}
      </tbody>
    </table>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener,noreferrer');
}
