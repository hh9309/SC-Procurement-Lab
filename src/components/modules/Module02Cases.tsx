import React, { useState, useMemo } from 'react';
import { INDUSTRY_CASES } from '../../data/procurementData';
import { EoqParams, IndustryCase } from '../../types/procurement';
import { SectionPanel, SegmentedSlicer } from '../ui/LabPrimitives';
import { KraljicMatrixChart, RadarCompareChart } from '../charts/LabCharts';
import { ArrowUpRight } from 'lucide-react';

interface Module02CasesProps {
  onApplyCaseToLab: (preset: EoqParams, caseTitle: string) => void;
}

export const Module02Cases: React.FC<Module02CasesProps> = ({
  onApplyCaseToLab,
}) => {
  const [selectedIndustry, setSelectedIndustry] = useState<string>('全部');
  const [selectedQuadrant, setSelectedQuadrant] = useState<string>('全部');
  const [activeCaseId, setActiveCaseId] = useState<string>(INDUSTRY_CASES[0].id);

  const filteredCases = useMemo(() => {
    return INDUSTRY_CASES.filter((c) => {
      const matchInd = selectedIndustry === '全部' || c.industry === selectedIndustry;
      const matchQuad =
        selectedQuadrant === '全部' || c.kraljicCategory === selectedQuadrant;
      return matchInd && matchQuad;
    });
  }, [selectedIndustry, selectedQuadrant]);

  const activeCase: IndustryCase =
    filteredCases.find((c) => c.id === activeCaseId) ??
    filteredCases[0] ??
    INDUSTRY_CASES[0];

  const avgBenchmark = [81, 77, 89, 80, 86];

  return (
    <div className="space-y-6">
      {/* Multi-dimensional Slicers */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <SegmentedSlicer
          label="行业切片"
          value={selectedIndustry}
          onChange={(val) => {
            setSelectedIndustry(val);
            const firstMatch = INDUSTRY_CASES.find(
              (c) => val === '全部' || c.industry === val
            );
            if (firstMatch) setActiveCaseId(firstMatch.id);
          }}
          options={[
            { value: '全部', label: '六大行业', count: 6 },
            { value: '制造业', label: '制造业' },
            { value: '零售业', label: '零售业' },
            { value: '汽车', label: '汽车' },
            { value: '医药', label: '医药' },
            { value: '电子商务', label: '电子商务' },
            { value: '跨境采购', label: '跨境采购' },
          ]}
        />
        <SegmentedSlicer
          label="Kraljic 象限"
          value={selectedQuadrant}
          onChange={setSelectedQuadrant}
          options={[
            { value: '全部', label: '全部象限' },
            { value: '战略品项', label: '战略品项' },
            { value: '杠杆品项', label: '杠杆品项' },
            { value: '瓶颈品项', label: '瓶颈品项' },
          ]}
        />
      </div>

      {/* Case Selector Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCases.map((c) => {
          const isSelected = c.id === activeCase.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveCaseId(c.id)}
              className={`text-left p-5 rounded-xl border transition-all cursor-pointer ${
                isSelected
                  ? 'bg-white border-[#0F766E] ring-1 ring-[#0F766E]/25'
                  : 'bg-white border-slate-200/90 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-[#0F766E]">{c.industry}</span>
                <span>{c.kraljicCategory}</span>
              </div>
              <h4 className="text-sm font-semibold text-slate-900 mt-2 leading-snug">
                {c.title}
              </h4>
              <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                {c.companyProfile}
              </p>
            </button>
          );
        })}
      </div>

      {/* Deep-Dive Visual Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <SectionPanel
          title={`${activeCase.industry}实战解剖 · ${activeCase.title}`}
          subtitle={activeCase.companyProfile}
          className="lg:col-span-7"
          rightSlot={
            <button
              type="button"
              onClick={() =>
                onApplyCaseToLab(
                  activeCase.presetEoq,
                  `${activeCase.industry} (${activeCase.kraljicCategory})`
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>导入参数至建模实验</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          }
        >
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-50 border border-slate-200/70 rounded-lg">
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  核心采购痛点
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {activeCase.challenge}
                </p>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200/70 rounded-lg">
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  寻源与治理策略
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {activeCase.strategy}
                </p>
              </div>
              <div className="p-4 bg-[#0F766E]/5 border border-[#0F766E]/20 rounded-lg">
                <div className="text-xs font-semibold text-[#0F766E] mb-1.5">
                  实证改善成果
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {activeCase.kpiOutcome}
                </p>
              </div>
            </div>

            {/* 成本结构堆叠条形可视化 */}
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">
                  采购成本结构切片占比
                </span>
                <span className="font-mono-tabular text-slate-500">
                  材料 {activeCase.costStructure.material}% · 物流 {activeCase.costStructure.logistics}% · 库存 {activeCase.costStructure.inventory}% · 合规风险 {activeCase.costStructure.complianceAndRisk}%
                </span>
              </div>
              <div className="w-full h-4 rounded-lg overflow-hidden flex border border-slate-200">
                <div
                  className="bg-[#0F766E]"
                  style={{ width: `${activeCase.costStructure.material}%` }}
                  title="物料采购成本"
                />
                <div
                  className="bg-[#1D4ED8]"
                  style={{ width: `${activeCase.costStructure.logistics}%` }}
                  title="干线物流与清关"
                />
                <div
                  className="bg-[#D97706]"
                  style={{ width: `${activeCase.costStructure.inventory}%` }}
                  title="库存资金持有"
                />
                <div
                  className="bg-slate-400"
                  style={{ width: `${activeCase.costStructure.complianceAndRisk}%` }}
                  title="质量合规与风险准备"
                />
              </div>
              <div className="flex flex-wrap gap-4 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#0F766E] inline-block" />
                  物料本体
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#1D4ED8] inline-block" />
                  物流与关务
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706] inline-block" />
                  库存持有
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-400 inline-block" />
                  合规与风控
                </span>
              </div>
            </div>

            {/* Kraljic Matrix */}
            <div className="pt-3 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-700 mb-2">
                六大行业 Kraljic 采购战略定位图（点击节点可切换案例）
              </div>
              <KraljicMatrixChart
                points={INDUSTRY_CASES.map((c) => ({
                  id: c.id,
                  label: c.industry,
                  x: c.kraljicX,
                  y: c.kraljicY,
                  category: c.kraljicCategory,
                }))}
                selectedId={activeCase.id}
                onSelect={(id) => setActiveCaseId(id)}
              />
            </div>
          </div>
        </SectionPanel>

        <SectionPanel
          title="行业采购能力五维雷达对比"
          subtitle="当前选定行业 vs 六大行业综合基准线"
          className="lg:col-span-5"
        >
          <RadarCompareChart
            axes={['成本效率', '交期敏捷', '质量合规', '供应韧性', '数字化水平']}
            series={[
              {
                name: activeCase.industry,
                color: '#0F766E',
                values: [
                  activeCase.radarScores.costEfficiency,
                  activeCase.radarScores.leadTimeAgility,
                  activeCase.radarScores.qualityCompliance,
                  activeCase.radarScores.supplyResilience,
                  activeCase.radarScores.digitalMaturity,
                ],
              },
              {
                name: '行业综合基准',
                color: '#94A3B8',
                values: avgBenchmark,
              },
            ]}
          />

          <div className="mt-6 pt-4 border-t border-slate-100 space-y-2.5 text-xs">
            <div className="font-semibold text-slate-800">
              本案例预设实验参数快照
            </div>
            <div className="grid grid-cols-2 gap-y-2 text-slate-600 font-mono-tabular">
              <span>年需求量 D：{activeCase.presetEoq.annualDemand.toLocaleString()} 件</span>
              <span>单次订货 S：¥{activeCase.presetEoq.orderCost}</span>
              <span>基准单价 P：¥{activeCase.presetEoq.unitPrice}</span>
              <span>提前期 L：{activeCase.presetEoq.leadTimeDays} 天</span>
              <span>持有率 h：{activeCase.presetEoq.holdingRate}%</span>
              <span>服务水平 Z：{activeCase.presetEoq.serviceLevelZ}</span>
            </div>
          </div>
        </SectionPanel>
      </div>
    </div>
  );
};
