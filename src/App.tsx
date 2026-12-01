import { useCallback, useEffect, useState } from 'react';
import { Download, Moon, PanelRightClose, PanelRightOpen, Sun } from 'lucide-react';
import { ControlDock } from './components/ControlDock';
import { SurveyInspector } from './components/SurveyInspector';
import {
  SURVEY_PLANS,
  type PlanVersion,
  type ThemeMode,
  type UnitMode,
} from './data/surveyMath';
import { SurveyScene3D, type CameraPreset } from './scene/SurveyScene3D';
import { downloadStandaloneSurveyHtml } from './utils/exportStandaloneHtml';

const isDesktopViewport = () =>
  typeof window !== 'undefined' && window.innerWidth >= 1024;

export default function App() {
  const [planVersion, setPlanVersion] = useState<PlanVersion>('v2');
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [hoveredRegionId, setHoveredRegionId] = useState<string | null>(null);
  const [unit, setUnit] = useState<UnitMode>('kadi');
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('isometric');
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [reliefScale, setReliefScale] = useState(1.0);
  const [inspectorOpen, setInspectorOpen] = useState(isDesktopViewport);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const handleSelectRegion = useCallback((id: string | null) => {
    setSelectedRegionId(id);
    if (id !== null && isDesktopViewport()) {
      setInspectorOpen(true);
    }
  }, []);

  const handleSelectPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraTrigger((n) => n + 1);
  }, []);

  const handleExportHtml = useCallback(() => {
    downloadStandaloneSurveyHtml(planVersion);
    setExportNotice('Standalone HTML survey map (V1 & V2) downloaded.');
    window.setTimeout(() => {
      setExportNotice((curr) =>
        curr === 'Standalone HTML survey map (V1 & V2) downloaded.' ? null : curr,
      );
    }, 3200);
  }, [planVersion]);

  // Global keyboard accessibility shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      const activeRegions = SURVEY_PLANS[planVersion].regions;

      if (e.key === 'Escape') {
        setSelectedRegionId(null);
      } else if (e.key === 'v' || e.key === 'V') {
        setPlanVersion((prev) => (prev === 'v1' ? 'v2' : 'v1'));
      } else if (e.key === 'u' || e.key === 'U') {
        setUnit((prev) => (prev === 'kadi' ? 'feet' : 'kadi'));
      } else if (e.key === 't' || e.key === 'T') {
        setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedRegionId((curr) => {
          const idx = activeRegions.findIndex((r) => r.id === curr);
          return activeRegions[(idx + 1) % activeRegions.length].id;
        });
        if (isDesktopViewport()) setInspectorOpen(true);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedRegionId((curr) => {
          const idx = activeRegions.findIndex((r) => r.id === curr);
          const next = idx <= 0 ? activeRegions.length - 1 : idx - 1;
          return activeRegions[next].id;
        });
        if (isDesktopViewport()) setInspectorOpen(true);
      } else if (e.key >= '1' && e.key <= '6') {
        const partId = `part-${e.key}`;
        setSelectedRegionId((curr) => (curr === partId ? null : partId));
        if (isDesktopViewport()) setInspectorOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [planVersion]);

  const activePlan = SURVEY_PLANS[planVersion];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#f5efe4] text-[#1f2421] supports-[height:100dvh]:h-dvh dark:bg-[#141716] dark:text-[#ede7dc]">
      {/* Full-Bleed 3D Cadastral Survey Canvas */}
      <main className="h-full w-full">
        <SurveyScene3D
          planVersion={planVersion}
          selectedRegionId={selectedRegionId}
          hoveredRegionId={hoveredRegionId}
          unit={unit}
          theme={theme}
          cameraPreset={cameraPreset}
          cameraTrigger={cameraTrigger}
          reliefScale={reliefScale}
          inspectorOpen={inspectorOpen}
          onSelectRegion={handleSelectRegion}
          onHoverRegion={setHoveredRegionId}
        />
      </main>

      {/* Clean Minimal Top Bar (Solid archival surface, no backdrop-filter over WebGL) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-1.5 px-2 py-2 sm:gap-3 sm:px-4 sm:py-3">
        {/* Top-Left V1 / V2 Switcher + Survey Title */}
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-[#ddd3c1] bg-[#fcf9f2] p-1 pr-2.5 shadow-sm sm:gap-2.5 sm:p-1.5 sm:pr-3.5 dark:border-[#2f3632] dark:bg-[#1d211f]">
          <div
            role="group"
            aria-label="Partition plan version"
            className="flex items-center rounded-lg border border-[#e5dccb] bg-[#f5efe4] p-0.5 dark:border-[#2c332f] dark:bg-[#141716]"
          >
            <button
              type="button"
              onClick={() => setPlanVersion('v1')}
              aria-pressed={planVersion === 'v1'}
              title="V1 — Locked equal-area split (Press V to switch)"
              className={`min-h-[30px] rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] sm:min-h-[34px] sm:px-3 ${
                planVersion === 'v1'
                  ? 'bg-[#9a632c] text-[#fcf9f2] shadow-xs dark:bg-[#d49b54] dark:text-[#141716]'
                  : 'text-[#5d625c] hover:text-[#1f2421] dark:text-[#9fa69e] dark:hover:text-[#ede7dc]'
              }`}
            >
              V1
            </button>
            <button
              type="button"
              onClick={() => setPlanVersion('v2')}
              aria-pressed={planVersion === 'v2'}
              title="V2 — 60% road-swap plan (Press V to switch)"
              className={`min-h-[30px] rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] sm:min-h-[34px] sm:px-3 ${
                planVersion === 'v2'
                  ? 'bg-[#9a632c] text-[#fcf9f2] shadow-xs dark:bg-[#d49b54] dark:text-[#141716]'
                  : 'text-[#5d625c] hover:text-[#1f2421] dark:text-[#9fa69e] dark:hover:text-[#ede7dc]'
              }`}
            >
              V2
            </button>
          </div>

          <h1 className="font-display text-xs font-semibold tracking-tight whitespace-nowrap sm:text-base">
            Plot ABCD
          </h1>
          <span
            aria-hidden="true"
            className="hidden h-3.5 w-px bg-[#ddd3c1] md:inline-block dark:bg-[#2f3632]"
          />
          <span className="hidden text-xs whitespace-nowrap text-[#5d625c] md:inline-block dark:text-[#9fa69e]">
            {activePlan.badge}
          </span>
        </div>

        {/* Top-Right Compact Utilities */}
        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-[#ddd3c1] bg-[#fcf9f2] p-1 shadow-sm sm:gap-2 sm:p-1.5 dark:border-[#2f3632] dark:bg-[#1d211f]">
          {/* Kadi / Feet Segmented Switch */}
          <div
            role="group"
            aria-label="Measurement unit"
            className="flex items-center rounded-lg border border-[#e5dccb] bg-[#f5efe4] p-0.5 dark:border-[#2c332f] dark:bg-[#141716]"
          >
            <button
              type="button"
              onClick={() => setUnit('kadi')}
              aria-pressed={unit === 'kadi'}
              className={`min-h-[30px] rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] sm:min-h-[34px] sm:px-2.5 ${
                unit === 'kadi'
                  ? 'bg-[#fcf9f2] text-[#1f2421] shadow-xs dark:bg-[#262c29] dark:text-[#ede7dc]'
                  : 'text-[#5d625c] hover:text-[#1f2421] dark:text-[#9fa69e] dark:hover:text-[#ede7dc]'
              }`}
            >
              Kadi
            </button>
            <button
              type="button"
              onClick={() => setUnit('feet')}
              aria-pressed={unit === 'feet'}
              className={`min-h-[30px] rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#9a632c] sm:min-h-[34px] sm:px-2.5 ${
                unit === 'feet'
                  ? 'bg-[#fcf9f2] text-[#1f2421] shadow-xs dark:bg-[#262c29] dark:text-[#ede7dc]'
                  : 'text-[#5d625c] hover:text-[#1f2421] dark:text-[#9fa69e] dark:hover:text-[#ede7dc]'
              }`}
            >
              Feet
            </button>
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title="Toggle Light / Dark Mode (T)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#ddd3c1] bg-[#f5efe4] text-[#1f2421] transition-colors hover:bg-[#ebe2d2] focus-visible:outline-2 focus-visible:outline-[#9a632c] sm:h-9 sm:w-9 dark:border-[#2f3632] dark:bg-[#262b28] dark:text-[#ede7dc] dark:hover:bg-[#313834]"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>

          {/* Standalone HTML Export Button */}
          <button
            type="button"
            onClick={handleExportHtml}
            title="Download self-contained zero-dependency HTML survey map (includes V1 & V2)"
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg bg-[#9a632c] px-2 py-1 text-xs font-medium whitespace-nowrap text-[#fcf9f2] transition-colors hover:bg-[#825122] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a632c] sm:min-h-[36px] sm:px-3 sm:py-1.5 dark:bg-[#d49b54] dark:text-[#141716] dark:hover:bg-[#e1ab66]"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export HTML</span>
          </button>

          {/* Survey Details Drawer Toggle */}
          <button
            type="button"
            onClick={() => setInspectorOpen((prev) => !prev)}
            aria-expanded={inspectorOpen}
            aria-label={inspectorOpen ? 'Hide details panel' : 'Show details panel'}
            title={inspectorOpen ? 'Hide details panel' : 'View details panel'}
            className="relative inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[#ddd3c1] bg-[#f5efe4] px-2 py-1 text-xs font-medium whitespace-nowrap text-[#1f2421] transition-colors hover:bg-[#ebe2d2] focus-visible:outline-2 focus-visible:outline-[#9a632c] sm:min-h-[36px] sm:px-2.5 sm:py-1.5 dark:border-[#2f3632] dark:bg-[#262b28] dark:text-[#ede7dc] dark:hover:bg-[#313834]"
          >
            {inspectorOpen ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
            <span className="hidden md:inline">Details</span>
            {selectedRegionId && !inspectorOpen && (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#9a632c] dark:bg-[#d49b54]"
              />
            )}
          </button>
        </div>
      </header>

      {/* Non-intrusive Export Toast */}
      {exportNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[60px] right-2.5 left-2.5 z-40 rounded-lg border border-[#9a632c] bg-[#fcf9f2] px-3.5 py-2 text-xs font-medium text-[#1f2421] shadow-md sm:top-[68px] sm:right-auto sm:left-4 dark:border-[#d49b54] dark:bg-[#1d211f] dark:text-[#ede7dc]"
        >
          {exportNotice}
        </div>
      )}

      {/* Collapsible Survey Details Inspector */}
      <SurveyInspector
        open={inspectorOpen}
        planVersion={planVersion}
        selectedRegionId={selectedRegionId}
        hoveredRegionId={hoveredRegionId}
        unit={unit}
        theme={theme}
        onSelectRegion={handleSelectRegion}
        onHoverRegion={setHoveredRegionId}
        onClose={() => setInspectorOpen(false)}
      />

      {/* Collapsible Centered Bottom Control Dock */}
      <ControlDock
        planVersion={planVersion}
        selectedRegionId={selectedRegionId}
        unit={unit}
        theme={theme}
        cameraPreset={cameraPreset}
        reliefScale={reliefScale}
        collapsed={dockCollapsed}
        inspectorOpen={inspectorOpen}
        onSelectRegion={handleSelectRegion}
        onSelectPreset={handleSelectPreset}
        onChangeRelief={setReliefScale}
        onToggleCollapsed={() => setDockCollapsed((prev) => !prev)}
        onOpenInspector={() => setInspectorOpen(true)}
      />
    </div>
  );
}
