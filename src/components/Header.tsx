import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Gauge,
  Hand,
  SkipForward,
  Radio,
  Upload,
  Camera,
  Flame,
  Download,
  Volume2,
  VolumeX,
  FileText,
} from 'lucide-react';
import { AvocadoVariety } from '../engine/detectionEngine';

interface HeaderProps {
  isRunning: boolean;
  manualMode: boolean;
  speed: number;
  batchNumber: number;
  variety: AvocadoVariety;
  heatmapEnabled: boolean;
  soundEnabled: boolean;
  onToggleRunning: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
  onVarietyChange: (variety: AvocadoVariety) => void;
  onToggleManualMode: () => void;
  onToggleHeatmap: () => void;
  onToggleSound: () => void;
  onScanNext: () => void;
  onUploadPhotos: (files: FileList) => void;
  onOpenCamera: () => void;
  onExportCsv: () => void;
  onExportReport: () => void;
  canScanNext: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  isRunning,
  manualMode,
  speed,
  batchNumber,
  variety,
  heatmapEnabled,
  soundEnabled,
  onToggleRunning,
  onReset,
  onSpeedChange,
  onVarietyChange,
  onToggleManualMode,
  onToggleHeatmap,
  onToggleSound,
  onScanNext,
  onUploadPhotos,
  onOpenCamera,
  onExportCsv,
  onExportReport,
  canScanNext,
}) => {
  const [clock, setClock] = useState<string>(() => new Date().toLocaleTimeString('en-GB'));
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(new Date().toLocaleTimeString('en-GB'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const statusText = manualMode
    ? 'MANUAL STEP'
    : isRunning
      ? 'ACTIVE'
      : 'PAUSED';

  const statusColor = manualMode
    ? 'text-cyan-400 border-cyan-500/40 bg-cyan-500/10'
    : isRunning
      ? 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10'
      : 'text-amber-400 border-amber-500/40 bg-amber-500/10';

  const dotColor = manualMode
    ? 'bg-cyan-400'
    : isRunning
      ? 'bg-emerald-400 animate-ping'
      : 'bg-amber-400';

  return (
    <header className="hud-panel hud-panel-glow rounded-xl px-4 py-3.5 sm:px-6">
      <div className="flex flex-col gap-3">
        {/* Top Row: Title, Status, Clock, Variety */}
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-cyan-400/40 bg-cyan-500/10 text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.2)]">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-bold tracking-wider text-slate-50 sm:text-xl">
                  AVOCADO DISEASE DETECTION SYSTEM
                </h1>
                <span className="rounded border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-300">
                  BATCH #{String(batchNumber).padStart(3, '0')}
                </span>
              </div>
              <p className="mt-0.5 text-xs tracking-wide text-cyan-200/70 sm:text-sm">
                Real-Time Optical, Spectral &amp; Packing Analysis Module
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Blinking Scan Status */}
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold tracking-wider ${statusColor}`}
            >
              <span className="relative flex h-2.5 w-2.5">
                <span
                  className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${dotColor}`}
                />
                <span
                  className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                    manualMode
                      ? 'bg-cyan-400'
                      : isRunning
                        ? 'bg-emerald-400'
                        : 'bg-amber-400'
                  }`}
                />
              </span>
              <span>SCAN STATUS: {statusText}</span>
            </div>

            {/* Variety Selector */}
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1 font-mono text-xs">
              <span className="text-slate-500">VARIETY</span>
              <select
                value={variety}
                onChange={(e) => onVarietyChange(e.target.value as AvocadoVariety)}
                aria-label="Avocado variety"
                className="bg-transparent font-semibold text-cyan-300 outline-none cursor-pointer"
              >
                <option value="Hass" className="bg-slate-900 text-slate-100">
                  Hass
                </option>
                <option value="Fuerte" className="bg-slate-900 text-slate-100">
                  Fuerte
                </option>
                <option value="Nabal" className="bg-slate-900 text-slate-100">
                  Nabal
                </option>
              </select>
            </div>

            {/* Session Clock */}
            <div className="rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 font-mono text-xs text-slate-300">
              <span className="mr-1.5 text-slate-500">SESSION</span>
              <span className="font-semibold text-cyan-300">{clock}</span>
            </div>
          </div>
        </div>

        {/* Bottom Row: Controls & Tools */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cyan-500/15 pt-2.5">
          {/* Playback & Speed */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleRunning}
              disabled={manualMode}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                manualMode
                  ? 'cursor-not-allowed border-slate-700/60 bg-slate-800/40 text-slate-500'
                  : isRunning
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                    : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
              }`}
            >
              {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isRunning ? 'Pause' : 'Start'}
            </button>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600/60 bg-slate-800/70 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Batch
            </button>

            <div className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1">
              <Gauge className="h-3.5 w-3.5 text-cyan-400" />
              <span className="font-mono text-[11px] text-slate-400">SPD</span>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={speed}
                onChange={(e) => onSpeedChange(Number(e.target.value))}
                aria-label="Scan speed multiplier"
                className="h-1.5 w-16 cursor-pointer accent-cyan-400"
              />
              <span className="w-5 font-mono text-xs font-bold text-cyan-300">{speed}x</span>
            </div>

            <button
              type="button"
              onClick={onToggleManualMode}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                manualMode
                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                  : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-cyan-400/40'
              }`}
            >
              <Hand className="h-3.5 w-3.5" />
              Manual
            </button>

            {manualMode && (
              <button
                type="button"
                onClick={onScanNext}
                disabled={!canScanNext}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/60 bg-cyan-500/25 px-3 py-1.5 font-mono text-xs font-bold text-cyan-100 transition hover:bg-cyan-500/35 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <SkipForward className="h-3.5 w-3.5" />
                SCAN NEXT
              </button>
            )}
          </div>

          {/* Optical Tools, Camera, Upload, Export & Sound */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleHeatmap}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                heatmapEnabled
                  ? 'border-orange-400/60 bg-orange-500/20 text-orange-200 shadow-[0_0_12px_rgba(249,115,22,0.2)]'
                  : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-orange-400/40'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Heatmap
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onUploadPhotos(e.target.files);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Analyze 1-5 real avocado photos using pixel inspection"
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Photos
            </button>

            <button
              type="button"
              onClick={onOpenCamera}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
            >
              <Camera className="h-3.5 w-3.5" />
              Live Camera
            </button>

            <button
              type="button"
              onClick={onExportCsv}
              title="Download styled multi-sheet Excel workbook (.xlsx) with embedded photos"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20"
            >
              <Download className="h-3.5 w-3.5" />
              Export Excel (.xlsx)
            </button>

            <button
              type="button"
              onClick={onExportReport}
              title="Open visual Executive Report with avocado photos (Save as PDF)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/30"
            >
              <FileText className="h-3.5 w-3.5" />
              Visual PDF Report
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              title={soundEnabled ? 'Mute audio alerts' : 'Enable audio alerts'}
              className={`inline-flex items-center justify-center rounded-lg border p-1.5 transition ${
                soundEnabled
                  ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-700/80 bg-slate-800/60 text-slate-400'
              }`}
              aria-label="Toggle sound alerts"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
