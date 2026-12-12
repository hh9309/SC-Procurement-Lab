import React, { useState } from 'react';

/* 1. EOQ 经济批量成本曲线图 */
interface EoqChartProps {
  annualDemand: number;
  orderCost: number;
  unitPrice: number;
  holdingRate: number;
  eoq: number;
  budgetMaxQty: number;
}

export const EoqCostCurveChart: React.FC<EoqChartProps> = ({
  annualDemand,
  orderCost,
  unitPrice,
  holdingRate,
  eoq,
  budgetMaxQty,
}) => {
  const [hoverQ, setHoverQ] = useState<number | null>(null);
  const H = (unitPrice * holdingRate) / 100;
  const maxQ = Math.max(eoq * 2.4, budgetMaxQty * 1.25, 400);
  const minQ = Math.max(20, Math.round(maxQ * 0.06));
  const steps = 40;

  const points: { q: number; hold: number; order: number; total: number }[] = [];
  for (let i = 0; i <= steps; i++) {
    const q = minQ + ((maxQ - minQ) * i) / steps;
    const hold = (q / 2) * H;
    const order = (annualDemand / q) * orderCost;
    points.push({ q, hold, order, total: hold + order });
  }

  const maxY = Math.max(...points.map((p) => p.total)) * 1.05;
  const w = 640;
  const h = 280;
  const pad = { top: 24, right: 24, bottom: 42, left: 68 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const toX = (q: number) => pad.left + ((q - minQ) / (maxQ - minQ)) * plotW;
  const toY = (val: number) => pad.top + plotH - (val / maxY) * plotH;

  const pathTotal = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.q).toFixed(1)} ${toY(p.total).toFixed(1)}`)
    .join(' ');
  const pathHold = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.q).toFixed(1)} ${toY(p.hold).toFixed(1)}`)
    .join(' ');
  const pathOrder = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.q).toFixed(1)} ${toY(p.order).toFixed(1)}`)
    .join(' ');

  const eoqClamped = Math.min(Math.max(eoq, minQ), maxQ);
  const eoqTotal = (eoq / 2) * H + (annualDemand / eoq) * orderCost;
  const eoqX = toX(eoqClamped);
  const eoqY = toY(Math.min(eoqTotal, maxY));

  const budgetX = budgetMaxQty <= maxQ && budgetMaxQty >= minQ ? toX(budgetMaxQty) : null;

  const activeQ = hoverQ ?? eoq;
  const activeHold = (activeQ / 2) * H;
  const activeOrder = (annualDemand / activeQ) * orderCost;
  const activeTotal = activeHold + activeOrder;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#0F766E] inline-block" />
            年度总变动成本 (TC)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#1D4ED8] inline-block" />
            库存持有成本
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#B45309] inline-block border-t border-dashed border-[#B45309]" />
            采购订货成本
          </span>
        </div>
        <div className="font-mono-tabular text-xs text-slate-700 bg-slate-50 px-2.5 py-1 rounded border border-slate-200/80">
          检验点 Q={Math.round(activeQ).toLocaleString()} 件 · 持有 ¥{Math.round(activeHold).toLocaleString()} · 订货 ¥{Math.round(activeOrder).toLocaleString()} · 合计 ¥{Math.round(activeTotal).toLocaleString()}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto select-none"
        onMouseLeave={() => setHoverQ(null)}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = ((e.clientX - rect.left) / rect.width) * w;
          if (relX >= pad.left && relX <= w - pad.right) {
            const q = minQ + ((relX - pad.left) / plotW) * (maxQ - minQ);
            setHoverQ(Math.round(q));
          }
        }}
      >
        {/* Horizontal Grid */}
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const y = pad.top + plotH * (1 - t);
          const val = maxY * t;
          return (
            <g key={i}>
              <line
                x1={pad.left}
                y1={y}
                x2={w - pad.right}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                ¥{(val / 10000).toFixed(1)}万
              </text>
            </g>
          );
        })}

        {/* Budget Constraint Shaded Region */}
        {budgetX !== null && (
          <g>
            <rect
              x={budgetX}
              y={pad.top}
              width={Math.max(0, w - pad.right - budgetX)}
              height={plotH}
              fill="#BE123C"
              fillOpacity="0.06"
            />
            <line
              x1={budgetX}
              y1={pad.top}
              x2={budgetX}
              y2={pad.top + plotH}
              stroke="#BE123C"
              strokeWidth="1.2"
              strokeDasharray="4 3"
            />
            <text
              x={Math.min(budgetX + 6, w - pad.right - 95)}
              y={pad.top + 14}
              className="fill-[#BE123C] text-[10px] font-medium"
            >
              预算上限 {budgetMaxQty.toLocaleString()}件
            </text>
          </g>
        )}

        {/* Curves */}
        <path d={pathHold} fill="none" stroke="#1D4ED8" strokeWidth="1.8" opacity="0.85" />
        <path
          d={pathOrder}
          fill="none"
          stroke="#B45309"
          strokeWidth="1.8"
          strokeDasharray="5 3"
          opacity="0.85"
        />
        <path d={pathTotal} fill="none" stroke="#0F766E" strokeWidth="2.6" />

        {/* Optimal EOQ Marker */}
        <line
          x1={eoqX}
          y1={eoqY}
          x2={eoqX}
          y2={pad.top + plotH}
          stroke="#0F766E"
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />
        <circle cx={eoqX} cy={eoqY} r="5" fill="#0F766E" stroke="#FFFFFF" strokeWidth="2" />
        <text
          x={eoqX}
          y={Math.max(pad.top + 12, eoqY - 10)}
          textAnchor="middle"
          className="fill-[#0F766E] text-[11px] font-semibold"
        >
          Q* = {Math.round(eoq).toLocaleString()}
        </text>

        {/* Hover Cursor */}
        {hoverQ !== null && (
          <g>
            <line
              x1={toX(hoverQ)}
              y1={pad.top}
              x2={toX(hoverQ)}
              y2={pad.top + plotH}
              stroke="#64748B"
              strokeWidth="1"
            />
            <circle
              cx={toX(hoverQ)}
              cy={toY(Math.min(activeTotal, maxY))}
              r="4"
              fill="#0F172A"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          </g>
        )}

        {/* X Axis Labels */}
        {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
          const qVal = Math.round(minQ + (maxQ - minQ) * t);
          return (
            <text
              key={idx}
              x={pad.left + plotW * t}
              y={h - 14}
              textAnchor="middle"
              className="fill-slate-400 text-[10px] font-mono"
            >
              {qVal.toLocaleString()}
            </text>
          );
        })}
        <text
          x={w / 2}
          y={h - 2}
          textAnchor="middle"
          className="fill-slate-500 text-[10px]"
        >
          单次订货批量 Q (件)
        </text>
      </svg>
    </div>
  );
};

/* 2. 多维度雷达对比图 */
export interface RadarSeries {
  name: string;
  color: string;
  values: number[]; // 0 - 100
}

export const RadarCompareChart: React.FC<{
  axes: string[];
  series: RadarSeries[];
  size?: number;
}> = ({ axes, series, size = 280 }) => {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.34;
  const count = axes.length;

  const getPoint = (idx: number, val: number) => {
    const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
    const r = (Math.max(0, Math.min(100, val)) / 100) * radius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[300px] h-auto">
        {/* Rings */}
        {[20, 40, 60, 80, 100].map((level) => {
          const ringPts = axes
            .map((_, idx) => {
              const pt = getPoint(idx, level);
              return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={level}
              points={ringPts}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="1"
            />
          );
        })}

        {/* Spokes & Axis Labels */}
        {axes.map((label, idx) => {
          const endPt = getPoint(idx, 100);
          const labelPt = getPoint(idx, 118);
          return (
            <g key={label}>
              <line
                x1={cx}
                y1={cy}
                x2={endPt.x}
                y2={endPt.y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={labelPt.x}
                y={labelPt.y + 3}
                textAnchor="middle"
                className="fill-slate-600 text-[10px] font-medium"
              >
                {label}
              </text>
            </g>
          );
        })}

        {/* Series Polygons */}
        {series.map((s) => {
          const polyPts = s.values
            .map((v, idx) => {
              const pt = getPoint(idx, v);
              return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <g key={s.name}>
              <polygon
                points={polyPts}
                fill={s.color}
                fillOpacity="0.14"
                stroke={s.color}
                strokeWidth="2"
              />
              {s.values.map((v, idx) => {
                const pt = getPoint(idx, v);
                return (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r="3.2"
                    fill={s.color}
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                  />
                );
              })}
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600">
        {series.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-sm inline-block"
              style={{ backgroundColor: s.color }}
            />
            {s.name}
          </span>
        ))}
      </div>
    </div>
  );
};

/* 3. Kraljic 采购矩阵四象限散点图 */
export interface MatrixPoint {
  id: string;
  label: string;
  x: number; // 0-100 供应风险
  y: number; // 0-100 利润影响
  category: string;
}

export const KraljicMatrixChart: React.FC<{
  points: MatrixPoint[];
  selectedId?: string;
  onSelect?: (id: string) => void;
}> = ({ points, selectedId, onSelect }) => {
  const w = 520;
  const h = 300;
  const pad = { top: 24, right: 24, bottom: 38, left: 46 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const toX = (v: number) => pad.left + (v / 100) * plotW;
  const toY = (v: number) => pad.top + plotH - (v / 100) * plotH;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none">
      {/* Quadrant Backgrounds */}
      <rect
        x={pad.left}
        y={pad.top}
        width={plotW / 2}
        height={plotH / 2}
        fill="#EFF6FF"
        fillOpacity="0.55"
      />
      <rect
        x={pad.left + plotW / 2}
        y={pad.top}
        width={plotW / 2}
        height={plotH / 2}
        fill="#F0FDFA"
        fillOpacity="0.65"
      />
      <rect
        x={pad.left}
        y={pad.top + plotH / 2}
        width={plotW / 2}
        height={plotH / 2}
        fill="#F8FAFC"
      />
      <rect
        x={pad.left + plotW / 2}
        y={pad.top + plotH / 2}
        width={plotW / 2}
        height={plotH / 2}
        fill="#FFFBEB"
        fillOpacity="0.55"
      />

      {/* Axes & Quadrant Dividers */}
      <rect
        x={pad.left}
        y={pad.top}
        width={plotW}
        height={plotH}
        fill="none"
        stroke="#CBD5E1"
        strokeWidth="1"
      />
      <line
        x1={pad.left + plotW / 2}
        y1={pad.top}
        x2={pad.left + plotW / 2}
        y2={pad.top + plotH}
        stroke="#94A3B8"
        strokeDasharray="4 4"
      />
      <line
        x1={pad.left}
        y1={pad.top + plotH / 2}
        x2={pad.left + plotW}
        y2={pad.top + plotH / 2}
        stroke="#94A3B8"
        strokeDasharray="4 4"
      />

      {/* Quadrant Labels */}
      <text x={pad.left + 10} y={pad.top + 18} className="fill-[#1D4ED8] text-[11px] font-medium">
        杠杆品项 · 集中招标压价
      </text>
      <text
        x={pad.left + plotW - 10}
        y={pad.top + 18}
        textAnchor="end"
        className="fill-[#0F766E] text-[11px] font-medium"
      >
        战略品项 · 长期协同双源
      </text>
      <text x={pad.left + 10} y={pad.top + plotH - 10} className="fill-slate-500 text-[11px] font-medium">
        常规品项 · 流程自动化
      </text>
      <text
        x={pad.left + plotW - 10}
        y={pad.top + plotH - 10}
        textAnchor="end"
        className="fill-[#B45309] text-[11px] font-medium"
      >
        瓶颈品项 · 备库与替代认证
      </text>

      {/* Points */}
      {points.map((pt) => {
        const cx = toX(pt.x);
        const cy = toY(pt.y);
        const active = pt.id === selectedId;
        return (
          <g
            key={pt.id}
            className="cursor-pointer"
            onClick={() => onSelect?.(pt.id)}
          >
            {active && (
              <circle
                cx={cx}
                cy={cy}
                r="13"
                fill="#0F766E"
                fillOpacity="0.16"
              />
            )}
            <circle
              cx={cx}
              cy={cy}
              r={active ? 7 : 5.5}
              fill={active ? '#0F766E' : '#334155'}
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <text
              x={cx}
              y={cy - 10}
              textAnchor="middle"
              className={`text-[10px] font-medium ${
                active ? 'fill-[#0F766E] font-semibold' : 'fill-slate-700'
              }`}
            >
              {pt.label}
            </text>
          </g>
        );
      })}

      {/* Axis Titles */}
      <text
        x={pad.left + plotW / 2}
        y={h - 8}
        textAnchor="middle"
        className="fill-slate-500 text-[11px]"
      >
        供应市场复杂度与断供风险 (0–100) →
      </text>
      <text
        x={14}
        y={pad.top + plotH / 2}
        textAnchor="middle"
        transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
        className="fill-slate-500 text-[11px]"
      >
        利润与成本影响度 →
      </text>
    </svg>
  );
};

/* 4. 趋势折线与控制限图 (可用于绩效趋势 & SPC质量控制) */
export interface TrendSeries {
  label: string;
  color: string;
  data: number[];
}

export const TrendLineChart: React.FC<{
  xLabels: string[];
  series: TrendSeries[];
  yUnit?: string;
  upperLimit?: number;
  lowerLimit?: number;
  limitLabel?: string;
}> = ({ xLabels, series, yUnit = '', upperLimit, lowerLimit, limitLabel }) => {
  const w = 560;
  const h = 230;
  const pad = { top: 20, right: 24, bottom: 32, left: 50 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const allVals = series.flatMap((s) => s.data);
  if (typeof upperLimit === 'number') allVals.push(upperLimit);
  if (typeof lowerLimit === 'number') allVals.push(lowerLimit);
  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const minVal = Math.max(0, Math.floor(rawMin * 0.9));
  const maxVal = Math.ceil(rawMax * 1.08) || 100;

  const toX = (idx: number) =>
    xLabels.length <= 1
      ? pad.left + plotW / 2
      : pad.left + (idx / (xLabels.length - 1)) * plotW;
  const toY = (v: number) =>
    pad.top + plotH - ((v - minVal) / (maxVal - minVal || 1)) * plotH;

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const y = pad.top + plotH * (1 - t);
          const v = minVal + (maxVal - minVal) * t;
          return (
            <g key={i}>
              <line
                x1={pad.left}
                y1={y}
                x2={w - pad.right}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                {Math.round(v)}
                {yUnit}
              </text>
            </g>
          );
        })}

        {typeof upperLimit === 'number' && (
          <g>
            <line
              x1={pad.left}
              y1={toY(upperLimit)}
              x2={w - pad.right}
              y2={toY(upperLimit)}
              stroke="#BE123C"
              strokeWidth="1.3"
              strokeDasharray="5 3"
            />
            <text
              x={w - pad.right - 4}
              y={toY(upperLimit) - 5}
              textAnchor="end"
              className="fill-[#BE123C] text-[10px] font-medium"
            >
              {limitLabel ?? `上限 UCL: ${upperLimit}${yUnit}`}
            </text>
          </g>
        )}

        {typeof lowerLimit === 'number' && (
          <line
            x1={pad.left}
            y1={toY(lowerLimit)}
            x2={w - pad.right}
            y2={toY(lowerLimit)}
            stroke="#B45309"
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />
        )}

        {series.map((s) => {
          const path = s.data
            .map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(v).toFixed(1)}`)
            .join(' ');
          return (
            <g key={s.label}>
              <path d={path} fill="none" stroke={s.color} strokeWidth="2.2" />
              {s.data.map((v, i) => (
                <circle
                  key={i}
                  cx={toX(i)}
                  cy={toY(v)}
                  r="3.8"
                  fill={s.color}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              ))}
            </g>
          );
        })}

        {xLabels.map((lbl, idx) => (
          <text
            key={lbl}
            x={toX(idx)}
            y={h - 10}
            textAnchor="middle"
            className="fill-slate-500 text-[10px]"
          >
            {lbl}
          </text>
        ))}
      </svg>

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
        {series.map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5">
            <span
              className="w-3 h-0.5 inline-block"
              style={{ backgroundColor: s.color }}
            />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
};

/* 5. 蒙特卡洛仿真总成本分布直方图与 95% VaR 尾部风险图 */
export interface MonteCarloBin {
  fromWan: number;
  toWan: number;
  count: number;
  pct: number;
  isTailRisk: boolean;
}

export const MonteCarloHistogramChart: React.FC<{
  bins: MonteCarloBin[];
  meanCostWan: number;
  var95Wan: number;
  totalTrials: number;
}> = ({ bins, meanCostWan, var95Wan, totalTrials }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 560;
  const h = 240;
  const pad = { top: 26, right: 20, bottom: 38, left: 46 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const maxCount = Math.max(...bins.map((b) => b.count), 1);
  const minX = bins[0]?.fromWan ?? 0;
  const maxX = bins[bins.length - 1]?.toWan ?? 100;
  const toX = (valWan: number) =>
    pad.left + ((valWan - minX) / (maxX - minX || 1)) * plotW;

  const meanX = Math.min(w - pad.right, Math.max(pad.left, toX(meanCostWan)));
  const varX = Math.min(w - pad.right, Math.max(pad.left, toX(var95Wan)));

  const activeBin = hoverIdx !== null ? bins[hoverIdx] : null;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0F766E] inline-block" />
            常态成本分布区间
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#BE123C]/80 inline-block" />
            95% VaR 尾部高风险区
          </span>
        </div>
        <div className="font-mono-tabular text-[11px] text-slate-700 bg-slate-50 px-2.5 py-1 rounded border border-slate-200/80">
          {activeBin
            ? `区间 ¥${activeBin.fromWan.toFixed(1)}–${activeBin.toWan.toFixed(1)}万 · ${activeBin.count}次 (${activeBin.pct.toFixed(1)}%)`
            : `共 ${totalTrials.toLocaleString()} 次采样 · 均值 ¥${meanCostWan.toFixed(1)}万 · 95% VaR ¥${var95Wan.toFixed(1)}万`}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto select-none"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const y = pad.top + plotH * (1 - t);
          const val = Math.round(maxCount * t);
          return (
            <g key={i}>
              <line
                x1={pad.left}
                y1={y}
                x2={w - pad.right}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={pad.left - 6}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                {val}
              </text>
            </g>
          );
        })}

        {bins.map((b, idx) => {
          const barW = plotW / (bins.length || 1);
          const x = pad.left + idx * barW + 1.5;
          const barH = (b.count / maxCount) * plotH;
          const y = pad.top + plotH - barH;
          const isHovered = hoverIdx === idx;
          return (
            <rect
              key={idx}
              x={x}
              y={y}
              width={Math.max(2, barW - 3)}
              height={barH}
              rx="2"
              fill={b.isTailRisk ? '#BE123C' : '#0F766E'}
              fillOpacity={isHovered ? 0.95 : b.isTailRisk ? 0.72 : 0.78}
              className="cursor-pointer transition-opacity"
              onMouseEnter={() => setHoverIdx(idx)}
            />
          );
        })}

        {/* Mean Line */}
        <line
          x1={meanX}
          y1={pad.top}
          x2={meanX}
          y2={pad.top + plotH}
          stroke="#0F172A"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <text
          x={meanX}
          y={pad.top - 7}
          textAnchor="middle"
          className="fill-slate-800 text-[10px] font-semibold"
        >
          均值 ¥{meanCostWan.toFixed(1)}万
        </text>

        {/* VaR 95% Line */}
        <line
          x1={varX}
          y1={pad.top}
          x2={varX}
          y2={pad.top + plotH}
          stroke="#BE123C"
          strokeWidth="1.6"
          strokeDasharray="3 3"
        />
        <text
          x={Math.min(varX, w - pad.right - 34)}
          y={pad.top + 13}
          textAnchor="middle"
          className="fill-[#BE123C] text-[10px] font-semibold"
        >
          95% VaR
        </text>

        {/* X Axis Labels */}
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const xVal = minX + (maxX - minX) * t;
          return (
            <text
              key={i}
              x={pad.left + plotW * t}
              y={h - 14}
              textAnchor="middle"
              className="fill-slate-400 text-[10px] font-mono"
            >
              ¥{xVal.toFixed(0)}万
            </text>
          );
        })}
        <text
          x={w / 2}
          y={h - 2}
          textAnchor="middle"
          className="fill-slate-500 text-[10px]"
        >
          单周期采购与风险总成本分布 (万元)
        </text>
      </svg>
    </div>
  );
};

/* 6. 订货批量 Q 风险-成本权衡敏感性曲线 */
export interface LotRiskPoint {
  lotSize: number;
  meanCostWan: number;
  var95Wan: number;
  stockoutProb: number; // %
}

export const MonteCarloLotRiskChart: React.FC<{
  points: LotRiskPoint[];
  selectedLotSize: number;
  onSelectLotSize?: (q: number) => void;
}> = ({ points, selectedLotSize, onSelectLotSize }) => {
  const w = 560;
  const h = 240;
  const pad = { top: 24, right: 44, bottom: 38, left: 52 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const minQ = points[0]?.lotSize ?? 0;
  const maxQ = points[points.length - 1]?.lotSize ?? 100;
  const allCosts = points.flatMap((p) => [p.meanCostWan, p.var95Wan]);
  const minCost = Math.floor(Math.min(...allCosts) * 0.92);
  const maxCost = Math.ceil(Math.max(...allCosts) * 1.06) || 100;

  const toX = (q: number) => pad.left + ((q - minQ) / (maxQ - minQ || 1)) * plotW;
  const toYCost = (c: number) =>
    pad.top + plotH - ((c - minCost) / (maxCost - minCost || 1)) * plotH;
  const toYProb = (p: number) => pad.top + plotH - (p / 100) * plotH;

  const pathMean = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.lotSize).toFixed(1)} ${toYCost(p.meanCostWan).toFixed(1)}`)
    .join(' ');
  const pathVar = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.lotSize).toFixed(1)} ${toYCost(p.var95Wan).toFixed(1)}`)
    .join(' ');
  const pathProb = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.lotSize).toFixed(1)} ${toYProb(p.stockoutProb).toFixed(1)}`)
    .join(' ');

  const selX = Math.min(w - pad.right, Math.max(pad.left, toX(selectedLotSize)));

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#0F766E] inline-block" />
            预期平均总成本
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#BE123C] inline-block border-t border-dashed border-[#BE123C]" />
            95% VaR 尾部风险成本
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#1D4ED8] inline-block" />
            缺货概率 (右轴 %)
          </span>
        </div>
        <span className="text-[11px] text-slate-500">
          点击节点可切换拟定订货批量
        </span>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none">
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const y = pad.top + plotH * (1 - t);
          const cVal = minCost + (maxCost - minCost) * t;
          const pVal = Math.round(100 * t);
          return (
            <g key={i}>
              <line
                x1={pad.left}
                y1={y}
                x2={w - pad.right}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={pad.left - 6}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                ¥{cVal.toFixed(0)}万
              </text>
              <text
                x={w - pad.right + 6}
                y={y + 4}
                textAnchor="start"
                className="fill-[#1D4ED8]/75 text-[10px] font-mono"
              >
                {pVal}%
              </text>
            </g>
          );
        })}

        {/* Current Lot Size Reference Line */}
        <line
          x1={selX}
          y1={pad.top}
          x2={selX}
          y2={pad.top + plotH}
          stroke="#0F766E"
          strokeWidth="1.3"
          strokeDasharray="3 3"
        />
        <text
          x={selX}
          y={pad.top - 7}
          textAnchor="middle"
          className="fill-[#0F766E] text-[10px] font-semibold"
        >
          当前批量 Q={selectedLotSize.toLocaleString()}
        </text>

        <path d={pathVar} fill="none" stroke="#BE123C" strokeWidth="1.8" strokeDasharray="5 3" />
        <path d={pathProb} fill="none" stroke="#1D4ED8" strokeWidth="1.8" opacity="0.8" />
        <path d={pathMean} fill="none" stroke="#0F766E" strokeWidth="2.5" />

        {points.map((pt) => {
          const cx = toX(pt.lotSize);
          const cy = toYCost(pt.meanCostWan);
          const isNearest = Math.abs(pt.lotSize - selectedLotSize) < (maxQ - minQ) / (points.length * 1.6);
          return (
            <g
              key={pt.lotSize}
              className="cursor-pointer"
              onClick={() => onSelectLotSize?.(pt.lotSize)}
            >
              <circle
                cx={cx}
                cy={cy}
                r={isNearest ? 5 : 3.5}
                fill={isNearest ? '#0F766E' : '#FFFFFF'}
                stroke="#0F766E"
                strokeWidth="2"
              />
            </g>
          );
        })}

        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const qVal = Math.round(minQ + (maxQ - minQ) * t);
          return (
            <text
              key={i}
              x={pad.left + plotW * t}
              y={h - 14}
              textAnchor="middle"
              className="fill-slate-400 text-[10px] font-mono"
            >
              {qVal.toLocaleString()}
            </text>
          );
        })}
        <text
          x={w / 2}
          y={h - 2}
          textAnchor="middle"
          className="fill-slate-500 text-[10px]"
        >
          拟定单次订货批量 Q (件)
        </text>
      </svg>
    </div>
  );
};

/* 7. 帕累托 (80/20) 柱状 + 累计占比双轴组合图 (模块 08) */
export interface ParetoComboItem {
  label: string;
  valueWan: number;
  cumPct: number;
  savingPotentialPct: number;
  supplierCount: number;
}

export const ParetoComboChart: React.FC<{
  items: ParetoComboItem[];
}> = ({ items }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 580;
  const h = 270;
  const pad = { top: 26, right: 46, bottom: 54, left: 54 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  if (items.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-slate-400">
        当前筛选条件下暂无品类支出数据
      </div>
    );
  }

  const maxSpend = Math.max(...items.map((d) => d.valueWan), 100) * 1.12;
  const slotW = plotW / items.length;
  const barW = Math.min(44, slotW * 0.56);

  const toYSpend = (v: number) =>
    pad.top + plotH - (Math.max(0, v) / maxSpend) * plotH;
  const toYPct = (p: number) =>
    pad.top + plotH - (Math.min(100, Math.max(0, p)) / 100) * plotH;
  const toXCenter = (idx: number) => pad.left + idx * slotW + slotW / 2;

  const linePath = items
    .map(
      (d, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${toXCenter(idx).toFixed(1)} ${toYPct(d.cumPct).toFixed(1)}`
    )
    .join(' ');

  const y80 = toYPct(80);
  const activeItem = hoverIdx !== null ? items[hoverIdx] : items[0];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0F766E] inline-block" />
            A类核心支出 (≤80%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-slate-400 inline-block" />
            B/C类长尾支出
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#1D4ED8] inline-block" />
            累计支出占比 (%)
          </span>
        </div>
        {activeItem && (
          <div className="font-mono-tabular text-[11px] text-slate-700 bg-slate-50 px-2.5 py-1 rounded border border-slate-200/80">
            {activeItem.label}：¥{activeItem.valueWan}万 · 累计 {activeItem.cumPct.toFixed(1)}% · 降本潜力 {activeItem.savingPotentialPct}%
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto select-none"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const y = pad.top + plotH * (1 - t);
          const sVal = maxSpend * t;
          const pVal = Math.round(100 * t);
          return (
            <g key={i}>
              <line
                x1={pad.left}
                y1={y}
                x2={w - pad.right}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={pad.left - 6}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                ¥{Math.round(sVal)}万
              </text>
              <text
                x={w - pad.right + 6}
                y={y + 4}
                textAnchor="start"
                className="fill-[#1D4ED8]/80 text-[10px] font-mono"
              >
                {pVal}%
              </text>
            </g>
          );
        })}

        {/* 80% Pareto Threshold Line */}
        <line
          x1={pad.left}
          y1={y80}
          x2={w - pad.right}
          y2={y80}
          stroke="#BE123C"
          strokeWidth="1.3"
          strokeDasharray="4 3"
        />
        <text
          x={w - pad.right - 4}
          y={y80 - 5}
          textAnchor="end"
          className="fill-[#BE123C] text-[10px] font-medium"
        >
          80% 帕累托关键线
        </text>

        {/* Bars */}
        {items.map((d, idx) => {
          const cx = toXCenter(idx);
          const yTop = toYSpend(d.valueWan);
          const barH = Math.max(2, pad.top + plotH - yTop);
          const isCore = d.cumPct <= 82 || idx === 0;
          const isHover = hoverIdx === idx;
          const shortLbl =
            d.label.length > 6 ? `${d.label.slice(0, 6)}…` : d.label;

          return (
            <g
              key={d.label}
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(idx)}
            >
              <rect
                x={cx - barW / 2}
                y={yTop}
                width={barW}
                height={barH}
                rx="3"
                fill={isCore ? '#0F766E' : '#94A3B8'}
                fillOpacity={isHover ? 1 : 0.84}
              />
              <text
                x={cx}
                y={Math.max(pad.top + 10, yTop - 5)}
                textAnchor="middle"
                className="fill-slate-700 text-[9px] font-mono"
              >
                {d.valueWan}
              </text>
              <text
                x={cx}
                y={h - 24}
                textAnchor="middle"
                className="fill-slate-600 text-[10px]"
              >
                {shortLbl}
              </text>
              <text
                x={cx}
                y={h - 10}
                textAnchor="middle"
                className="fill-slate-400 text-[9px] font-mono"
              >
                {d.cumPct.toFixed(0)}%
              </text>
            </g>
          );
        })}

        {/* Cumulative % Line */}
        <path
          d={linePath}
          fill="none"
          stroke="#1D4ED8"
          strokeWidth="2.2"
        />
        {items.map((d, idx) => (
          <circle
            key={d.label}
            cx={toXCenter(idx)}
            cy={toYPct(d.cumPct)}
            r={hoverIdx === idx ? 5 : 3.5}
            fill="#1D4ED8"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            className="cursor-pointer"
            onMouseEnter={() => setHoverIdx(idx)}
          />
        ))}
      </svg>
    </div>
  );
};

/* 8. 月度物料结构堆叠柱状图（现有库存抵扣 + 基础净采购 + 安全缓冲增量，模块 03） */
export interface DemandStackBucket {
  label: string;
  stockDeductedQty: number;
  baseNetQty: number;
  bufferAddedQty: number;
  stockDeductedWan: number;
  baseNetWan: number;
  bufferAddedWan: number;
}

export const MonthlyDemandStackChart: React.FC<{
  buckets: DemandStackBucket[];
  unitMode: 'amount' | 'qty';
}> = ({ buckets, unitMode }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 560;
  const h = 250;
  const pad = { top: 24, right: 20, bottom: 38, left: 56 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const getVals = (b: DemandStackBucket) =>
    unitMode === 'amount'
      ? {
          stock: b.stockDeductedWan,
          base: b.baseNetWan,
          buffer: b.bufferAddedWan,
        }
      : {
          stock: b.stockDeductedQty,
          base: b.baseNetQty,
          buffer: b.bufferAddedQty,
        };

  const totals = buckets.map((b) => {
    const v = getVals(b);
    return v.stock + v.base + v.buffer;
  });
  const maxVal = Math.max(...totals, unitMode === 'amount' ? 10 : 500) * 1.15;

  const slotW = plotW / Math.max(1, buckets.length);
  const barW = Math.min(42, slotW * 0.56);
  const toY = (v: number) => pad.top + plotH - (v / maxVal) * plotH;

  const active = hoverIdx !== null ? buckets[hoverIdx] : null;
  const activeVals = active ? getVals(active) : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#64748B] inline-block" />
            现有库存抵扣
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0F766E] inline-block" />
            基础净采购
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706] inline-block" />
            安全缓冲增量
          </span>
        </div>
        <div className="font-mono-tabular text-[11px] text-slate-700 bg-slate-50 px-2.5 py-1 rounded border border-slate-200/80">
          {active && activeVals
            ? unitMode === 'amount'
              ? `${active.label}：库存抵扣 ¥${activeVals.stock.toFixed(1)}万 · 基础净采 ¥${activeVals.base.toFixed(1)}万 · 安全缓冲 ¥${activeVals.buffer.toFixed(1)}万`
              : `${active.label}：库存抵扣 ${activeVals.stock.toLocaleString()} · 基础净采 ${activeVals.base.toLocaleString()} · 安全缓冲 ${activeVals.buffer.toLocaleString()} 件`
            : '悬停柱体查看各部分结构明细'}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto select-none"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const y = pad.top + plotH * (1 - t);
          const val = maxVal * t;
          return (
            <g key={i}>
              <line
                x1={pad.left}
                y1={y}
                x2={w - pad.right}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={pad.left - 6}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                {unitMode === 'amount'
                  ? `¥${val.toFixed(0)}万`
                  : `${Math.round(val).toLocaleString()}`}
              </text>
            </g>
          );
        })}

        {buckets.map((b, idx) => {
          const v = getVals(b);
          const cx = pad.left + idx * slotW + slotW / 2;
          const x = cx - barW / 2;
          const total = v.stock + v.base + v.buffer;

          const hStock = (v.stock / maxVal) * plotH;
          const hBase = (v.base / maxVal) * plotH;
          const hBuffer = (v.buffer / maxVal) * plotH;

          const yStock = pad.top + plotH - hStock;
          const yBase = yStock - hBase;
          const yBuffer = yBase - hBuffer;
          const isHover = hoverIdx === idx;

          return (
            <g
              key={b.label}
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(idx)}
            >
              {hStock > 0 && (
                <rect
                  x={x}
                  y={yStock}
                  width={barW}
                  height={hStock}
                  fill="#64748B"
                  fillOpacity={isHover ? 0.95 : 0.78}
                />
              )}
              {hBase > 0 && (
                <rect
                  x={x}
                  y={yBase}
                  width={barW}
                  height={hBase}
                  fill="#0F766E"
                  fillOpacity={isHover ? 1 : 0.88}
                />
              )}
              {hBuffer > 0 && (
                <rect
                  x={x}
                  y={yBuffer}
                  width={barW}
                  height={hBuffer}
                  rx="2"
                  fill="#D97706"
                  fillOpacity={isHover ? 1 : 0.88}
                />
              )}
              {total > 0 && (
                <text
                  x={cx}
                  y={Math.max(pad.top + 10, toY(total) - 5)}
                  textAnchor="middle"
                  className="fill-slate-700 text-[9px] font-mono"
                >
                  {unitMode === 'amount'
                    ? `${total.toFixed(1)}`
                    : `${Math.round(total).toLocaleString()}`}
                </text>
              )}
              <text
                x={cx}
                y={h - 14}
                textAnchor="middle"
                className="fill-slate-600 text-[10px]"
              >
                {b.label}
              </text>
            </g>
          );
        })}

        <text
          x={w / 2}
          y={h - 2}
          textAnchor="middle"
          className="fill-slate-500 text-[10px]"
        >
          {unitMode === 'amount'
            ? '月度总需求资金结构构成 (万元)'
            : '月度总需求数量结构构成 (件)'}
        </text>
      </svg>
    </div>
  );
};

