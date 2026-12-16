import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AvocadoVariety,
  BatchStats,
  DEFAULT_THRESHOLDS,
  DetectionThresholds,
  LogEntry,
  RecommendedAction,
  ScanResult,
  SortingGateCounts,
  SpectrumPoint,
  SystemTelemetry,
  UnitScanPhase,
  createInitialBatch,
  detectionService,
} from './engine/detectionEngine';
import { analyzeAvocadoImage } from './engine/imageAnalyzer';
import { playScanBeep } from './engine/soundAlert';
import { ExportRow } from './engine/exportCsv';
import { exportExecutiveExcel } from './engine/exportExcel';
import { openExecutiveReport } from './engine/exportReport';
import { Header } from './components/Header';
import { ScanBelt } from './components/ScanBelt';
import { PackingAndControlsBar } from './components/PackingAndControlsBar';
import { BatchDonut } from './components/BatchDonut';
import { MetricsBars } from './components/MetricsBars';
import { SpectrumChart } from './components/SpectrumChart';
import { EventLogPanel } from './components/EventLogPanel';
import { FooterMetrics } from './components/FooterMetrics';
import { InspectionModal } from './components/InspectionModal';
import { CameraModal } from './components/CameraModal';

function summarizeBatch(batch: ScanResult[]): BatchStats {
  return batch.reduce<BatchStats>(
    (acc, unit) => {
      acc.totalScanned += 1;
      if (unit.status === 'HEALTHY') acc.healthyCount += 1;
      else if (unit.status === 'CRITICAL') acc.criticalCount += 1;
      else acc.scabCount += 1;
      return acc;
    },
    { totalScanned: 0, healthyCount: 0, criticalCount: 0, scabCount: 0 }
  );
}

function summarizeGates(batch: ScanResult[]): SortingGateCounts {
  return batch.reduce<SortingGateCounts>(
    (acc, unit) => {
      if (unit.action === 'Approve') acc.approved += 1;
      else if (unit.action === 'Discard') acc.discarded += 1;
      else acc.isolated += 1;
      return acc;
    },
    { approved: 0, isolated: 0, discarded: 0 }
  );
}

function makeLogEntry(batchNumber: number, unit: ScanResult): LogEntry {
  const level: LogEntry['level'] =
    unit.status === 'CRITICAL' ? 'critical' : unit.status === 'INFECTED' ? 'warning' : 'info';
  const detail =
    unit.status === 'HEALTHY'
      ? `HEALTHY (Cal ${unit.caliber}, ${unit.weightGrams}g) -> ${unit.destination.toUpperCase()}`
      : `${unit.disease} (${unit.severity}, ${unit.decayArea.toFixed(1)}% decay) -> ${unit.action.toUpperCase()}`;

  return {
    id: `${batchNumber}-${unit.unitId}-${unit.seed}-${Date.now()}`,
    timestamp: new Date().toLocaleTimeString('en-GB'),
    batchNumber,
    unitId: unit.unitId,
    message: detail,
    level,
  };
}

const ALL_COMPLETE: UnitScanPhase[] = [
  'complete',
  'complete',
  'complete',
  'complete',
  'complete',
];

const ALL_ENTERING: UnitScanPhase[] = [
  'entering',
  'entering',
  'entering',
  'entering',
  'entering',
];

export function App() {
  const initialUnits = useMemo(() => createInitialBatch('Hass'), []);

  const [variety, setVariety] = useState<AvocadoVariety>('Hass');
  const [thresholds, setThresholds] = useState<DetectionThresholds>(DEFAULT_THRESHOLDS);
  const [batchNumber, setBatchNumber] = useState<number>(42);
  const [units, setUnits] = useState<ScanResult[]>(initialUnits);
  const [phases, setPhases] = useState<UnitScanPhase[]>(ALL_COMPLETE);
  const [stats, setStats] = useState<BatchStats>(() => summarizeBatch(initialUnits));
  const [gates, setGates] = useState<SortingGateCounts>(() => summarizeGates(initialUnits));
  const [spectrum, setSpectrum] = useState<SpectrumPoint[]>(() =>
    detectionService.getSpectrumProfile(initialUnits, 'Hass')
  );
  const [logs, setLogs] = useState<LogEntry[]>(() =>
    initialUnits.map((u) => makeLogEntry(42, u)).reverse()
  );
  const [history, setHistory] = useState<ExportRow[]>(() =>
    initialUnits.map((u) => ({
      timestamp: new Date().toISOString(),
      batchNumber: 42,
      result: u,
    }))
  );

  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [manualMode, setManualMode] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);
  const [heatmapEnabled, setHeatmapEnabled] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [nextScanSeconds, setNextScanSeconds] = useState<number>(6);
  const [isUnitAnimating, setIsUnitAnimating] = useState<boolean>(false);
  const [inspectedUnit, setInspectedUnit] = useState<ScanResult | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);

  const [telemetry, setTelemetry] = useState<SystemTelemetry>({
    cpu: 42,
    gpu: 67,
    temp: 54,
  });

  const timersRef = useRef<number[]>([]);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearScheduledTimers();
  }, [clearScheduledTimers]);

  // Fluctuating system telemetry in footer
  useEffect(() => {
    const id = window.setInterval(() => {
      setTelemetry((prev) => {
        const deltaCpu = Math.round((Math.random() - 0.5) * 8);
        const deltaGpu = Math.round((Math.random() - 0.5) * 10);
        const deltaTemp = Math.round((Math.random() - 0.5) * 3);
        return {
          cpu: Math.min(89, Math.max(22, prev.cpu + deltaCpu)),
          gpu: Math.min(96, Math.max(38, prev.gpu + deltaGpu)),
          temp: Math.min(72, Math.max(46, prev.temp + deltaTemp)),
        };
      });
    }, 1500);
    return () => window.clearInterval(id);
  }, []);

  const completedCount = useMemo(
    () => phases.filter((p) => p === 'complete').length,
    [phases]
  );
  const progress = completedCount * 20;

  const infectionRatePct = useMemo(() => {
    if (stats.totalScanned === 0) return 0;
    return ((stats.criticalCount + stats.scabCount) / stats.totalScanned) * 100;
  }, [stats]);

  const commitUnitComplete = useCallback(
    (unit: ScanResult, batchSnapshot: ScanResult[], index: number, activeBatch: number) => {
      setPhases((prev) => {
        const next = [...prev];
        next[index] = 'complete';
        return next;
      });

      setStats((prev) => {
        const nextStats: BatchStats = {
          totalScanned: prev.totalScanned + 1,
          healthyCount: prev.healthyCount + (unit.status === 'HEALTHY' ? 1 : 0),
          criticalCount: prev.criticalCount + (unit.status === 'CRITICAL' ? 1 : 0),
          scabCount: prev.scabCount + (unit.status === 'INFECTED' ? 1 : 0),
        };
        if (soundEnabled) {
          const nextInfPct =
            ((nextStats.criticalCount + nextStats.scabCount) / nextStats.totalScanned) * 100;
          if (nextInfPct >= thresholds.alarmThresholdPct && unit.status !== 'HEALTHY') {
            playScanBeep('alarm');
          } else {
            playScanBeep(unit.status === 'HEALTHY' ? 'healthy' : 'alert');
          }
        }
        return nextStats;
      });

      setGates((prev) => ({
        approved: prev.approved + (unit.action === 'Approve' ? 1 : 0),
        discarded: prev.discarded + (unit.action === 'Discard' ? 1 : 0),
        isolated: prev.isolated + (unit.action === 'Isolate' || unit.action === 'Monitor' ? 1 : 0),
      }));

      setLogs((prev) => [makeLogEntry(activeBatch, unit), ...prev].slice(0, 40));
      setHistory((prev) => [
        ...prev,
        { timestamp: new Date().toISOString(), batchNumber: activeBatch, result: unit },
      ]);

      const completedSoFar = batchSnapshot.slice(0, index + 1);
      setSpectrum(detectionService.getSpectrumProfile(completedSoFar, variety));
    },
    [soundEnabled, thresholds.alarmThresholdPct, variety]
  );

  const animateSingleUnit = useCallback(
    (
      index: number,
      batchSnapshot: ScanResult[],
      speedMultiplier: number,
      activeBatch: number
    ) => {
      setIsUnitAnimating(true);
      const scanMs = Math.max(200, Math.round(550 / speedMultiplier));
      const boxMs = Math.max(350, Math.round(1050 / speedMultiplier));

      setPhases((prev) => {
        const next = [...prev];
        next[index] = 'scanning';
        return next;
      });

      const t1 = window.setTimeout(() => {
        setPhases((prev) => {
          const next = [...prev];
          next[index] = 'boxed';
          return next;
        });
      }, scanMs);

      const t2 = window.setTimeout(() => {
        commitUnitComplete(batchSnapshot[index], batchSnapshot, index, activeBatch);
        setIsUnitAnimating(false);
      }, boxMs);

      timersRef.current.push(t1, t2);
    },
    [commitUnitComplete]
  );

  const startNewBatch = useCallback(
    async (nextNum: number) => {
      clearScheduledTimers();
      setIsUnitAnimating(false);
      const nextBatch = await detectionService.scanBatch(nextNum, 5, variety, thresholds);
      setBatchNumber(nextNum);
      setUnits(nextBatch);
      setPhases([...ALL_ENTERING]);
      setNextScanSeconds(Math.max(2, Math.round(6 / speed)));
      return nextBatch;
    },
    [clearScheduledTimers, speed, variety, thresholds]
  );

  // Automatic sequential scan progression
  useEffect(() => {
    if (manualMode || !isRunning || isUnitAnimating) return;

    const nextIndex = phases.findIndex((p) => p !== 'complete');
    if (nextIndex !== -1) {
      const delay = window.setTimeout(() => {
        animateSingleUnit(nextIndex, units, speed, batchNumber);
      }, Math.max(120, Math.round(280 / speed)));
      timersRef.current.push(delay);
      return () => window.clearTimeout(delay);
    }
  }, [manualMode, isRunning, isUnitAnimating, phases, units, speed, batchNumber, animateSingleUnit]);

  // Countdown to next batch when current batch is 100% complete
  useEffect(() => {
    if (manualMode || !isRunning || completedCount < 5) return;

    const interval = window.setInterval(() => {
      setNextScanSeconds((prev) => {
        if (prev <= 1) {
          void startNewBatch(batchNumber + 1);
          return Math.max(2, Math.round(6 / speed));
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [manualMode, isRunning, completedCount, batchNumber, speed, startNewBatch]);

  const handleToggleRunning = () => {
    if (manualMode) return;
    setIsRunning((prev) => {
      if (prev) {
        clearScheduledTimers();
        setIsUnitAnimating(false);
      }
      return !prev;
    });
  };

  const handleReset = () => {
    clearScheduledTimers();
    setIsUnitAnimating(false);
    const fresh = createInitialBatch(variety);
    setBatchNumber(1);
    setUnits(fresh);
    setPhases([...ALL_COMPLETE]);
    setStats(summarizeBatch(fresh));
    setGates(summarizeGates(fresh));
    setSpectrum(detectionService.getSpectrumProfile(fresh, variety));
    setLogs(fresh.map((u) => makeLogEntry(1, u)).reverse());
    setHistory(
      fresh.map((u) => ({ timestamp: new Date().toISOString(), batchNumber: 1, result: u }))
    );
    setNextScanSeconds(Math.max(2, Math.round(6 / speed)));
  };

  const handleToggleManualMode = () => {
    clearScheduledTimers();
    setIsUnitAnimating(false);
    setManualMode((prev) => !prev);
  };

  const handleScanNext = async () => {
    if (!manualMode || isUnitAnimating) return;

    const nextIndex = phases.findIndex((p) => p !== 'complete');
    if (nextIndex === -1) {
      const nextNum = batchNumber + 1;
      const nextBatch = await startNewBatch(nextNum);
      animateSingleUnit(0, nextBatch, speed, nextNum);
    } else {
      animateSingleUnit(nextIndex, units, speed, batchNumber);
    }
  };

  const handleUploadPhotos = async (files: FileList) => {
    clearScheduledTimers();
    setIsUnitAnimating(false);
    const selected = Array.from(files).slice(0, 5);
    const nextNum = batchNumber + 1;

    const analyzedBatch = await Promise.all(
      Array.from({ length: 5 }, (_, idx) => {
        const file = selected[idx % selected.length];
        const objectUrl = URL.createObjectURL(file);
        const unitId = String(idx + 1).padStart(2, '0');
        return analyzeAvocadoImage(objectUrl, unitId, variety, thresholds);
      })
    );

    setBatchNumber(nextNum);
    setUnits(analyzedBatch);
    setPhases([...ALL_ENTERING]);
    setNextScanSeconds(Math.max(2, Math.round(6 / speed)));
  };

  const handleCaptureCameraImage = async (dataUrl: string) => {
    clearScheduledTimers();
    setIsUnitAnimating(false);
    const nextNum = batchNumber + 1;
    const capturedUnit = await analyzeAvocadoImage(dataUrl, '01', variety, thresholds);
    const restUnits = await detectionService.scanBatch(nextNum, 4, variety, thresholds);
    const merged: ScanResult[] = [
      capturedUnit,
      ...restUnits.map((u, idx) => ({ ...u, unitId: String(idx + 2).padStart(2, '0') })),
    ];

    setBatchNumber(nextNum);
    setUnits(merged);
    setPhases([...ALL_ENTERING]);
    setNextScanSeconds(Math.max(2, Math.round(6 / speed)));
  };

  const handleOverrideAction = (
    unitId: string,
    seed: number,
    newAction: RecommendedAction
  ) => {
    setUnits((prev) =>
      prev.map((u) => {
        if (u.unitId !== unitId || u.seed !== seed) return u;
        const destination =
          newAction === 'Approve'
            ? 'Export Premium'
            : newAction === 'Discard'
              ? 'Discard'
              : 'Local Market';
        return {
          ...u,
          action: newAction,
          destination,
          isOverridden: true,
        };
      })
    );

    setGates((prev) => {
      const target = units.find((u) => u.unitId === unitId && u.seed === seed);
      if (!target || target.action === newAction) return prev;
      const next = { ...prev };
      if (target.action === 'Approve') next.approved = Math.max(0, next.approved - 1);
      else if (target.action === 'Discard') next.discarded = Math.max(0, next.discarded - 1);
      else next.isolated = Math.max(0, next.isolated - 1);

      if (newAction === 'Approve') next.approved += 1;
      else if (newAction === 'Discard') next.discarded += 1;
      else next.isolated += 1;
      return next;
    });

    setLogs((prev) =>
      [
        {
          id: `ovr-${unitId}-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString('en-GB'),
          batchNumber,
          unitId,
          message: `OPERATOR OVERRIDE -> ${newAction.toUpperCase()}`,
          level: newAction === 'Discard' ? ('critical' as const) : ('info' as const),
        },
        ...prev,
      ].slice(0, 40)
    );
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col gap-4 p-3 sm:p-5">
      <Header
        isRunning={isRunning}
        manualMode={manualMode}
        speed={speed}
        batchNumber={batchNumber}
        variety={variety}
        heatmapEnabled={heatmapEnabled}
        soundEnabled={soundEnabled}
        onToggleRunning={handleToggleRunning}
        onReset={handleReset}
        onSpeedChange={setSpeed}
        onVarietyChange={setVariety}
        onToggleManualMode={handleToggleManualMode}
        onToggleHeatmap={() => setHeatmapEnabled((v) => !v)}
        onToggleSound={() => setSoundEnabled((v) => !v)}
        onScanNext={() => void handleScanNext()}
        onUploadPhotos={(files) => void handleUploadPhotos(files)}
        onOpenCamera={() => setIsCameraOpen(true)}
        onExportCsv={() => void exportExecutiveExcel(history, thresholds)}
        onExportReport={() => void openExecutiveReport(history, thresholds)}
        canScanNext={!isUnitAnimating}
      />

      <ScanBelt
        units={units}
        phases={phases}
        isRunning={isRunning}
        manualMode={manualMode}
        heatmapEnabled={heatmapEnabled}
        onSelectUnit={setInspectedUnit}
      />

      <PackingAndControlsBar
        gates={gates}
        thresholds={thresholds}
        onThresholdsChange={setThresholds}
      />

      {/* Three Analysis Panels */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <BatchDonut stats={stats} />
        <MetricsBars units={units} phases={phases} />
        <SpectrumChart data={spectrum} />
      </section>

      <EventLogPanel
        logs={logs}
        infectionRatePct={infectionRatePct}
        alarmThresholdPct={thresholds.alarmThresholdPct}
      />

      <FooterMetrics
        telemetry={telemetry}
        batchNumber={batchNumber}
        progress={progress}
        nextScanSeconds={nextScanSeconds}
        manualMode={manualMode}
      />

      <InspectionModal
        unit={inspectedUnit}
        initialHeatmap={heatmapEnabled}
        onClose={() => setInspectedUnit(null)}
        onOverrideAction={handleOverrideAction}
      />

      <CameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCaptureImage={(dataUrl) => void handleCaptureCameraImage(dataUrl)}
      />
    </div>
  );
}

export default App;
