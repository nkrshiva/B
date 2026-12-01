import React from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  GIVEN_LENGTHS,
  SURVEY_PLANS,
  WHOLE_LAND_AREA_SQ_FT,
  WHOLE_LAND_AREA_SQ_KADI,
  formatCoord,
  formatLength,
  formatNumber,
  type PlanVersion,
  type ThemeMode,
  type UnitMode,
} from '../data/surveyMath';

interface SurveyInspectorProps {
  open: boolean;
  planVersion: PlanVersion;
  selectedRegionId: string | null;
  hoveredRegionId: string | null;
  unit: UnitMode;
  theme: ThemeMode;
  onSelectRegion: (id: string | null) => void;
  onHoverRegion: (id: string | null) => void;
  onClose: () => void;
}

export const SurveyInspector: React.FC<SurveyInspectorProps> = ({
  open,
  planVersion,
  selectedRegionId,
  hoveredRegionId,
  unit,
  theme,
  onSelectRegion,
  onHoverRegion,
  onClose,
}) => {
  if (!open) return null;

  const activePlan = SURVEY_PLANS[planVersion];
  const regions = activePlan.regions;
  const selected = selectedRegionId ? activePlan.regionById[selectedRegionId] : null;
  const dark = theme === 'dark';

  const cycleRegion = (dir: 1 | -1) => {
    const idx = regions.findIndex((r) => r.id === selectedRegionId);
    const nextIdx =
      idx === -1
        ? dir === 1
          ? 0
          : regions.length - 1
        : (idx + dir + regions.length) % regions.length;
    onSelectRegion(regions[nextIdx].id);
  };

  return (
    <aside
      aria-label="Cadastral survey details panel"
      aria-live="polite"
      className="fixed inset-x-2.5 bottom-2.5 z-30 flex max-h-[54vh] flex-col overflow-hidden rounded-xl border border-[#ddd3c1] bg-[#fcf9f2] text-[#1f2421] shadow-lg sm:inset-x-3 sm:bottom-3 sm:max-h-[56vh] lg:top-[68px] lg:right-4 lg:bottom-4 lg:left-auto lg:max-h-none lg:w-[392px] dark:border-[#2f3632] dark:bg-[#1d211f] dark:text-[#ede7dc]"
    >
      {/* Inspector Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#ddd3c1] px-4 py-3 dark:border-[#2f3632]">
        {selected ? (
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectRegion(null)}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-[#ddd3c1] bg-[#f5efe4] px-2.5 py-1.5 text-xs font-medium text-[#1f2421] transition-colors hover:bg-[#ebe2d2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a632c] dark:border-[#2f3632] dark:bg-[#262b28] dark:text-[#ede7dc] dark:hover:bg-[#313834] dark:focus-visible:outline-[#d49b54]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All Regions
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => cycleRegion(-1)}
                aria-label="Previous region"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#ddd3c1] text-[#5d625c] transition-colors hover:bg-[#f1e9da] hover:text-[#1f2421] focus-visible:outline-2 focus-visible:outline-[#9a632c] dark:border-[#2f3632] dark:text-[#9fa69e] dark:hover:bg-[#262b28] dark:hover:text-[#ede7dc]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => cycleRegion(1)}
                aria-label="Next region"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#ddd3c1] text-[#5d625c] transition-colors hover:bg-[#f1e9da] hover:text-[#1f2421] focus-visible:outline-2 focus-visible:outline-[#9a632c] dark:border-[#2f3632] dark:text-[#9fa69e] dark:hover:bg-[#262b28] dark:hover:text-[#ede7dc]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="min-w-0">
            <h2 className="font-display truncate text-base font-semibold tracking-tight">
              {activePlan.title}
            </h2>
            <p className="truncate text-xs text-[#5d625c] dark:text-[#9fa69e]">
              1.5 kadi = 1 ft · 1 sq ft = 2.25 sq kadi
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close details panel"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#5d625c] transition-colors hover:bg-[#f1e9da] hover:text-[#1f2421] focus-visible:outline-2 focus-visible:outline-[#9a632c] dark:text-[#9fa69e] dark:hover:bg-[#262b28] dark:hover:text-[#ede7dc]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="survey-scroll flex-1 overflow-y-auto p-4">
        {!selected ? (
          <div className="space-y-5">
            {/* Total Whole Land Summary Strip */}
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#ddd3c1] bg-[#f5efe4] p-3.5 dark:border-[#2f3632] dark:bg-[#171a19]">
              <div>
                <div className="text-[11px] font-medium text-[#5d625c] dark:text-[#9fa69e]">
                  Whole Land (sq ft)
                </div>
                <div className="font-mono-tabular mt-0.5 text-lg font-semibold">
                  {formatNumber(WHOLE_LAND_AREA_SQ_FT, 1)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-[#5d625c] dark:text-[#9fa69e]">
                  Whole Land (sq kadi)
                </div>
                <div className="font-mono-tabular mt-0.5 text-lg font-semibold">
                  {formatNumber(WHOLE_LAND_AREA_SQ_KADI, 1)}
                </div>
              </div>
            </div>

            {/* Active Version Summary Note */}
            <p className="text-xs leading-relaxed text-[#5d625c] dark:text-[#9fa69e]">
              {activePlan.summary}
            </p>

            {/* Two-Rectangle Summary (EHBA & EHCD) */}
            <section>
              <div className="mb-2 flex items-baseline justify-between">
                <h3 className="text-xs font-semibold text-[#5d625c] dark:text-[#9fa69e]">
                  Rectangles EHBA &amp; EHCD
                </h3>
                <span className="text-[11px] text-[#5d625c] dark:text-[#9fa69e]">
                  Tilted road AB
                </span>
              </div>
              <div className="divide-y divide-[#e6decb] rounded-lg border border-[#ddd3c1] bg-[#fcf9f2] dark:divide-[#29302c] dark:border-[#2f3632] dark:bg-[#191d1b]">
                {activePlan.twoBlockSummary.map((blk) => (
                  <div
                    key={blk.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[#1f2421] dark:text-[#ede7dc]">
                        {blk.name}
                      </div>
                      <div className="text-[11px] text-[#5d625c] dark:text-[#9fa69e]">
                        {blk.description}
                      </div>
                    </div>
                    <div className="font-mono-tabular shrink-0 text-right">
                      <div className="font-semibold">
                        {formatNumber(blk.areaSqFt, 1)} sq ft
                      </div>
                      <div className="text-[11px] text-[#5d625c] dark:text-[#9fa69e]">
                        {formatNumber(blk.areaSqKadi, 1)} sq k · {blk.percentOfWhole.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Every Region Area List with Separate EHBA & EHCD Breakdown */}
            <section>
              <div className="mb-2 flex items-baseline justify-between">
                <h3 className="text-xs font-semibold text-[#5d625c] dark:text-[#9fa69e]">
                  Shares &amp; Separate EHBA / EHCD Areas
                </h3>
                <span className="text-[11px] text-[#5d625c] dark:text-[#9fa69e]">
                  Click to inspect
                </span>
              </div>

              <div className="divide-y divide-[#e6decb] rounded-lg border border-[#ddd3c1] bg-[#fcf9f2] dark:divide-[#29302c] dark:border-[#2f3632] dark:bg-[#191d1b]">
                {regions.map((region) => {
                  const swatchColor = dark
                    ? region.colors.dark.fill
                    : region.colors.light.fill;
                  const swatchStroke = dark
                    ? region.colors.dark.stroke
                    : region.colors.light.stroke;
                  const isHov = hoveredRegionId === region.id;
                  const showSeparateRects =
                    region.category === 'partition' || region.id === 'whole-land';

                  return (
                    <button
                      key={region.id}
                      type="button"
                      onClick={() => onSelectRegion(region.id)}
                      onMouseEnter={() => onHoverRegion(region.id)}
                      onMouseLeave={() => onHoverRegion(null)}
                      className={`block w-full px-3 py-2.5 text-left transition-colors first:rounded-t-lg last:rounded-b-lg focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#9a632c] dark:focus-visible:outline-[#d49b54] ${
                        isHov
                          ? 'bg-[#f1e9da] dark:bg-[#262b28]'
                          : 'hover:bg-[#f5efe4] dark:hover:bg-[#232825]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded-[3px] border"
                            style={{
                              backgroundColor: swatchColor,
                              borderColor: swatchStroke,
                            }}
                          />
                          <div className="min-w-0">
                            <div
                              className={`truncate text-[13px] font-semibold ${
                                region.lockedInVersion
                                  ? 'text-[#5d625c] dark:text-[#9fa69e]'
                                  : 'text-[#1f2421] dark:text-[#ede7dc]'
                              }`}
                            >
                              {region.name}
                            </div>
                            <div className="text-[11px] text-[#5d625c] dark:text-[#9fa69e]">
                              {region.shareLabel} · {region.percentOfWhole.toFixed(2)}%
                            </div>
                          </div>
                        </div>

                        <div className="font-mono-tabular shrink-0 text-right">
                          <div className="text-[12.5px] font-semibold">
                            {unit === 'feet'
                              ? `${formatNumber(region.areaSqFt, 1)} sq ft`
                              : `${formatNumber(region.areaSqKadi, 1)} sq k`}
                          </div>
                          <div className="text-[11px] text-[#5d625c] dark:text-[#9fa69e]">
                            {unit === 'feet'
                              ? `${formatNumber(region.areaSqKadi, 1)} sq k`
                              : `${formatNumber(region.areaSqFt, 1)} sq ft`}
                          </div>
                        </div>
                      </div>

                      {/* Separate EHBA & EHCD Area Sub-Row */}
                      {showSeparateRects && (
                        <div className="font-mono-tabular mt-2 grid grid-cols-2 gap-2 rounded-md bg-[#f5efe4] px-2.5 py-1.5 text-[11px] dark:bg-[#141716]">
                          <div>
                            <span className="font-sans font-medium text-[#5d625c] dark:text-[#9fa69e]">
                              EHBA:{' '}
                            </span>
                            <span className="font-semibold text-[#1f2421] dark:text-[#ede7dc]">
                              {unit === 'feet'
                                ? `${formatNumber(region.ehbaAreaSqFt, 1)} ft²`
                                : `${formatNumber(region.ehbaAreaSqKadi, 1)} k²`}
                            </span>
                            <span className="block text-[10px] text-[#5d625c] dark:text-[#9fa69e]">
                              {unit === 'feet'
                                ? `${formatNumber(region.ehbaAreaSqKadi, 1)} sq kadi`
                                : `${formatNumber(region.ehbaAreaSqFt, 1)} sq ft`}
                            </span>
                          </div>
                          <div className="border-l border-[#ddd3c1] pl-2 dark:border-[#2a302d]">
                            <span className="font-sans font-medium text-[#5d625c] dark:text-[#9fa69e]">
                              EHCD:{' '}
                            </span>
                            <span
                              className={`font-semibold ${
                                region.ehcdAreaSqKadi === 0
                                  ? 'text-[#5d625c] dark:text-[#9fa69e]'
                                  : 'text-[#1f2421] dark:text-[#ede7dc]'
                              }`}
                            >
                              {unit === 'feet'
                                ? `${formatNumber(region.ehcdAreaSqFt, 1)} ft²`
                                : `${formatNumber(region.ehcdAreaSqKadi, 1)} k²`}
                            </span>
                            <span className="block text-[10px] text-[#5d625c] dark:text-[#9fa69e]">
                              {region.ehcdAreaSqKadi === 0
                                ? 'Road-facing only'
                                : unit === 'feet'
                                  ? `${formatNumber(region.ehcdAreaSqKadi, 1)} sq kadi`
                                  : `${formatNumber(region.ehcdAreaSqFt, 1)} sq ft`}
                            </span>
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Given Lengths Reference */}
            <section>
              <div className="mb-2 flex items-baseline justify-between">
                <h3 className="text-xs font-semibold text-[#5d625c] dark:text-[#9fa69e]">
                  Given Survey Lengths
                </h3>
                <span className="font-mono-tabular text-[11px] text-[#5d625c] dark:text-[#9fa69e]">
                  in {unit === 'kadi' ? 'kadi' : 'feet'}
                </span>
              </div>
              <div className="overflow-hidden rounded-lg border border-[#ddd3c1] dark:border-[#2f3632]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#ddd3c1] bg-[#f5efe4] text-[11px] text-[#5d625c] dark:border-[#2f3632] dark:bg-[#171a19] dark:text-[#9fa69e]">
                      <th className="px-3 py-2 font-medium">Segment</th>
                      <th className="px-3 py-2 text-right font-medium">Length</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6decb] dark:divide-[#29302c]">
                    {GIVEN_LENGTHS.map((item) => (
                      <tr key={item.id} className="bg-[#fcf9f2] dark:bg-[#191d1b]">
                        <td className="px-3 py-2">
                          <div className="font-medium text-[#1f2421] dark:text-[#ede7dc]">
                            {item.segment}
                          </div>
                          <div className="text-[11px] text-[#5d625c] dark:text-[#9fa69e]">
                            {item.breakdown}
                          </div>
                        </td>
                        <td className="font-mono-tabular px-3 py-2 text-right font-medium whitespace-nowrap">
                          {item.approx ? '≈ ' : ''}
                          {formatLength(item.valueKadi, unit, 2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Selected Region Title & Metadata */}
            <div>
              <div className="flex items-center gap-2 text-xs text-[#5d625c] dark:text-[#9fa69e]">
                <span
                  aria-hidden="true"
                  className="h-3 w-3 rounded-[3px] border"
                  style={{
                    backgroundColor: dark
                      ? selected.colors.dark.fill
                      : selected.colors.light.fill,
                    borderColor: dark
                      ? selected.colors.dark.stroke
                      : selected.colors.light.stroke,
                  }}
                />
                <span>{activePlan.badge}</span>
                <span aria-hidden="true">·</span>
                <span>{selected.shareLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular font-medium text-[#9a632c] dark:text-[#d49b54]">
                  {selected.percentOfWhole.toFixed(2)}% of land
                </span>
              </div>
              <h2
                className="font-display mt-1 text-xl leading-snug font-semibold text-[#1f2421] dark:text-[#ede7dc]"
                style={{ textWrap: 'balance' }}
              >
                {selected.name}
              </h2>
              <p className="mt-0.5 text-xs text-[#5d625c] dark:text-[#9fa69e]">
                {selected.subtitle}
              </p>
            </div>

            {/* Combined Total Area Metrics (Both sq ft and sq kadi) */}
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#ddd3c1] bg-[#f5efe4] p-3.5 dark:border-[#2f3632] dark:bg-[#171a19]">
              <div>
                <div className="text-[11px] font-medium text-[#5d625c] dark:text-[#9fa69e]">
                  Total Area (sq ft)
                </div>
                <div className="font-mono-tabular mt-0.5 text-lg font-semibold">
                  {formatNumber(selected.areaSqFt, 2)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-[#5d625c] dark:text-[#9fa69e]">
                  Total Area (sq kadi)
                </div>
                <div className="font-mono-tabular mt-0.5 text-lg font-semibold">
                  {formatNumber(selected.areaSqKadi, 2)}
                </div>
              </div>
            </div>

            {/* Separate Area Breakdown: From Rectangle EHBA vs Between Rectangle EHCD */}
            <section>
              <div className="mb-2 flex items-baseline justify-between">
                <h3 className="text-xs font-semibold text-[#5d625c] dark:text-[#9fa69e]">
                  Separate Area by Rectangle
                </h3>
                <span className="text-[11px] text-[#5d625c] dark:text-[#9fa69e]">
                  EHBA vs EHCD
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-[#ddd3c1] bg-[#fcf9f2] p-3 dark:border-[#2f3632] dark:bg-[#191d1b]">
                  <div className="text-[11px] font-semibold text-[#9a632c] dark:text-[#d49b54]">
                    From Rectangle EHBA
                  </div>
                  <div className="text-[10.5px] text-[#5d625c] dark:text-[#9fa69e]">
                    Road-side section
                  </div>
                  <div className="font-mono-tabular mt-2 text-sm font-semibold">
                    {formatNumber(selected.ehbaAreaSqFt, 2)} sq ft
                  </div>
                  <div className="font-mono-tabular text-[11px] text-[#5d625c] dark:text-[#9fa69e]">
                    {formatNumber(selected.ehbaAreaSqKadi, 2)} sq kadi
                  </div>
                </div>

                <div className="rounded-lg border border-[#ddd3c1] bg-[#fcf9f2] p-3 dark:border-[#2f3632] dark:bg-[#191d1b]">
                  <div className="text-[11px] font-semibold text-[#2f5973] dark:text-[#7fb2d4]">
                    In Rectangle EHCD
                  </div>
                  <div className="text-[10.5px] text-[#5d625c] dark:text-[#9fa69e]">
                    Inner north section
                  </div>
                  <div className="font-mono-tabular mt-2 text-sm font-semibold">
                    {formatNumber(selected.ehcdAreaSqFt, 2)} sq ft
                  </div>
                  <div className="font-mono-tabular text-[11px] text-[#5d625c] dark:text-[#9fa69e]">
                    {formatNumber(selected.ehcdAreaSqKadi, 2)} sq kadi
                  </div>
                </div>
              </div>
            </section>

            {/* Computed Edge Lengths */}
            <section>
              <div className="mb-2 flex items-baseline justify-between">
                <h3 className="text-xs font-semibold text-[#5d625c] dark:text-[#9fa69e]">
                  Edge Lengths
                </h3>
                <span className="font-mono-tabular text-[11px] text-[#5d625c] dark:text-[#9fa69e]">
                  Shown on 3D map
                </span>
              </div>
              <div className="space-y-3">
                {selected.pieces.map((piece) => (
                  <div
                    key={piece.label}
                    className="overflow-hidden rounded-lg border border-[#ddd3c1] dark:border-[#2f3632]"
                  >
                    <div className="flex items-center justify-between border-b border-[#ddd3c1] bg-[#f5efe4] px-3 py-1.5 text-[11px] font-medium text-[#5d625c] dark:border-[#2f3632] dark:bg-[#171a19] dark:text-[#9fa69e]">
                      <span>{piece.label}</span>
                      <span className="font-mono-tabular">
                        {formatNumber(piece.areaSqFt, 1)} sq ft
                      </span>
                    </div>
                    <table className="w-full border-collapse text-left text-xs">
                      <tbody className="divide-y divide-[#e6decb] dark:divide-[#29302c]">
                        {piece.edges.map((edge) => (
                          <tr
                            key={`${piece.label}-${edge.label}`}
                            className="bg-[#fcf9f2] dark:bg-[#191d1b]"
                          >
                            <td className="font-mono-tabular px-3 py-2 font-medium">
                              {edge.label}
                            </td>
                            <td className="font-mono-tabular px-3 py-2 text-right font-semibold">
                              {formatLength(edge.lengthKadi, unit, 2)}
                            </td>
                            <td className="font-mono-tabular px-3 py-2 text-right text-[11px] text-[#5d625c] dark:text-[#9fa69e]">
                              {formatLength(
                                edge.lengthKadi,
                                unit === 'kadi' ? 'feet' : 'kadi',
                                2,
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </section>

            {/* Corner Coordinates */}
            <section>
              <div className="mb-2 flex items-baseline justify-between">
                <h3 className="text-xs font-semibold text-[#5d625c] dark:text-[#9fa69e]">
                  Corner Coordinates
                </h3>
                <span className="font-mono-tabular text-[11px] text-[#5d625c] dark:text-[#9fa69e]">
                  x from AD · y from B ({unit === 'kadi' ? 'kadi' : 'ft'})
                </span>
              </div>
              <div className="overflow-hidden rounded-lg border border-[#ddd3c1] dark:border-[#2f3632]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#ddd3c1] bg-[#f5efe4] text-[11px] text-[#5d625c] dark:border-[#2f3632] dark:bg-[#171a19] dark:text-[#9fa69e]">
                      <th className="px-3 py-1.5 font-medium">Vertex</th>
                      <th className="px-3 py-1.5 text-right font-medium">x (east)</th>
                      <th className="px-3 py-1.5 text-right font-medium">y (north)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6decb] dark:divide-[#29302c]">
                    {selected.uniqueVertices.map((pt) => (
                      <tr key={pt.id} className="bg-[#fcf9f2] dark:bg-[#191d1b]">
                        <td className="font-mono-tabular px-3 py-1.5 font-semibold text-[#9a632c] dark:text-[#d49b54]">
                          {pt.id}
                        </td>
                        <td className="font-mono-tabular px-3 py-1.5 text-right">
                          {formatCoord(pt.x, unit)}
                        </td>
                        <td className="font-mono-tabular px-3 py-1.5 text-right">
                          {formatCoord(pt.y, unit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>
    </aside>
  );
};
