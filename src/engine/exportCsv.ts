import { DetectionThresholds, ScanResult } from './detectionEngine';

export interface ExportRow {
  timestamp: string;
  batchNumber: number;
  result: ScanResult;
}

function escapeCsv(cell: string | number): string {
  return `"${String(cell).replace(/"/g, '""')}"`;
}

function csvRow(cells: Array<string | number>): string {
  return cells.map(escapeCsv).join(',');
}

function formatReadableTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().replace('T', ' ').slice(0, 19);
}

/**
 * Generates an executive-grade, UTF-8 BOM CSV report compatible with Microsoft Excel
 * and Google Sheets, including KPI summary, breakdown tables, and detailed unit ledger.
 */
export function exportBatchHistoryToCsv(
  rows: ExportRow[],
  thresholds?: DetectionThresholds
): void {
  const total = rows.length;
  const healthy = rows.filter((r) => r.result.status === 'HEALTHY').length;
  const critical = rows.filter((r) => r.result.status === 'CRITICAL').length;
  const scab = rows.filter((r) => r.result.status === 'INFECTED').length;

  const approved = rows.filter((r) => r.result.action === 'Approve').length;
  const isolated = rows.filter(
    (r) => r.result.action === 'Isolate' || r.result.action === 'Monitor'
  ).length;
  const discarded = rows.filter((r) => r.result.action === 'Discard').length;

  const avgConfidence =
    total > 0 ? rows.reduce((s, r) => s + r.result.confidence, 0) / total : 0;
  const avgColorIndex =
    total > 0 ? rows.reduce((s, r) => s + r.result.colorIndex, 0) / total : 0;
  const avgDecay =
    total > 0 ? rows.reduce((s, r) => s + r.result.decayArea, 0) / total : 0;

  const pct = (count: number) =>
    total > 0 ? `${((count / total) * 100).toFixed(1)}%` : '0.0%';

  const generatedAt = formatReadableTimestamp(new Date().toISOString());

  const lines: string[] = [
    // Section 1: Executive Header
    csvRow(['AVOCADO DISEASE DETECTION SYSTEM — QUALITY & PACKING INSPECTION REPORT']),
    csvRow(['Generated At (UTC)', generatedAt, 'Report Format', 'CSV Executive Ledger']),
    csvRow([]),

    // Section 2: Executive KPI Summary
    csvRow(['=== EXECUTIVE SUMMARY ===']),
    csvRow(['Metric', 'Value', 'Share / Notes']),
    csvRow(['Total Units Inspected', total, '100.0%']),
    csvRow(['Healthy Units', healthy, pct(healthy)]),
    csvRow(['Critical Units (Anthracnose / Stem-end Rot)', critical, pct(critical)]),
    csvRow(['Infected Units (Avocado Scab)', scab, pct(scab)]),
    csvRow(['Average Model Confidence', `${avgConfidence.toFixed(1)}%`, 'Optical + Texture']),
    csvRow(['Average Greenness / Color Index', avgColorIndex.toFixed(1), 'Scale 0-100']),
    csvRow(['Average Decay Area', `${avgDecay.toFixed(1)}%`, 'Surface Area']),
    csvRow([]),

    // Section 3: Sorting Gates & QA Thresholds
    csvRow(['=== SORTING GATES & QA THRESHOLDS ===']),
    csvRow(['Gate A: Approved (Export / Fresh)', approved, pct(approved)]),
    csvRow(['Gate B: Isolated / Monitor (Local / Pulp)', isolated, pct(isolated)]),
    csvRow(['Gate C: Discarded (Reject / Bio-Waste)', discarded, pct(discarded)]),
    ...(thresholds
      ? [
          csvRow([
            'QA Calibration',
            `Min Confidence: ${thresholds.minConfidence}%`,
            `Max Decay: ${thresholds.maxDecayArea}% | Alarm Limit: ${thresholds.alarmThresholdPct}%`,
          ]),
        ]
      : []),
    csvRow([]),

    // Section 4: Detailed Unit Ledger
    csvRow(['=== DETAILED UNIT-BY-UNIT INSPECTION LEDGER ===']),
    csvRow([
      'Timestamp (UTC)',
      'Batch ID',
      'Unit ID',
      'Variety',
      'Health Status',
      'Disease Detected',
      'Severity',
      'Confidence',
      'Lesion Count',
      'Decay Area',
      'Color Index',
      'Surface Roughness',
      'Skin Texture',
      'Caliber',
      'Est. Weight',
      'Ripeness Stage',
      'Packing Destination',
      'Recommended Action',
      'Manual Override',
    ]),
    ...rows.map(({ timestamp, batchNumber, result }) =>
      csvRow([
        formatReadableTimestamp(timestamp),
        `BATCH-${String(batchNumber).padStart(3, '0')}`,
        `UNIT-${result.unitId}`,
        result.variety,
        result.status,
        result.disease,
        result.severity,
        `${result.confidence.toFixed(1)}%`,
        result.lesionCount,
        `${result.decayArea.toFixed(1)}%`,
        result.colorIndex,
        result.surfaceRoughness,
        result.texture,
        `CAL-${result.caliber}`,
        `${result.weightGrams} g`,
        result.ripeness,
        result.destination,
        result.action.toUpperCase(),
        result.isOverridden ? 'YES' : 'NO',
      ])
    ),
  ];

  // UTF-8 BOM ensures Microsoft Excel opens special characters and layout cleanly
  const bom = '\uFEFF';
  const csvContent = bom + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `avocado-qa-report-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
