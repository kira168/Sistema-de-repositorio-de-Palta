import ExcelJS from 'exceljs';
import { DetectionThresholds } from './detectionEngine';
import { ExportRow } from './exportCsv';
import { renderUnitThumbnailDataUrl } from './exportReport';

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

function styleStatusCell(cell: ExcelJS.Cell, status: string): void {
  if (status === 'HEALTHY' || status === 'APPROVE') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };
    cell.font = { bold: true, size: 10, color: { argb: 'FF166534' } };
  } else if (status === 'CRITICAL' || status === 'DISCARD') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
    cell.font = { bold: true, size: 10, color: { argb: 'FF991B1B' } };
  } else {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
    cell.font = { bold: true, size: 10, color: { argb: 'FF92400E' } };
  }
}

/**
 * Generates a native, multi-sheet Microsoft Excel (.xlsx) workbook with:
 * 1) Executive Summary (KPIs, Sorting Gates, QA Thresholds)
 * 2) Inspection Ledger with embedded specimen thumbnails and color-coded status cells.
 */
export async function exportExecutiveExcel(
  rows: ExportRow[],
  thresholds: DetectionThresholds
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Avocado Disease Detection System';
  workbook.created = new Date();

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

  const pct = (n: number) => (total > 0 ? n / total : 0);

  // =========================================================================
  // SHEET 1: EXECUTIVE SUMMARY
  // =========================================================================
  const summarySheet = workbook.addWorksheet('Executive Summary', {
    views: [{ showGridLines: true }],
  });

  summarySheet.columns = [
    { width: 34 },
    { width: 20 },
    { width: 16 },
    { width: 30 },
  ];

  // Title Banner
  summarySheet.mergeCells('A1:D1');
  const titleCell = summarySheet.getCell('A1');
  titleCell.value = 'AVOCADO DISEASE DETECTION SYSTEM — QA EXECUTIVE REPORT';
  titleCell.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  summarySheet.getRow(1).height = 34;

  summarySheet.mergeCells('A2:D2');
  const subCell = summarySheet.getCell('A2');
  subCell.value = `Generated: ${new Date().toLocaleString()}   |   QA Calibration: Min Confidence ${thresholds.minConfidence}% • Max Decay ${thresholds.maxDecayArea}% • Alarm Limit ${thresholds.alarmThresholdPct}%`;
  subCell.font = { italic: true, size: 10, color: { argb: 'FF0369A1' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  summarySheet.getRow(2).height = 22;

  // KPI Section Header
  summarySheet.addRow([]);
  const kpiHeader = summarySheet.addRow(['KEY PERFORMANCE METRIC', 'COUNT / VALUE', 'SHARE', 'NOTES']);
  kpiHeader.height = 24;
  kpiHeader.eachCell((cell) => {
    cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    cell.border = THIN_BORDER;
  });

  const kpiRows: Array<[string, number | string, number | string, string, string?]> = [
    ['Total Units Inspected', total, 1, 'Cumulative across batches'],
    ['Healthy Units', healthy, pct(healthy), 'Approved for fresh / export', 'HEALTHY'],
    ['Critical Units (Anthracnose / Stem-end Rot)', critical, pct(critical), 'High-risk decay / rot', 'CRITICAL'],
    ['Infected Units (Avocado Scab)', scab, pct(scab), 'Surface corky lesions', 'INFECTED'],
    ['Average Model Confidence', `${avgConfidence.toFixed(1)}%`, '', 'Optical + texture classifier'],
    ['Average Greenness / Color Index', Number(avgColorIndex.toFixed(1)), '', 'Scale 0–100'],
    ['Average Surface Decay Area', `${avgDecay.toFixed(1)}%`, '', 'Mean affected skin area'],
  ];

  kpiRows.forEach(([label, val, share, notes, badge], idx) => {
    const r = summarySheet.addRow([label, val, share, notes]);
    r.height = 22;
    r.eachCell((cell, col) => {
      cell.border = THIN_BORDER;
      cell.font = { size: 10, color: { argb: 'FF0F172A' } };
      cell.alignment = {
        vertical: 'middle',
        horizontal: col === 2 || col === 3 ? 'center' : 'left',
        indent: col === 1 || col === 4 ? 1 : 0,
      };
      if (idx % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
      if (col === 3 && typeof share === 'number') {
        cell.numFmt = '0.0%';
      }
    });
    if (badge) {
      styleStatusCell(r.getCell(2), badge);
    }
  });

  // Sorting Gates Section
  summarySheet.addRow([]);
  const gateHeader = summarySheet.addRow(['AUTOMATED SORTING GATES', 'UNITS', 'SHARE', 'PACKING DESTINATION']);
  gateHeader.height = 24;
  gateHeader.eachCell((cell) => {
    cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    cell.border = THIN_BORDER;
  });

  const gateRows: Array<[string, number, number, string, string]> = [
    ['Gate A: APPROVE', approved, pct(approved), 'Export Premium / Fresh Market', 'APPROVE'],
    ['Gate B: ISOLATE / MONITOR', isolated, pct(isolated), 'Local Market / Pulp & Oil', 'INFECTED'],
    ['Gate C: DISCARD', discarded, pct(discarded), 'Bio-Waste / Rejected', 'DISCARD'],
  ];

  gateRows.forEach(([label, val, share, dest, badge]) => {
    const r = summarySheet.addRow([label, val, share, dest]);
    r.height = 22;
    r.eachCell((cell, col) => {
      cell.border = THIN_BORDER;
      cell.font = { size: 10, color: { argb: 'FF0F172A' } };
      cell.alignment = {
        vertical: 'middle',
        horizontal: col === 2 || col === 3 ? 'center' : 'left',
        indent: col === 1 || col === 4 ? 1 : 0,
      };
      if (col === 3) cell.numFmt = '0.0%';
    });
    styleStatusCell(r.getCell(1), badge);
  });

  // =========================================================================
  // SHEET 2: INSPECTION LEDGER WITH EMBEDDED SPECIMEN PHOTOS
  // =========================================================================
  const ledgerSheet = workbook.addWorksheet('Inspection Ledger', {
    views: [{ state: 'frozen', ySplit: 3 }],
  });

  ledgerSheet.columns = [
    { width: 11 }, // Specimen photo
    { width: 20 }, // Timestamp
    { width: 12 }, // Batch
    { width: 10 }, // Unit
    { width: 10 }, // Variety
    { width: 13 }, // Status
    { width: 18 }, // Disease
    { width: 11 }, // Severity
    { width: 12 }, // Confidence
    { width: 10 }, // Lesions
    { width: 12 }, // Decay Area
    { width: 11 }, // Color Index
    { width: 15 }, // Caliber / Weight
    { width: 11 }, // Ripeness
    { width: 18 }, // Destination
    { width: 13 }, // Action
  ];

  ledgerSheet.mergeCells('A1:P1');
  const lTitle = ledgerSheet.getCell('A1');
  lTitle.value = 'AVOCADO INSPECTION LEDGER — SPECIMEN PHOTOS & TELEMETRY';
  lTitle.font = { bold: true, size: 13, color: { argb: 'FFFFFFFF' } };
  lTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  lTitle.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ledgerSheet.getRow(1).height = 30;

  ledgerSheet.mergeCells('A2:P2');
  const lSub = ledgerSheet.getCell('A2');
  lSub.value = `Total Records: ${total}   |   Includes real specimen thumbnails with bounding-box classification`;
  lSub.font = { italic: true, size: 10, color: { argb: 'FF0369A1' } };
  lSub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } };
  lSub.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ledgerSheet.getRow(2).height = 20;

  const headerRow = ledgerSheet.addRow([
    'Specimen',
    'Timestamp (UTC)',
    'Batch',
    'Unit',
    'Variety',
    'Status',
    'Disease',
    'Severity',
    'Confidence',
    'Lesions',
    'Decay Area',
    'Color Idx',
    'Caliber / Wt',
    'Ripeness',
    'Destination',
    'Action',
  ]);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = THIN_BORDER;
  });

  ledgerSheet.autoFilter = 'B3:P3';

  const thumbnails = await Promise.all(
    rows.map((row) => renderUnitThumbnailDataUrl(row.result))
  );

  rows.forEach(({ timestamp, batchNumber, result }, idx) => {
    const row = ledgerSheet.addRow([
      '',
      timestamp.replace('T', ' ').slice(0, 19),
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
      `CAL-${result.caliber} (${result.weightGrams}g)`,
      result.ripeness,
      result.destination,
      result.action.toUpperCase(),
    ]);

    row.height = 46;
    const zebra = idx % 2 === 1;

    row.eachCell((cell, col) => {
      cell.border = THIN_BORDER;
      cell.font = { size: 10, color: { argb: 'FF0F172A' } };
      cell.alignment = {
        vertical: 'middle',
        horizontal: col === 7 || col === 15 ? 'left' : 'center',
      };
      if (zebra) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
    });

    styleStatusCell(row.getCell(6), result.status);
    styleStatusCell(row.getCell(16), result.action.toUpperCase());

    const thumbDataUrl = thumbnails[idx];
    if (thumbDataUrl) {
      const base64 = thumbDataUrl.replace(/^data:image\/\w+;base64,/, '');
      const imageId = workbook.addImage({
        base64,
        extension: 'jpeg',
      });
      // Row index in ExcelJS addImage is 0-based (row 4 is index 3)
      ledgerSheet.addImage(imageId, {
        tl: { col: 0.15, row: idx + 3 + 0.08 },
        ext: { width: 52, height: 52 },
      });
    }
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `avocado-qa-report-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
