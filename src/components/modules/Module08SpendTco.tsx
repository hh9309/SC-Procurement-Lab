import React, { useState, useMemo } from 'react';
import { SPEND_CATEGORIES } from '../../data/procurementData';
import {
  MetricStrip,
  SectionPanel,
  SegmentedSlicer,
  LabeledSlider,
} from '../ui/LabPrimitives';
import { ParetoComboChart } from '../charts/LabCharts';

export const Module08SpendTco: React.FC = () => {
  const [deptFilter, setDeptFilter] = useState<string>('全部');
  const [consolidationPct, setConsolidationPct] = useState<number>(4);
  const [localizationPct, setLocalizationPct] = useState<number>(3);
  const [termExtendDays, setTermExtendDays] = useState<number>(15);

  const filteredCats = useMemo(() => {
    const base =
      deptFilter === '全部'
        ? SPEND_CATEGORIES
        : SPEND_CATEGORIES.filter((c) => c.department === deptFilter);
    return [...base].sort((a, b) => b.annualSpendWan - a.annualSpendWan);
  }, [deptFilter]);

  const tcoCalc = useMemo(() => {
    const totalBareSpend = filteredCats.reduce((s, c) => s + c.annualSpendWan, 0);
    const totalLogistics = filteredCats.reduce(
      (s, c) => s + (c.annualSpendWan * c.logisticsAndDutyPct) / 100,
      0
    );
    const totalQualityLoss = filteredCats.reduce(
      (s, c) => s + (c.annualSpendWan * c.qualityFailurePct) / 100,
      0
    );
    const totalCapitalCost = filteredCats.reduce(
      (s, c) => s + (c.annualSpendWan * c.capitalHoldingPct) / 100,
      0
    );
    const baselineTco =
      totalBareSpend + totalLogistics + totalQualityLoss + totalCapitalCost;

    // 降本杠杆测算
    const consolidationSave = (totalBareSpend * consolidationPct) / 100;
    const localizationSave =
      ((totalBareSpend + totalLogistics) * localizationPct * 0.65) / 100;
    const cashFlowBenefit = (totalBareSpend * (termExtendDays / 365) * 0.055);
    const totalSavings = consolidationSave + localizationSave + cashFlowBenefit;
    const optimizedTco = Math.max(0, baselineTco - totalSavings);

    // 帕累托累计占比
    let cum = 0;
    const pareto = filteredCats.map((c) => {
      cum += c.annualSpendWan;
      return {
        ...c,
        cumPct: totalBareSpend > 0 ? (cum / totalBareSpend) * 100 : 0,
      };
    });

    return {
      totalBareSpend,
      totalLogistics,
      totalQualityLoss,
      totalCapitalCost,
      baselineTco,
      consolidationSave,
      localizationSave,
      cashFlowBenefit,
      totalSavings,
      optimizedTco,
      pareto,
    };
  }, [filteredCats, consolidationPct, localizationPct, termExtendDays]);

  const waterfallMax = Math.max(tcoCalc.baselineTco, 1);

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '筛选范围显性采购支出',
            value: `¥${tcoCalc.totalBareSpend.toLocaleString()}`,
            unit: '万元',
            deltaText: `涵盖 ${filteredCats.length} 个核心品类`,
          },
          {
            label: '基准总拥有成本 (TCO)',
            value: `¥${tcoCalc.baselineTco.toFixed(1)}`,
            unit: '万元',
            deltaText: `隐性附加成本占比 ${(((tcoCalc.baselineTco - tcoCalc.totalBareSpend) / (tcoCalc.totalBareSpend || 1)) * 100).toFixed(1)}%`,
          },
          {
            label: '杠杆模拟优化后 TCO',
            value: `¥${tcoCalc.optimizedTco.toFixed(1)}`,
            unit: '万元',
            deltaText: `净降本与现金流收益 ¥${tcoCalc.totalSavings.toFixed(1)} 万元`,
            tone: 'teal',
          },
          {
            label: '综合 TCO 降本率',
            value: `${((tcoCalc.totalSavings / (tcoCalc.baselineTco || 1)) * 100).toFixed(2)}%`,
            deltaText: `含账期延长释放资金收益 ¥${tcoCalc.cashFlowBenefit.toFixed(1)} 万`,
            tone: 'teal',
          },
        ]}
      />

      {/* Department Slicer + Saving Levers */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-5 space-y-5">
        <SegmentedSlicer
          label="支出归口部门切片"
          value={deptFilter}
          onChange={setDeptFilter}
          options={[
            { value: '全部', label: '全公司支出' },
            { value: '生产制造部', label: '生产制造部' },
            { value: '研发中心', label: '研发中心' },
            { value: '供应链物流', label: '供应链物流' },
            { value: '运营支持', label: '运营支持' },
          ]}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-3 border-t border-slate-100">
          <LabeledSlider
            label="集中寻源招标降本幅度"
            value={consolidationPct}
            min={0}
            max={12}
            step={0.5}
            unit="%"
            onChange={setConsolidationPct}
          />
          <LabeledSlider
            label="国产化与近岸替代率提升"
            value={localizationPct}
            min={0}
            max={15}
            step={1}
            unit="%"
            onChange={setLocalizationPct}
          />
          <LabeledSlider
            label="应付账期平均延长天数"
            value={termExtendDays}
            min={0}
            max={45}
            step={5}
            unit="天"
            onChange={setTermExtendDays}
          />
        </div>
      </div>

      {/* Waterfall + Pareto Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <SectionPanel
          title="TCO 总拥有成本拆解瀑布图"
          subtitle="穿透显性单价冰山，量化物流清关、不良返工与资金占用的隐性代价"
          className="lg:col-span-6"
        >
          <div className="space-y-3.5 pt-2">
            {[
              {
                label: '1. 采购裸价支出 (Invoice Spend)',
                val: tcoCalc.totalBareSpend,
                color: 'bg-slate-600',
                sign: '',
              },
              {
                label: '2. 干线物流与关税清关 (+)',
                val: tcoCalc.totalLogistics,
                color: 'bg-[#1D4ED8]',
                sign: '+',
              },
              {
                label: '3. 来料质量失效与返工 (+)',
                val: tcoCalc.totalQualityLoss,
                color: 'bg-[#D97706]',
                sign: '+',
              },
              {
                label: '4. 库存占用与资金成本 (+)',
                val: tcoCalc.totalCapitalCost,
                color: 'bg-slate-400',
                sign: '+',
              },
              {
                label: '5. 集采与替代降本抵减 (-)',
                val: tcoCalc.totalSavings,
                color: 'bg-[#0D9488]',
                sign: '-',
              },
              {
                label: '6. 优化后净 TCO 总成本 (=)',
                val: tcoCalc.optimizedTco,
                color: 'bg-[#0F766E]',
                sign: '',
              },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-700 font-medium">{row.label}</span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {row.sign}¥{row.val.toFixed(1)} 万元
                  </span>
                </div>
                <div className="w-full h-3.5 bg-slate-100 rounded-md overflow-hidden">
                  <div
                    className={`h-full ${row.color} rounded-md transition-all duration-300`}
                    style={{
                      width: `${Math.min(100, (row.val / waterfallMax) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </SectionPanel>

        <SectionPanel
          title="品类支出帕累托 (80/20) 双轴组合图"
          subtitle="柱状图对比各品类年度支出，折线叠加累计占比并标出 80% 关键拐点线"
          className="lg:col-span-6"
        >
          <ParetoComboChart
            items={tcoCalc.pareto.map((c) => ({
              label: c.category,
              valueWan: c.annualSpendWan,
              cumPct: c.cumPct,
              savingPotentialPct: c.savingPotentialPct,
              supplierCount: c.supplierCount,
            }))}
          />
        </SectionPanel>
      </div>
    </div>
  );
};
