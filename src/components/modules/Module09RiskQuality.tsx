import React, { useState, useMemo } from 'react';
import { RiskItem } from '../../types/procurement';
import {
  MetricStrip,
  SectionPanel,
  SegmentedSlicer,
  LabeledSlider,
  StatusLabel,
} from '../ui/LabPrimitives';
import { TrendLineChart } from '../charts/LabCharts';

interface Module09RiskQualityProps {
  risks: RiskItem[];
  onToggleRiskStatus: (id: string, nextStatus: RiskItem['status']) => void;
}

export const Module09RiskQuality: React.FC<Module09RiskQualityProps> = ({
  risks,
  onToggleRiskStatus,
}) => {
  const [typeFilter, setTypeFilter] = useState<string>('全部');
  const [outageDays, setOutageDays] = useState<number>(15);
  const [priceSurgePct, setPriceSurgePct] = useState<number>(12);
  const [portDelayDays, setPortDelayDays] = useState<number>(7);

  const filtered = useMemo(() => {
    if (typeFilter === '全部') return risks;
    return risks.filter((r) => r.riskType === typeFilter);
  }, [risks, typeFilter]);

  const stressResult = useMemo(() => {
    const baseBufferDays = 21;
    const netBufferDays = baseBufferDays - outageDays - Math.round(portDelayDays * 0.5);
    const estimatedStopLossWan =
      netBufferDays < 0 ? Math.abs(netBufferDays) * 48 : 0;
    const priceImpactWan = Math.round((3250 * priceSurgePct) / 100 * 0.42);
    const totalStressLossWan = estimatedStopLossWan + priceImpactWan;
    return {
      netBufferDays,
      estimatedStopLossWan,
      priceImpactWan,
      totalStressLossWan,
    };
  }, [outageDays, priceSurgePct, portDelayDays]);

  const highRiskCount = risks.filter((r) => r.status === '高危预警').length;
  const totalExposure = risks.reduce((s, r) => s + r.exposureWan, 0);

  // SPC 质量控制月度来料 PPM 数据
  const spcMonths = ['7月', '8月', '9月', '10月', '11月', '12月'];
  const ppmSeries = [42, 48, 56, 74, 118, 64];

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '在控采购风险敞口总额',
            value: `¥${totalExposure.toLocaleString()}`,
            unit: '万元',
            deltaText: `高危预警项 ${highRiskCount} 项`,
            tone: highRiskCount > 0 ? 'rose' : 'teal',
          },
          {
            label: '压力测试净缓冲天数',
            value: `${stressResult.netBufferDays}`,
            unit: '天',
            deltaText:
              stressResult.netBufferDays >= 0
                ? '安全库存可覆盖冲击窗口'
                : `出现缺口 ${Math.abs(stressResult.netBufferDays)} 天，存在停产风险`,
            tone: stressResult.netBufferDays >= 0 ? 'teal' : 'rose',
          },
          {
            label: '压力情景潜在损失测算',
            value: `¥${stressResult.totalStressLossWan}`,
            unit: '万元',
            deltaText: `缺料停产 ¥${stressResult.estimatedStopLossWan}万 + 涨价敞口 ¥${stressResult.priceImpactWan}万`,
            tone: stressResult.totalStressLossWan > 300 ? 'amber' : 'default',
          },
          {
            label: '来料 SPC 质量上限 (UCL)',
            value: '100',
            unit: 'PPM',
            deltaText: '11月曾触及 118 PPM 异常，12月回落至 64 PPM',
          },
        ]}
      />

      {/* Risk Type Slicer */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <SegmentedSlicer
          label="风险类别切片"
          value={typeFilter}
          onChange={setTypeFilter}
          options={[
            { value: '全部', label: '全部风险', count: risks.length },
            { value: '供应中断', label: '供应中断' },
            { value: '价格波动', label: '价格波动' },
            { value: '质量异常', label: '质量异常' },
            { value: '交付延误', label: '交付延误' },
          ]}
        />
      </div>

      {/* Heatmap + Stress Test */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <SectionPanel
          title="5×5 采购风险热力矩阵 (可能性 × 影响)"
          subtitle="数字代表落入该风险象限的实时预警事件数量"
          className="lg:col-span-5"
        >
          <div className="space-y-2">
            <div className="grid grid-cols-6 gap-1.5 text-[11px] text-slate-500 text-center">
              <div className="text-left">影响\概率</div>
              {[1, 2, 3, 4, 5].map((p) => (
                <div key={p}>P={p}</div>
              ))}
            </div>
            {[5, 4, 3, 2, 1].map((imp) => (
              <div key={imp} className="grid grid-cols-6 gap-1.5 items-center">
                <div className="text-[11px] text-slate-500 font-mono-tabular">
                  I={imp}
                </div>
                {[1, 2, 3, 4, 5].map((prob) => {
                  const score = imp * prob;
                  const count = filtered.filter(
                    (r) => r.probability === prob && r.impact === imp
                  ).length;
                  const bg =
                    score >= 15
                      ? 'bg-[#BE123C]/15 border-[#BE123C]/30 text-[#BE123C]'
                      : score >= 8
                      ? 'bg-[#D97706]/15 border-[#D97706]/30 text-[#B45309]'
                      : 'bg-[#0F766E]/10 border-[#0F766E]/20 text-[#0F766E]';
                  return (
                    <div
                      key={`${imp}-${prob}`}
                      className={`h-10 rounded-md border flex items-center justify-center text-xs font-mono-tabular font-semibold ${bg}`}
                    >
                      {count > 0 ? `${count}件` : '·'}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </SectionPanel>

        <SectionPanel
          title="供应链中断与价格冲击压力测试"
          subtitle="模拟极端情景对企业安全缓冲与成本敞口的传导效应"
          className="lg:col-span-7"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
            <LabeledSlider
              label="核心料断供持续天数"
              value={outageDays}
              min={0}
              max={35}
              step={1}
              unit="天"
              onChange={setOutageDays}
            />
            <LabeledSlider
              label="大宗原材料涨价幅度"
              value={priceSurgePct}
              min={0}
              max={40}
              step={2}
              unit="%"
              onChange={setPriceSurgePct}
            />
            <LabeledSlider
              label="海运口岸延误天数"
              value={portDelayDays}
              min={0}
              max={24}
              step={1}
              unit="天"
              onChange={setPortDelayDays}
            />
          </div>

          <div className="pt-4 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-700 mb-2">
              来料质量缺陷 SPC 控制图（单位：PPM，红线为控制上限 UCL = 100 PPM）
            </div>
            <TrendLineChart
              xLabels={spcMonths}
              yUnit=" PPM"
              upperLimit={100}
              limitLabel="UCL 警戒上限 100 PPM"
              series={[
                {
                  label: '月度来料不良率 (PPM)',
                  color: '#0F766E',
                  data: ppmSeries,
                },
              ]}
            />
          </div>
        </SectionPanel>
      </div>

      {/* Risk Register Table */}
      <SectionPanel
        title="FMEA 采购风险台账与缓释行动控制"
        subtitle="实时跟踪风险缓释进度并切换管控状态"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-3 pr-3 font-medium">风险事件描述</th>
                <th className="py-3 px-2 font-medium">类别 · 关联供应商</th>
                <th className="py-3 px-2 font-medium text-right">RPN (P×I)</th>
                <th className="py-3 px-2 font-medium text-right">风险敞口</th>
                <th className="py-3 px-3 font-medium">应急缓释预案</th>
                <th className="py-3 pl-3 font-medium text-right">管控状态切换</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 pr-3 font-medium text-slate-900 max-w-[240px]">
                    {r.title}
                  </td>
                  <td className="py-3.5 px-2 text-slate-600">
                    <div>{r.riskType}</div>
                    <div className="text-[11px] text-slate-400">
                      {r.supplierName}
                    </div>
                  </td>
                  <td className="py-3.5 px-2 text-right font-mono-tabular font-semibold">
                    {r.probability * r.impact} ({r.probability}×{r.impact})
                  </td>
                  <td className="py-3.5 px-2 text-right font-mono-tabular">
                    ¥{r.exposureWan}万
                  </td>
                  <td className="py-3.5 px-3 text-slate-600 max-w-[260px] leading-relaxed">
                    {r.mitigationPlan}
                  </td>
                  <td className="py-3.5 pl-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <StatusLabel
                        tone={
                          r.status === '高危预警'
                            ? 'danger'
                            : r.status === '持续监控'
                            ? 'warning'
                            : 'nominal'
                        }
                        text={r.status}
                      />
                      <select
                        value={r.status}
                        onChange={(e) =>
                          onToggleRiskStatus(
                            r.id,
                            e.target.value as RiskItem['status']
                          )
                        }
                        className="text-[11px] border border-slate-200 rounded px-1.5 py-1 bg-white text-slate-700 cursor-pointer"
                      >
                        <option value="高危预警">高危预警</option>
                        <option value="持续监控">持续监控</option>
                        <option value="已缓释">已缓释</option>
                      </select>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionPanel>
    </div>
  );
};
