import React, { useState, useMemo } from 'react';
import { DemandPlanItem } from '../../types/procurement';
import {
  MetricStrip,
  SectionPanel,
  SegmentedSlicer,
  LabeledSlider,
  StatusLabel,
} from '../ui/LabPrimitives';
import {
  MonthlyDemandStackChart,
  DemandStackBucket,
} from '../charts/LabCharts';
import { Plus } from 'lucide-react';

interface Module03DemandPlanProps {
  plans: DemandPlanItem[];
  onAddPlan: (item: DemandPlanItem) => void;
  onUpdatePlan: (id: string, patch: Partial<DemandPlanItem>) => void;
}

export const Module03DemandPlan: React.FC<Module03DemandPlanProps> = ({
  plans,
  onAddPlan,
  onUpdatePlan,
}) => {
  const [catFilter, setCatFilter] = useState<string>('全部');
  const [priorityFilter, setPriorityFilter] = useState<string>('全部');
  const [globalBufferBoost, setGlobalBufferBoost] = useState<number>(0);
  const [stackUnitMode, setStackUnitMode] = useState<'amount' | 'qty'>('amount');

  // Add new item state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<DemandPlanItem['category']>('核心电子');
  const [newMonth, setNewMonth] = useState<DemandPlanItem['month']>('3月');
  const [newDemand, setNewDemand] = useState(1200);
  const [newStock, setNewStock] = useState(200);
  const [newPrice, setNewPrice] = useState(150);
  const [newLead, setNewLead] = useState(14);
  const [newPriority, setNewPriority] = useState<DemandPlanItem['priority']>('常规');

  const computedRows = useMemo(() => {
    return plans
      .filter((p) => {
        const m1 = catFilter === '全部' || p.category === catFilter;
        const m2 = priorityFilter === '全部' || p.priority === priorityFilter;
        return m1 && m2;
      })
      .map((p) => {
        const effectiveBufferPct = Math.max(0, p.safetyBufferPct + globalBufferBoost);
        const safetyQty = Math.round((p.grossDemand * effectiveBufferPct) / 100);
        const netPurchaseQty = Math.max(0, p.grossDemand + safetyQty - p.onHandStock);
        const budgetAmount = netPurchaseQty * p.unitPrice;
        return {
          ...p,
          effectiveBufferPct,
          safetyQty,
          netPurchaseQty,
          budgetAmount,
        };
      });
  }, [plans, catFilter, priorityFilter, globalBufferBoost]);

  const summary = useMemo(() => {
    const totalGross = computedRows.reduce((s, r) => s + r.grossDemand, 0);
    const totalNet = computedRows.reduce((s, r) => s + r.netPurchaseQty, 0);
    const totalBudgetWan = computedRows.reduce((s, r) => s + r.budgetAmount, 0) / 10000;
    const avgLead =
      computedRows.length > 0
        ? computedRows.reduce((s, r) => s + r.leadTimeDays, 0) / computedRows.length
        : 0;
    return { totalGross, totalNet, totalBudgetWan, avgLead };
  }, [computedRows]);

  // Monthly Demand Structure Breakdown (Existing Stock + Base Net + Safety Buffer)
  const monthlyStackBuckets: DemandStackBucket[] = useMemo(() => {
    const months: DemandPlanItem['month'][] = ['1月', '2月', '3月', '4月', '5月', '6月'];
    return months.map((m) => {
      const rows = computedRows.filter((r) => r.month === m);
      let stockDeductedQty = 0;
      let baseNetQty = 0;
      let bufferAddedQty = 0;
      let stockDeductedWan = 0;
      let baseNetWan = 0;
      let bufferAddedWan = 0;

      for (const r of rows) {
        const totalNeedQty = r.grossDemand + r.safetyQty;
        const deducted = Math.min(r.onHandStock, totalNeedQty);
        const net = r.netPurchaseQty;
        const bufPart = Math.min(net, r.safetyQty);
        const basePart = Math.max(0, net - bufPart);

        stockDeductedQty += deducted;
        baseNetQty += basePart;
        bufferAddedQty += bufPart;

        stockDeductedWan += (deducted * r.unitPrice) / 10000;
        baseNetWan += (basePart * r.unitPrice) / 10000;
        bufferAddedWan += (bufPart * r.unitPrice) / 10000;
      }

      return {
        label: m,
        stockDeductedQty,
        baseNetQty,
        bufferAddedQty,
        stockDeductedWan,
        baseNetWan,
        bufferAddedWan,
      };
    });
  }, [computedRows]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddPlan({
      id: `dp-${Date.now()}`,
      skuCode: `MAT-${Math.floor(5000 + Math.random() * 4000)}`,
      materialName: newName.trim(),
      category: newCat,
      month: newMonth,
      grossDemand: newDemand,
      onHandStock: newStock,
      unitPrice: newPrice,
      leadTimeDays: newLead,
      safetyBufferPct: 12,
      priority: newPriority,
    });
    setNewName('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '筛选物料毛需求总量',
            value: summary.totalGross.toLocaleString(),
            unit: '件',
            deltaText: `覆盖 ${computedRows.length} 个计划物料行`,
          },
          {
            label: 'MRP 净采购需求量',
            value: summary.totalNet.toLocaleString(),
            unit: '件',
            deltaText: '已扣减现有可用库存并叠加缓冲',
            tone: 'teal',
          },
          {
            label: '计划采购预算总额',
            value: `¥${summary.totalBudgetWan.toFixed(1)}`,
            unit: '万元',
            deltaText: `全局缓冲微调 ${globalBufferBoost >= 0 ? '+' : ''}${globalBufferBoost}%`,
          },
          {
            label: '平均采购提前期',
            value: summary.avgLead.toFixed(1),
            unit: '天',
            deltaText: '含备料生产、在途与质检周期',
          },
        ]}
      />

      {/* Slicer & Global Buffer Control */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <SegmentedSlicer
            label="物料品类切片"
            value={catFilter}
            onChange={setCatFilter}
            options={[
              { value: '全部', label: '全部品类' },
              { value: '核心电子', label: '核心电子' },
              { value: '结构精密件', label: '结构精密件' },
              { value: '化工包材', label: '化工包材' },
              { value: 'MRO辅料', label: 'MRO辅料' },
            ]}
          />
          <SegmentedSlicer
            label="优先级"
            value={priorityFilter}
            onChange={setPriorityFilter}
            options={[
              { value: '全部', label: '全部' },
              { value: '紧急', label: '紧急' },
              { value: '战略备库', label: '战略备库' },
              { value: '常规', label: '常规' },
            ]}
          />
        </div>
        <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="w-full md:w-80">
            <LabeledSlider
              label="计划安全库存缓冲全局情景调整"
              value={globalBufferBoost}
              min={-10}
              max={25}
              step={1}
              unit="%"
              onChange={setGlobalBufferBoost}
              formatValue={(v) => (v >= 0 ? `+${v}` : `${v}`)}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-center"
          >
            <Plus className="w-3.5 h-3.5" />
            {showAddForm ? '收起新增表单' : '新增物料采购需求'}
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleCreate}
            className="pt-4 border-t border-slate-100 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 items-end"
          >
            <div className="col-span-2">
              <label className="block text-xs text-slate-600 mb-1">物料名称</label>
              <input
                type="text"
                required
                placeholder="例如：伺服驱动器模块"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">品类</label>
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as DemandPlanItem['category'])}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="核心电子">核心电子</option>
                <option value="结构精密件">结构精密件</option>
                <option value="化工包材">化工包材</option>
                <option value="MRO辅料">MRO辅料</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">需求月份</label>
              <select
                value={newMonth}
                onChange={(e) => setNewMonth(e.target.value as DemandPlanItem['month'])}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {['1月', '2月', '3月', '4月', '5月', '6月'].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">毛需求(件)</label>
              <input
                type="number"
                min={10}
                value={newDemand}
                onChange={(e) => setNewDemand(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">现有库存</label>
              <input
                type="number"
                min={0}
                value={newStock}
                onChange={(e) => setNewStock(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">预估单价(元)</label>
              <input
                type="number"
                min={1}
                value={newPrice}
                onChange={(e) => setNewPrice(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg font-mono-tabular"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="w-full py-1.5 px-3 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                加入计划
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Visuals Row: Monthly Demand Stacked Bar + Lead Time Gantt */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <SectionPanel
          title="月度物料结构堆叠柱状图（库存抵扣＋净采购＋安全缓冲）"
          subtitle="直观呈现现有库存抵扣与安全缓冲调节对各月净采购资金及数量的拉动效应"
          className="lg:col-span-7"
          rightSlot={
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setStackUnitMode('amount')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  stackUnitMode === 'amount'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                资金 (万元)
              </button>
              <button
                type="button"
                onClick={() => setStackUnitMode('qty')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  stackUnitMode === 'qty'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                数量 (件)
              </button>
            </div>
          }
        >
          <MonthlyDemandStackChart
            buckets={monthlyStackBuckets}
            unitMode={stackUnitMode}
          />
        </SectionPanel>

        <SectionPanel
          title="采购前置期 (Lead Time) 排程甘特切片"
          subtitle="直观对比各物料的提前期跨度与到货缓冲压力（满分30天基准轴）"
          className="lg:col-span-5"
        >
          <div className="space-y-2.5">
            {computedRows.slice(0, 6).map((r) => {
              const pct = Math.min(100, (r.leadTimeDays / 30) * 100);
              const tone =
                r.leadTimeDays >= 22
                  ? 'bg-[#B45309]'
                  : r.priority === '紧急'
                  ? 'bg-[#BE123C]'
                  : 'bg-[#0F766E]';
              return (
                <div key={r.id} className="flex items-center gap-3 text-xs">
                  <span className="w-36 truncate text-slate-700 font-medium shrink-0">
                    {r.materialName}
                  </span>
                  <div className="flex-1 h-4 bg-slate-100 rounded relative overflow-hidden">
                    <div
                      className={`h-full rounded ${tone} transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-14 text-right font-mono-tabular text-slate-600 shrink-0">
                    {r.leadTimeDays} 天
                  </span>
                </div>
              );
            })}
          </div>
        </SectionPanel>
      </div>

      {/* MRP Data Table */}
      <SectionPanel
        title="MRP 采购净需求计划台账"
        subtitle="支持直接修改单行“毛需求”数量，即时重算净采购量与资金预算"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-3 pr-3 font-medium">物料编码 / 名称</th>
                <th className="py-3 px-3 font-medium">品类 · 月份</th>
                <th className="py-3 px-3 font-medium text-right">毛需求(可调)</th>
                <th className="py-3 px-3 font-medium text-right">现有库存</th>
                <th className="py-3 px-3 font-medium text-right">安全缓冲</th>
                <th className="py-3 px-3 font-medium text-right">净采购量</th>
                <th className="py-3 px-3 font-medium text-right">预算金额</th>
                <th className="py-3 pl-3 font-medium text-right">优先级</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {computedRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-3">
                    <div className="font-medium text-slate-900">{row.materialName}</div>
                    <div className="text-[11px] text-slate-400 font-mono-tabular">
                      {row.skuCode} · 单价 ¥{row.unitPrice}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">
                    {row.category} · {row.month}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <input
                      type="number"
                      min={0}
                      step={50}
                      value={row.grossDemand}
                      onChange={(e) =>
                        onUpdatePlan(row.id, {
                          grossDemand: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-24 text-right px-2 py-1 border border-slate-200 rounded font-mono-tabular text-slate-800 focus:outline-none focus:border-[#0F766E]"
                    />
                  </td>
                  <td className="py-3 px-3 text-right font-mono-tabular text-slate-600">
                    {row.onHandStock.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-tabular text-slate-600">
                    +{row.safetyQty.toLocaleString()} ({row.effectiveBufferPct}%)
                  </td>
                  <td className="py-3 px-3 text-right font-mono-tabular font-semibold text-[#0F766E]">
                    {row.netPurchaseQty.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-tabular font-medium text-slate-900">
                    ¥{(row.budgetAmount / 10000).toFixed(2)}万
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <StatusLabel
                      tone={
                        row.priority === '紧急'
                          ? 'danger'
                          : row.priority === '战略备库'
                          ? 'warning'
                          : 'nominal'
                      }
                      text={row.priority}
                    />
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
