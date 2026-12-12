import React, { useState, useMemo } from 'react';
import { SupplierPerformance } from '../../types/procurement';
import {
  MetricStrip,
  SectionPanel,
  SegmentedSlicer,
  LabeledSlider,
  StatusLabel,
} from '../ui/LabPrimitives';
import { RadarCompareChart, TrendLineChart } from '../charts/LabCharts';

interface Module06PerformanceProps {
  records: SupplierPerformance[];
  onUpdateScore: (
    supplierId: string,
    patch: Partial<
      Pick<
        SupplierPerformance,
        | 'qualityScore'
        | 'costScore'
        | 'deliveryScore'
        | 'serviceScore'
        | 'techEsgScore'
      >
    >
  ) => void;
}

const getGrade = (score: number): 'A级战略' | 'B级优选' | 'C级整改' | 'D级淘汰' => {
  if (score >= 90) return 'A级战略';
  if (score >= 80) return 'B级优选';
  if (score >= 70) return 'C级整改';
  return 'D级淘汰';
};

export const Module06Performance: React.FC<Module06PerformanceProps> = ({
  records,
  onUpdateScore,
}) => {
  const [gradeFilter, setGradeFilter] = useState<string>('全部');
  const [selectedId, setSelectedId] = useState<string>(
    records[0]?.supplierId ?? ''
  );

  const enriched = useMemo(() => {
    return records.map((r) => {
      const composite =
        r.qualityScore * 0.3 +
        r.costScore * 0.25 +
        r.deliveryScore * 0.25 +
        r.serviceScore * 0.1 +
        r.techEsgScore * 0.1;
      const grade = getGrade(composite);
      return { ...r, composite, grade };
    });
  }, [records]);

  const filtered = useMemo(() => {
    if (gradeFilter === '全部') return enriched;
    if (gradeFilter === 'C/D待整改') {
      return enriched.filter(
        (r) => r.grade === 'C级整改' || r.grade === 'D级淘汰'
      );
    }
    return enriched.filter((r) => r.grade === gradeFilter);
  }, [enriched, gradeFilter]);

  const active =
    filtered.find((r) => r.supplierId === selectedId) ??
    filtered[0] ??
    enriched[0];

  const avgScore =
    enriched.reduce((s, r) => s + r.composite, 0) / (enriched.length || 1);
  const countA = enriched.filter((r) => r.grade === 'A级战略').length;
  const countC = enriched.filter(
    (r) => r.grade === 'C级整改' || r.grade === 'D级淘汰'
  ).length;

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '在册考核供应商总数',
            value: `${enriched.length}`,
            unit: '家',
            deltaText: '覆盖 QCDST 五大考核维度',
          },
          {
            label: '本季度平均绩效得分',
            value: avgScore.toFixed(1),
            unit: '分',
            deltaText: '权重：质量30% · 成本25% · 交期25%',
            tone: 'teal',
          },
          {
            label: 'A级战略核心供应商',
            value: `${countA}`,
            unit: '家',
            deltaText: '优先分配新品定点与年度增量份额',
            tone: 'teal',
          },
          {
            label: '待整改 / 淘汰预警',
            value: `${countC}`,
            unit: '家',
            deltaText: countC > 0 ? '需启动 QBR 整改约谈' : '绩效分布健康',
            tone: countC > 0 ? 'amber' : 'teal',
          },
        ]}
      />

      <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <SegmentedSlicer
          label="绩效分级切片"
          value={gradeFilter}
          onChange={setGradeFilter}
          options={[
            { value: '全部', label: '全部分级', count: enriched.length },
            { value: 'A级战略', label: 'A级战略 (≥90)', count: countA },
            {
              value: 'B级优选',
              label: 'B级优选 (80-89)',
              count: enriched.filter((r) => r.grade === 'B级优选').length,
            },
            { value: 'C/D待整改', label: '整改/淘汰 (<80)', count: countC },
          ]}
        />
        <span className="text-xs text-slate-500">
          权重规范：质量 30% + 成本 25% + 交付 25% + 服务 10% + 技术ESG 10%
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Table & Trend */}
        <div className="lg:col-span-7 space-y-6">
          <SectionPanel
            title="供应商 QCDST 绩效排名台账"
            subtitle="点击任一供应商在右侧开展复盘调分演练"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-3 pr-3 font-medium">供应商</th>
                    <th className="py-3 px-2 font-medium text-right">质量 Q</th>
                    <th className="py-3 px-2 font-medium text-right">成本 C</th>
                    <th className="py-3 px-2 font-medium text-right">交期 D</th>
                    <th className="py-3 px-2 font-medium text-right">综合分</th>
                    <th className="py-3 pl-2 font-medium text-right">分级治理</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        当前绩效分级切片下暂无匹配供应商记录。
                      </td>
                    </tr>
                  ) : (
                    filtered.map((r) => {
                      const isSel = r.supplierId === active?.supplierId;
                      return (
                        <tr
                          key={r.supplierId}
                          onClick={() => setSelectedId(r.supplierId)}
                          className={`cursor-pointer ${
                            isSel ? 'bg-[#0F766E]/6' : 'hover:bg-slate-50'
                          }`}
                        >
                        <td className="py-3 pr-3">
                          <div className="font-medium text-slate-900">
                            {r.supplierName}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {r.category}
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right font-mono-tabular">
                          {r.qualityScore}
                        </td>
                        <td className="py-3 px-2 text-right font-mono-tabular">
                          {r.costScore}
                        </td>
                        <td className="py-3 px-2 text-right font-mono-tabular">
                          {r.deliveryScore}
                        </td>
                        <td className="py-3 px-2 text-right font-mono-tabular font-semibold text-slate-900">
                          {r.composite.toFixed(1)}
                        </td>
                        <td className="py-3 pl-2 text-right">
                          <StatusLabel
                            tone={
                              r.grade === 'A级战略'
                                ? 'nominal'
                                : r.grade === 'B级优选'
                                ? 'pending'
                                : r.grade === 'C级整改'
                                ? 'warning'
                                : 'danger'
                            }
                            text={r.grade}
                          />
                        </td>
                      </tr>
                    );
                  })
                  )}
                </tbody>
              </table>
            </div>
          </SectionPanel>

          <SectionPanel
            title="核心供应商 Q1–Q4 绩效季度走势"
            subtitle="追踪年度各季度绩效改善或滑坡轨迹（虚线为 A级战略线 90 分）"
          >
            <TrendLineChart
              xLabels={['Q1', 'Q2', 'Q3', 'Q4']}
              upperLimit={90}
              limitLabel="A级门槛 90分"
              series={enriched.slice(0, 4).map((r, i) => ({
                label: r.supplierName,
                color: ['#0F766E', '#1D4ED8', '#D97706', '#64748B'][i],
                data: [...r.trend.slice(0, 3), Number(r.composite.toFixed(1))],
              }))}
            />
          </SectionPanel>
        </div>

        {/* Right: Interactive Evaluator & Radar */}
        <SectionPanel
          title={`绩效复盘调节 · ${active?.supplierName ?? ''}`}
          subtitle="拖动分项考核指标滑块，实时观察综合分级与订单配额策略变化"
          className="lg:col-span-5"
        >
          {active && (
            <div className="space-y-5">
              <div className="flex items-center justify-between bg-slate-50 border border-slate-200/80 rounded-lg px-4 py-3">
                <div>
                  <div className="text-xs text-slate-500">实时考核总分</div>
                  <div className="text-2xl font-bold text-[#0F766E] font-mono-tabular">
                    {active.composite.toFixed(1)} 分
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500 mb-1">评定等级</div>
                  <StatusLabel
                    tone={
                      active.grade === 'A级战略'
                        ? 'nominal'
                        : active.grade === 'B级优选'
                        ? 'pending'
                        : active.grade === 'C级整改'
                        ? 'warning'
                        : 'danger'
                    }
                    text={active.grade}
                  />
                </div>
              </div>

              <RadarCompareChart
                axes={['质量 Q', '成本 C', '交付 D', '服务 S', '技术ESG T']}
                series={[
                  {
                    name: active.supplierName,
                    color: '#0F766E',
                    values: [
                      active.qualityScore,
                      active.costScore,
                      active.deliveryScore,
                      active.serviceScore,
                      active.techEsgScore,
                    ],
                  },
                  {
                    name: 'A级基准 (90分)',
                    color: '#94A3B8',
                    values: [90, 90, 90, 90, 90],
                  },
                ]}
              />

              <div className="space-y-3.5 pt-2 border-t border-slate-100">
                <LabeledSlider
                  label="质量绩效 Q (权重30%)"
                  value={active.qualityScore}
                  min={50}
                  max={100}
                  unit="分"
                  onChange={(v) =>
                    onUpdateScore(active.supplierId, { qualityScore: v })
                  }
                />
                <LabeledSlider
                  label="成本与降本配合 C (权重25%)"
                  value={active.costScore}
                  min={50}
                  max={100}
                  unit="分"
                  onChange={(v) =>
                    onUpdateScore(active.supplierId, { costScore: v })
                  }
                />
                <LabeledSlider
                  label="准时交付 D (权重25%)"
                  value={active.deliveryScore}
                  min={50}
                  max={100}
                  unit="分"
                  onChange={(v) =>
                    onUpdateScore(active.supplierId, { deliveryScore: v })
                  }
                />
                <LabeledSlider
                  label="响应服务 S (权重10%)"
                  value={active.serviceScore}
                  min={50}
                  max={100}
                  unit="分"
                  onChange={(v) =>
                    onUpdateScore(active.supplierId, { serviceScore: v })
                  }
                />
                <LabeledSlider
                  label="技术协同与ESG T (权重10%)"
                  value={active.techEsgScore}
                  min={50}
                  max={100}
                  unit="分"
                  onChange={(v) =>
                    onUpdateScore(active.supplierId, { techEsgScore: v })
                  }
                />
              </div>
            </div>
          )}
        </SectionPanel>
      </div>
    </div>
  );
};
