import React from 'react';
import { ChevronDown, ChevronUp, Compass, Eye, Layers, Map } from 'lucide-react';
import { SURVEY_PLANS, type PlanVersion } from '../data/surveyMath';
import type { CameraPreset } from '../scene/SurveyScene3D';

interface ControlDockProps {
  planVersion: PlanVersion;
  selectedRegionId: string | null;
  cameraPreset: CameraPreset;
  reliefScale: number;
  collapsed: boolean;
  inspectorOpen: boolean;
  onSelectRegion: (id: string | null) => void;
  onSelectPreset: (preset: CameraPreset) => void;
  onChangeRelief: (scale: number) => void;
  onToggleCollapsed: () => void;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  planVersion,
  selectedRegionId,
  cameraPreset,
  reliefScale,
  collapsed,
  inspectorOpen,
  onSelectRegion,
  onSelectPreset,
  onChangeRelief,
  onToggleCollapsed,
}) => {
  const regions = SURVEY_PLANS[planVersion].regions;
  return (
    <div
      className={`pointer-events-none fixed bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center transition-transform duration-200 ${
        inspectorOpen ? 'hidden lg:flex lg:-translate-x-[calc(50%+188px)]' : 'flex'
      }`}
      style={{ maxWidth: 'min(900px, 94vw)' }}
    >
      {/* Collapse / Expand Pill Handle */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg rounded-b-md border border-[#ddd3c1] bg-[#fcf9f2] px-3 py-1 text-[11px] font-medium text-[#5d625c] shadow-sm transition-colors hover:text-[#1f2421] focus-visible:outline-2 focus-visible:outline-[#9a632c] dark:border-[#2f3632] dark:bg-[#1d211f] dark:text-[#9fa69e] dark:hover:text-[#ede7dc]"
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

      {/* Main Dock Surface (solid archival card — zero backdrop-filter over WebGL) */}
      {!collapsed && (
        <div className="pointer-events-auto flex w-full flex-wrap items-center justify-center gap-2 rounded-xl border border-[#ddd3c1] bg-[#fcf9f2] px-3 py-2 shadow-md dark:border-[#2f3632] dark:bg-[#1d211f]">
          {/* Camera Viewpoints */}
          <div
            className="flex items-center gap-1 rounded-lg border border-[#e5dccb] bg-[#f5efe4] p-0.5 dark:border-[#2c332f] dark:bg-[#151817]"
            role="group"
            aria-label="Camera viewpoint presets"
          >
            <button
              type="button"
              onClick={() => onSelectPreset('isometric')}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] ${
                cameraPreset === 'isometric'
                  ? 'bg-[#fcf9f2] text-[#1f2421] shadow-xs dark:bg-[#262c29] dark:text-[#ede7dc]'
                  : 'text-[#5d625c] hover:text-[#1f2421] dark:text-[#9fa69e] dark:hover:text-[#ede7dc]'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              3D View
            </button>
            <button
              type="button"
              onClick={() => onSelectPreset('plan')}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] ${
                cameraPreset === 'plan'
                  ? 'bg-[#fcf9f2] text-[#1f2421] shadow-xs dark:bg-[#262c29] dark:text-[#ede7dc]'
                  : 'text-[#5d625c] hover:text-[#1f2421] dark:text-[#9fa69e] dark:hover:text-[#ede7dc]'
              }`}
            >
              <Map className="h-3.5 w-3.5" />
              Top Plan
            </button>
            <button
              type="button"
              onClick={() => onSelectPreset('road')}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] ${
                cameraPreset === 'road'
                  ? 'bg-[#fcf9f2] text-[#1f2421] shadow-xs dark:bg-[#262c29] dark:text-[#ede7dc]'
                  : 'text-[#5d625c] hover:text-[#1f2421] dark:text-[#9fa69e] dark:hover:text-[#ede7dc]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Road AB
            </button>
            {selectedRegionId && (
              <button
                type="button"
                onClick={() => onSelectPreset('focus')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] ${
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
            className="flex flex-wrap items-center justify-center gap-1"
            role="group"
            aria-label="Quick parcel selection"
          >
            <button
              type="button"
              onClick={() => onSelectRegion(null)}
              aria-pressed={selectedRegionId === null}
              className={`min-h-[34px] rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] ${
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
                  className={`min-h-[34px] rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] ${
                    active
                      ? 'bg-[#9a632c] text-[#fcf9f2] dark:bg-[#d49b54] dark:text-[#141716]'
                      : r.lockedInVersion
                        ? 'text-[#7a7d77] hover:bg-[#f1e9da] hover:text-[#1f2421] dark:text-[#7c837e] dark:hover:bg-[#262b28] dark:hover:text-[#ede7dc]'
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
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[#ddd3c1] bg-[#f5efe4] px-2.5 py-1 text-xs font-medium whitespace-nowrap text-[#1f2421] transition-colors hover:bg-[#ebe2d2] focus-visible:outline-2 focus-visible:outline-[#9a632c] dark:border-[#2f3632] dark:bg-[#262b28] dark:text-[#ede7dc] dark:hover:bg-[#313834]"
            title="Switch between flat drafting plate and raised 3D architectural slabs"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>{reliefScale > 0.5 ? '3D Relief' : 'Flat Plate'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
