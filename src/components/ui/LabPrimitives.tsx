import React from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Clock } from 'lucide-react';

interface SectionPanelProps {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const SectionPanel: React.FC<SectionPanelProps> = ({
  title,
  subtitle,
  rightSlot,
  children,
  className = '',
}) => {
  return (
    <section
      className={`bg-white border border-slate-200/90 rounded-xl p-5 md:p-6 ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
        <div>
          <h3 className="text-base font-semibold text-slate-900 tracking-tight">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
      {children}
    </section>
  );
};

export interface MetricItem {
  label: string;
  value: string;
  unit?: string;
  deltaText?: string;
  tone?: 'default' | 'teal' | 'amber' | 'rose';
}

export const MetricStrip: React.FC<{ items: MetricItem[] }> = ({ items }) => {
  const toneColor = (tone?: MetricItem['tone']) => {
    switch (tone) {
      case 'teal':
        return 'text-[#0F766E]';
      case 'amber':
        return 'text-[#B45309]';
      case 'rose':
        return 'text-[#BE123C]';
      default:
        return 'text-slate-900';
    }
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
      {items.map((item, idx) => (
        <div key={idx} className="px-5 py-4 flex flex-col justify-between">
          <span className="text-xs font-medium text-slate-500">
            {item.label}
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span
              className={`text-2xl font-semibold tracking-tight tabular-nums ${toneColor(
                item.tone
              )}`}
            >
              {item.value}
            </span>
            {item.unit && (
              <span className="text-xs text-slate-500 font-normal">
                {item.unit}
              </span>
            )}
          </div>
          {item.deltaText && (
            <span className="mt-1.5 text-xs text-slate-500 tabular-nums">
              {item.deltaText}
            </span>
          )}
        </div>
      ))}
    </div>
  );
};

interface SlicerOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface SegmentedSlicerProps<T extends string> {
  label?: string;
  options: SlicerOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedSlicer<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedSlicerProps<T>) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {label && (
        <span className="text-xs font-medium text-slate-500 mr-1 whitespace-nowrap">
          {label}
        </span>
      )}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100/90 rounded-lg border border-slate-200/60">
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-[#0F766E] shadow-xs border border-slate-200/70'
                  : 'text-slate-600 hover:text-slate-900 border border-transparent'
              }`}
            >
              {opt.label}
              {typeof opt.count === 'number' && (
                <span className="ml-1.5 text-[11px] text-slate-400 tabular-nums">
                  {opt.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface LabeledSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
  formatValue?: (val: number) => string;
  hint?: string;
}

export const LabeledSlider: React.FC<LabeledSliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  formatValue,
  hint,
}) => {
  const display = formatValue ? formatValue(value) : `${value}`;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-slate-700 truncate">
          {label}
        </label>
        <span className="text-xs font-semibold text-[#0F766E] font-mono-tabular shrink-0">
          {display}
          {unit ? ` ${unit}` : ''}
        </span>
      </div>
      <input
        type="range"
        className="lab-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
        <span>
          {min}
          {unit}
        </span>
        {hint && <span className="text-slate-500">{hint}</span>}
        <span>
          {max}
          {unit}
        </span>
      </div>
    </div>
  );
};

export const StatusLabel: React.FC<{
  tone: 'nominal' | 'warning' | 'danger' | 'pending';
  text: string;
}> = ({ tone, text }) => {
  if (tone === 'nominal') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{text}</span>
      </span>
    );
  }
  if (tone === 'warning') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B45309] whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>{text}</span>
      </span>
    );
  }
  if (tone === 'danger') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#BE123C] whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{text}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span>{text}</span>
    </span>
  );
};
