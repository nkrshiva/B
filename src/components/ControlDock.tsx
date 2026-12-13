import React from 'react';
import { ChevronDown, ChevronUp, Compass, Eye, EyeOff, Info, Layers, Map, X } from 'lucide-react';
import {
  COMPUTED_REGIONS,
  REGION_BY_ID,
  formatNumber,
  type ThemeMode,
  type UnitMode,
} from '../data/surveyMath';
import type { CameraPreset } from '../scene/SurveyScene3D';

interface ControlDockProps {
  selectedRegionId: string | null;
  unit: UnitMode;
  theme: ThemeMode;
  cameraPreset: CameraPreset;
  reliefScale: number;
  collapsed: boolean;
  inspectorOpen: boolean;
  showMarkings: boolean;
  onSelectRegion: (id: string | null) => void;
  onSelectPreset: (preset: CameraPreset) => void;
  onChangeRelief: (scale: number) => void;
  onToggleCollapsed: () => void;
  onToggleMarkings: () => void;
  onOpenInspector: () => void;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  selectedRegionId,
  unit,
  theme,
  cameraPreset,
  reliefScale,
  collapsed,
  inspectorOpen,
  showMarkings,
  onSelectRegion,
  onSelectPreset,
  onChangeRelief,
  onToggleCollapsed,
  onToggleMarkings,
  onOpenInspector,
}) => {
  const regions = COMPUTED_REGIONS;
  const selectedRegion = selectedRegionId ? REGION_BY_ID[selectedRegionId] : null;
  const selectedAreaText = selectedRegion
    ? unit === 'kadi'
      ? `${formatNumber(selectedRegion.areaSqKadi, 1)} sq kadi`
      : `${formatNumber(selectedRegion.areaSqFt, 1)} sq ft`
    : null;

  return (
    <div
      className={`pointer-events-none fixed bottom-2.5 left-1/2 z-20 flex w-max -translate-x-1/2 flex-col items-center transition-transform duration-200 sm:bottom-4 ${
        inspectorOpen ? 'hidden lg:flex lg:-translate-x-[calc(50%+188px)]' : 'flex'
      }`}
      style={{ maxWidth: 'min(900px, calc(100vw - 16px))' }}
    >
      {/* Mobile-Only Compact Selected Parcel Action Bar (keeps 3D view clear) */}
      {selectedRegion && !inspectorOpen && (
        <div className="pointer-events-auto mb-1.5 flex max-w-full items-center gap-1.5 rounded-xl border border-[#ddd3c1] bg-[#fcf9f2] px-2 py-1 shadow-md sm:gap-2 sm:px-2.5 sm:py-1.5 lg:hidden dark:border-[#2f3632] dark:bg-[#1d211f]">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: selectedRegion.colors[theme].accent }}
          />
          <div className="min-w-0 flex-1 truncate">
            <span className="text-xs font-semibold text-[#1f2421] dark:text-[#ede7dc]">
              {selectedRegion.shortName}
            </span>
            <span className="font-mono-tabular ml-1.5 text-[11px] text-[#5d625c] dark:text-[#9fa69e]">
              {selectedAreaText}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenInspector}
            className="inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-lg bg-[#9a632c] px-2 py-1 text-[11px] font-medium whitespace-nowrap text-[#fcf9f2] transition-colors hover:bg-[#825122] focus-visible:outline-2 focus-visible:outline-[#9a632c] sm:min-h-[30px] sm:px-2.5 sm:text-xs dark:bg-[#d49b54] dark:text-[#141716] dark:hover:bg-[#e1ab66]"
          >
            <Info className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>View Details</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectRegion(null)}
            aria-label="Clear parcel selection"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#5d625c] transition-colors hover:bg-[#f1e9da] hover:text-[#1f2421] focus-visible:outline-2 focus-visible:outline-[#9a632c] dark:text-[#9fa69e] dark:hover:bg-[#262b28] dark:hover:text-[#ede7dc]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Collapse / Expand Pill Handle + Floating Markings Toggle (+ Mobile Details Shortcut) */}
      <div className="pointer-events-auto mb-1.5 flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-expanded={!collapsed}
          className="inline-flex items-center gap-1.5 rounded-t-lg rounded-b-md border border-[#ddd3c1] bg-[#fcf9f2] px-3 py-1 text-[11px] font-medium text-[#5d625c] shadow-sm transition-colors hover:text-[#1f2421] focus-visible:outline-2 focus-visible:outline-[#9a632c] dark:border-[#2f3632] dark:bg-[#1d211f] dark:text-[#9fa69e] dark:hover:text-[#ede7dc]"
        >
          {collapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>Hide Controls</span>
            </>
          )}
          <span className="font-mono-tabular ml-0.5 text-[10px] opacity-70">H</span>
        </button>

        <button
          type="button"
          onClick={onToggleMarkings}
          aria-pressed={!showMarkings}
          title={
            showMarkings
              ? 'Hide all floating markings on the 3D map (M)'
              : 'Show floating markings on the 3D map (M)'
          }
          className={`inline-flex items-center gap-1.5 rounded-t-lg rounded-b-md border px-2.5 py-1 text-[11px] font-medium shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] ${
            !showMarkings
              ? 'border-[#9a632c] bg-[#9a632c] text-[#fcf9f2] hover:bg-[#825122] dark:border-[#d49b54] dark:bg-[#d49b54] dark:text-[#141716] dark:hover:bg-[#e1ab66]'
              : 'border-[#ddd3c1] bg-[#fcf9f2] text-[#5d625c] hover:text-[#1f2421] dark:border-[#2f3632] dark:bg-[#1d211f] dark:text-[#9fa69e] dark:hover:text-[#ede7dc]'
          }`}
        >
          {showMarkings ? (
            <>
              <EyeOff className="h-3.5 w-3.5" />
              <span>Hide Markings</span>
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" />
              <span>Show Markings</span>
            </>
          )}
          <span className="font-mono-tabular ml-0.5 text-[10px] opacity-70">M</span>
        </button>

        {!selectedRegion && !inspectorOpen && (
          <button
            type="button"
            onClick={onOpenInspector}
            className="inline-flex items-center gap-1 rounded-t-lg rounded-b-md border border-[#ddd3c1] bg-[#fcf9f2] px-2.5 py-1 text-[11px] font-medium text-[#1f2421] shadow-sm transition-colors hover:bg-[#f1e9da] focus-visible:outline-2 focus-visible:outline-[#9a632c] lg:hidden dark:border-[#2f3632] dark:bg-[#1d211f] dark:text-[#ede7dc] dark:hover:bg-[#262b28]"
          >
            <Info className="h-3 w-3 text-[#9a632c] dark:text-[#d49b54]" />
            <span>Details</span>
          </button>
        )}
      </div>

      {/* Main Dock Surface (solid archival card — zero backdrop-filter over WebGL) */}
      {!collapsed && (
        <div className="survey-scroll pointer-events-auto flex max-h-[38vh] w-full flex-wrap items-center justify-center gap-1.5 overflow-y-auto rounded-xl border border-[#ddd3c1] bg-[#fcf9f2] px-2 py-1.5 shadow-md sm:max-h-none sm:gap-2 sm:overflow-visible sm:px-3 sm:py-2 dark:border-[#2f3632] dark:bg-[#1d211f]">
          {/* Camera Viewpoints */}
          <div
            className="flex flex-wrap items-center justify-center gap-0.5 rounded-lg border border-[#e5dccb] bg-[#f5efe4] p-0.5 sm:gap-1 dark:border-[#2c332f] dark:bg-[#151817]"
            role="group"
            aria-label="Camera viewpoint presets"
          >
            <button
              type="button"
              onClick={() => onSelectPreset('isometric')}
              className={`inline-flex min-h-[30px] items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] sm:min-h-[34px] sm:gap-1.5 sm:px-2.5 sm:text-xs ${
                cameraPreset === 'isometric'
                  ? 'bg-[#fcf9f2] text-[#1f2421] shadow-xs dark:bg-[#262c29] dark:text-[#ede7dc]'
                  : 'text-[#5d625c] hover:text-[#1f2421] dark:text-[#9fa69e] dark:hover:text-[#ede7dc]'
              }`}
            >
              <Compass className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              3D View
            </button>
            <button
              type="button"
              onClick={() => onSelectPreset('plan')}
              className={`inline-flex min-h-[30px] items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] sm:min-h-[34px] sm:gap-1.5 sm:px-2.5 sm:text-xs ${
                cameraPreset === 'plan'
                  ? 'bg-[#fcf9f2] text-[#1f2421] shadow-xs dark:bg-[#262c29] dark:text-[#ede7dc]'
                  : 'text-[#5d625c] hover:text-[#1f2421] dark:text-[#9fa69e] dark:hover:text-[#ede7dc]'
              }`}
            >
              <Map className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              Top Plan
            </button>
            <button
              type="button"
              onClick={() => onSelectPreset('road')}
              className={`inline-flex min-h-[30px] items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] sm:min-h-[34px] sm:gap-1.5 sm:px-2.5 sm:text-xs ${
                cameraPreset === 'road'
                  ? 'bg-[#fcf9f2] text-[#1f2421] shadow-xs dark:bg-[#262c29] dark:text-[#ede7dc]'
                  : 'text-[#5d625c] hover:text-[#1f2421] dark:text-[#9fa69e] dark:hover:text-[#ede7dc]'
              }`}
            >
              <Eye className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              Road AB
            </button>
            {selectedRegionId && (
              <button
                type="button"
                onClick={() => onSelectPreset('focus')}
                className={`inline-flex min-h-[30px] items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] sm:min-h-[34px] sm:gap-1.5 sm:px-2.5 sm:text-xs ${
                  cameraPreset === 'focus'
                    ? 'bg-[#fcf9f2] text-[#1f2421] shadow-xs dark:bg-[#262c29] dark:text-[#ede7dc]'
                    : 'text-[#5d625c] hover:text-[#1f2421] dark:text-[#9fa69e] dark:hover:text-[#ede7dc]'
                }`}
              >
                Focus
              </button>
            )}
          </div>

          <div
            aria-hidden="true"
            className="hidden h-5 w-px bg-[#ddd3c1] sm:block dark:bg-[#2f3632]"
          />

          {/* Quick Region Selector Strip */}
          <div
            className="flex flex-wrap items-center justify-center gap-0.5 sm:gap-1"
            role="group"
            aria-label="Quick parcel selection"
          >
            <button
              type="button"
              onClick={() => onSelectRegion(null)}
              aria-pressed={selectedRegionId === null}
              className={`min-h-[30px] rounded-md px-1.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] sm:min-h-[34px] sm:px-2 sm:text-xs ${
                selectedRegionId === null
                  ? 'bg-[#1f2421] text-[#fcf9f2] dark:bg-[#d49b54] dark:text-[#141716]'
                  : 'text-[#5d625c] hover:bg-[#f1e9da] hover:text-[#1f2421] dark:text-[#9fa69e] dark:hover:bg-[#262b28] dark:hover:text-[#ede7dc]'
              }`}
            >
              Overview
            </button>
            {regions.map((r) => {
              const active = selectedRegionId === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onSelectRegion(active ? null : r.id)}
                  aria-pressed={active}
                  title={r.name}
                  className={`min-h-[30px] rounded-md px-1.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] sm:min-h-[34px] sm:px-2 sm:text-xs ${
                    active
                      ? 'bg-[#9a632c] text-[#fcf9f2] dark:bg-[#d49b54] dark:text-[#141716]'
                      : 'text-[#5d625c] hover:bg-[#f1e9da] hover:text-[#1f2421] dark:text-[#9fa69e] dark:hover:bg-[#262b28] dark:hover:text-[#ede7dc]'
                  }`}
                >
                  {r.shortName}
                </button>
              );
            })}
          </div>

          <div
            aria-hidden="true"
            className="hidden h-5 w-px bg-[#ddd3c1] md:block dark:bg-[#2f3632]"
          />

          {/* Relief Depth Toggle */}
          <button
            type="button"
            onClick={() => onChangeRelief(reliefScale > 0.5 ? 0.25 : 1.0)}
            className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[#ddd3c1] bg-[#f5efe4] px-2 py-1 text-[11px] font-medium whitespace-nowrap text-[#1f2421] transition-colors hover:bg-[#ebe2d2] focus-visible:outline-2 focus-visible:outline-[#9a632c] sm:min-h-[34px] sm:gap-1.5 sm:px-2.5 sm:text-xs dark:border-[#2f3632] dark:bg-[#262b28] dark:text-[#ede7dc] dark:hover:bg-[#313834]"
            title="Switch between flat drafting plate and raised 3D architectural slabs"
          >
            <Layers className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>{reliefScale > 0.5 ? '3D Relief' : 'Flat Plate'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
