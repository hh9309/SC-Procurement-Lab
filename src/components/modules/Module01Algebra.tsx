import React, { useState, useMemo } from 'react';
import { EoqParams } from '../../types/procurement';
import {
  MetricStrip,
  SectionPanel,
  LabeledSlider,
  SegmentedSlicer,
  StatusLabel,
} from '../ui/LabPrimitives';
import { EoqCostCurveChart } from '../charts/LabCharts';
import { RotateCcw } from 'lucide-react';

interface Module01AlgebraProps {
  eoqParams: EoqParams;
  onChangeParams: (next: EoqParams) => void;
  onResetParams: () => void;
  activeCaseLabel?: string;
}

export const Module01Algebra: React.FC<Module01AlgebraProps> = ({
  eoqParams,
  onChangeParams,
  onResetParams,
  activeCaseLabel,
}) => {
  const [modelTab, setModelTab] = useState<'eoq' | 'discount' | 'allocation'>('eoq');
  const [primaryShare, setPrimaryShare] = useState<number>(75); // 主供分配比例 %

  const update = <K extends keyof EoqParams>(key: K, val: EoqParams[K]) => {
    onChangeParams({ ...eoqParams, [key]: val });
  };

  const calc = useMemo(() => {
    const {
      annualDemand: D,
      orderCost: S,
      unitPrice: P,
      holdingRate: hPct,
      leadTimeDays: L,
      dailyStdDev: sigma,
      serviceLevelZ: Z,
      budgetCap: capWan,
    } = eoqParams;

    const H = Math.max(0.01, (P * hPct) / 100);
    const eoq = Math.sqrt((2 * D * S) / H);
    const ordersPerYear = D / eoq;
    const cycleDays = 365 / ordersPerYear;
    const dailyDemand = D / 365;
    const safetyStock = Z * sigma * Math.sqrt(L);
    const rop = dailyDemand * L + safetyStock;

    const annualHolding = (eoq / 2) * H;
    const annualOrdering = (D / eoq) * S;
    const purchaseTotal = D * P;
    const totalAnnualCost = purchaseTotal + annualHolding + annualOrdering;

    const singleOrderSpendWan = (eoq * P) / 10000;
    const budgetMaxQty = Math.floor((capWan * 10000) / P);
    const isBudgetFeasible = singleOrderSpendWan <= capWan;
    const constrainedQty = isBudgetFeasible ? eoq : budgetMaxQty;
    const constrainedOrderCost = (constrainedQty / 2) * H + (D / Math.max(1, constrainedQty)) * S;

    // 数量折扣方案评估 (基准、阶梯5%、大宗8%)
    const tiers = [
      {
        name: '标准零散采购 (无折扣)',
        minQty: 1,
        discountPct: 0,
        price: P,
      },
      {
        name: '中批量协议 (≥ 1,500 件享 4% 折扣)',
        minQty: 1500,
        discountPct: 4,
        price: P * 0.96,
      },
      {
        name: '大宗锁量采购 (≥ 3,500 件享 7.5% 折扣)',
        minQty: 3500,
        discountPct: 7.5,
        price: P * 0.925,
      },
    ].map((t) => {
      const tierH = (t.price * hPct) / 100;
      const rawQ = Math.sqrt((2 * D * S) / tierH);
      const feasibleQ = Math.max(rawQ, t.minQty);
      const matCost = D * t.price;
      const holdCost = (feasibleQ / 2) * tierH;
      const ordCost = (D / feasibleQ) * S;
      return {
        ...t,
        feasibleQ: Math.round(feasibleQ),
        matCost,
        holdCost,
        ordCost,
        totalCost: matCost + holdCost + ordCost,
      };
    });

    const minTierCost = Math.min(...tiers.map((t) => t.totalCost));

    return {
      H,
      eoq,
      ordersPerYear,
      cycleDays,
      dailyDemand,
      safetyStock,
      rop,
      annualHolding,
      annualOrdering,
      totalAnnualCost,
      singleOrderSpendWan,
      budgetMaxQty,
      isBudgetFeasible,
      constrainedQty,
      constrainedOrderCost,
      tiers,
      minTierCost,
    };
  }, [eoqParams]);

  // 双源分配权衡计算
  const allocationCalc = useMemo(() => {
    const secShare = 100 - primaryShare;
    const primaryQty = Math.round((eoqParams.annualDemand * primaryShare) / 100);
    const secondaryQty = eoqParams.annualDemand - primaryQty;
    const primaryPrice = eoqParams.unitPrice;
    const secondaryPrice = Math.round(eoqParams.unitPrice * 1.07 * 100) / 100; // 备供溢价7%
    const totalSpendWan = (primaryQty * primaryPrice + secondaryQty * secondaryPrice) / 10000;
    // 集中度风险指数: 100%单源=92分高风险，70/30=36分均衡
    const disruptionRiskScore = Math.round(
      Math.max(18, Math.pow(Math.max(primaryShare, secShare) / 100, 2) * 95)
    );
    return {
      secShare,
      primaryQty,
      secondaryQty,
      primaryPrice,
      secondaryPrice,
      totalSpendWan,
      disruptionRiskScore,
    };
  }, [primaryShare, eoqParams]);

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '经济订货批量 Q*',
            value: Math.round(calc.eoq).toLocaleString(),
            unit: '件/次',
            deltaText: `年订货 ${calc.ordersPerYear.toFixed(1)} 次 · 每 ${calc.cycleDays.toFixed(1)} 天一次`,
            tone: 'teal',
          },
          {
            label: '再订货点 ROP',
            value: Math.round(calc.rop).toLocaleString(),
            unit: '件',
            deltaText: `含安全库存 ${Math.round(calc.safetyStock).toLocaleString()} 件 (Z=${eoqParams.serviceLevelZ})`,
          },
          {
            label: '年度采购总成本 TC',
            value: `¥${(calc.totalAnnualCost / 10000).toFixed(1)}`,
            unit: '万元',
            deltaText: `订货+持有变动成本 ¥${Math.round(calc.annualHolding + calc.annualOrdering).toLocaleString()}`,
          },
          {
            label: '单次预算约束检验',
            value: `¥${calc.singleOrderSpendWan.toFixed(1)}`,
            unit: `/ ${eoqParams.budgetCap} 万`,
            deltaText: calc.isBudgetFeasible
              ? '满足单次采购资金上限'
              : `超限，受限最优批量 ${calc.budgetMaxQty.toLocaleString()} 件`,
            tone: calc.isBudgetFeasible ? 'teal' : 'amber',
          },
        ]}
      />

      {/* Slicer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200/90 rounded-xl px-5 py-3.5">
        <SegmentedSlicer
          label="决策模型切片"
          value={modelTab}
          onChange={setModelTab}
          options={[
            { value: 'eoq', label: 'EOQ 成本与预算约束' },
            { value: 'discount', label: '阶梯数量折扣比选' },
            { value: 'allocation', label: '主辅双源配额权衡' },
          ]}
        />
        <div className="flex items-center gap-3">
          {activeCaseLabel && (
            <span className="text-xs text-[#0F766E] font-medium">
              当前载入参数：{activeCaseLabel}
            </span>
          )}
          <button
            type="button"
            onClick={onResetParams}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            恢复默认参数
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Controls */}
        <SectionPanel
          title="模型参数调节台"
          subtitle="实时调整需求、成本与提前期参数，观察数学最优解动态迁移"
          className="lg:col-span-4"
        >
          <div className="space-y-5">
            <LabeledSlider
              label="年采购需求量 (D)"
              value={eoqParams.annualDemand}
              min={2000}
              max={120000}
              step={1000}
              unit="件"
              onChange={(v) => update('annualDemand', v)}
              formatValue={(v) => v.toLocaleString()}
            />
            <LabeledSlider
              label="单次订货固定成本 (S)"
              value={eoqParams.orderCost}
              min={300}
              max={6000}
              step={100}
              unit="元"
              onChange={(v) => update('orderCost', v)}
              formatValue={(v) => v.toLocaleString()}
            />
            <LabeledSlider
              label="物料基准单价 (P)"
              value={eoqParams.unitPrice}
              min={40}
              max={1200}
              step={10}
              unit="元"
              onChange={(v) => update('unitPrice', v)}
            />
            <LabeledSlider
              label="年库存持有成本率 (h)"
              value={eoqParams.holdingRate}
              min={8}
              max={35}
              step={1}
              unit="%"
              onChange={(v) => update('holdingRate', v)}
              hint={`H = ¥${calc.H.toFixed(1)}/件·年`}
            />
            <LabeledSlider
              label="采购提前期 (L)"
              value={eoqParams.leadTimeDays}
              min={2}
              max={45}
              step={1}
              unit="天"
              onChange={(v) => update('leadTimeDays', v)}
            />
            <LabeledSlider
              label="日需求波动标准差 (σ_d)"
              value={eoqParams.dailyStdDev}
              min={2}
              max={80}
              step={1}
              unit="件/天"
              onChange={(v) => update('dailyStdDev', v)}
            />
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span>目标服务水平 (Z值)</span>
                <span className="font-mono-tabular text-[#0F766E]">
                  Z = {eoqParams.serviceLevelZ}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { z: 1.28, label: '90% (1.28)' },
                  { z: 1.65, label: '95% (1.65)' },
                  { z: 2.33, label: '99% (2.33)' },
                ].map((opt) => (
                  <button
                    key={opt.z}
                    type="button"
                    onClick={() => update('serviceLevelZ', opt.z)}
                    className={`py-1.5 px-2 text-xs rounded-md border transition-colors cursor-pointer ${
                      eoqParams.serviceLevelZ === opt.z
                        ? 'bg-[#0F766E] text-white border-[#0F766E]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <LabeledSlider
              label="单次订单资金预算上限 (B)"
              value={eoqParams.budgetCap}
              min={20}
              max={200}
              step={5}
              unit="万元"
              onChange={(v) => update('budgetCap', v)}
            />
          </div>
        </SectionPanel>

        {/* Right: Visualizations & Mathematical Insights */}
        <div className="lg:col-span-8 space-y-6">
          {modelTab === 'eoq' && (
            <>
              <SectionPanel
                title="EOQ 成本平衡曲线与预算可行域切片"
                subtitle="鼠标移动至曲线任意批量点，即时查看持有成本与订货成本的边际替代关系"
                rightSlot={
                  <StatusLabel
                    tone={calc.isBudgetFeasible ? 'nominal' : 'warning'}
                    text={
                      calc.isBudgetFeasible
                        ? '处于预算可行域内'
                        : '受预算上限截断'
                    }
                  />
                }
              >
                <EoqCostCurveChart
                  annualDemand={eoqParams.annualDemand}
                  orderCost={eoqParams.orderCost}
                  unitPrice={eoqParams.unitPrice}
                  holdingRate={eoqParams.holdingRate}
                  eoq={calc.eoq}
                  budgetMaxQty={calc.budgetMaxQty}
                />
              </SectionPanel>

              <SectionPanel
                title="采购代数核心推导与敏感性解析"
                subtitle="实时代数方程代入与决策边界说明"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3 bg-slate-50/80 border border-slate-200/70 rounded-lg p-4">
                    <div className="text-xs font-semibold text-slate-800">
                      经济订货批量与库存水位方程
                    </div>
                    <div className="font-mono-tabular text-xs text-slate-700 space-y-2 leading-relaxed">
                      <div>
                        Q* = √(2·D·S / H) = √(2 × {eoqParams.annualDemand.toLocaleString()} × {eoqParams.orderCost} / {calc.H.toFixed(1)}) ={' '}
                        <span className="text-[#0F766E] font-semibold">
                          {Math.round(calc.eoq).toLocaleString()} 件
                        </span>
                      </div>
                      <div>
                        SS = Z·σ_d·√L = {eoqParams.serviceLevelZ} × {eoqParams.dailyStdDev} × √{eoqParams.leadTimeDays} ={' '}
                        <span className="text-[#0F766E] font-semibold">
                          {Math.round(calc.safetyStock).toLocaleString()} 件
                        </span>
                      </div>
                      <div>
                        ROP = d̄·L + SS = {calc.dailyDemand.toFixed(1)} × {eoqParams.leadTimeDays} + {Math.round(calc.safetyStock)} ={' '}
                        <span className="text-[#0F766E] font-semibold">
                          {Math.round(calc.rop).toLocaleString()} 件
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 bg-slate-50/80 border border-slate-200/70 rounded-lg p-4">
                    <div className="text-xs font-semibold text-slate-800">
                      预算约束与决策建议
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {calc.isBudgetFeasible
                        ? `当前无约束经济批量 Q* 所需单次资金为 ¥${calc.singleOrderSpendWan.toFixed(2)} 万元，低于预算上限 ${eoqParams.budgetCap} 万元，可直接按 Q* = ${Math.round(calc.eoq).toLocaleString()} 件执行最优采购。`
                        : `理论经济批量所需单次资金 ¥${calc.singleOrderSpendWan.toFixed(2)} 万元已超出预算上限 ${eoqParams.budgetCap} 万元。在 KKT 约束最优化下，可行域边界最优批量为 ${calc.budgetMaxQty.toLocaleString()} 件，年变动成本将略微增加 ¥${Math.round(calc.constrainedOrderCost - (calc.annualHolding + calc.annualOrdering)).toLocaleString()}。`}
                    </p>
                  </div>
                </div>
              </SectionPanel>
            </>
          )}

          {modelTab === 'discount' && (
            <SectionPanel
              title="阶梯数量折扣总成本比选矩阵"
              subtitle="当供应商提供大宗折扣时，需综合比较物料采购成本节省与库存持有成本上升"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-3 pr-4 font-medium">采购折扣方案</th>
                      <th className="py-3 px-3 font-medium text-right">折后单价</th>
                      <th className="py-3 px-3 font-medium text-right">可行最优批量</th>
                      <th className="py-3 px-3 font-medium text-right">年物料成本</th>
                      <th className="py-3 px-3 font-medium text-right">年持有+订货</th>
                      <th className="py-3 pl-3 font-medium text-right">年总成本 TC</th>
                      <th className="py-3 pl-4 font-medium text-right">最优性</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {calc.tiers.map((tier) => {
                      const isBest = Math.abs(tier.totalCost - calc.minTierCost) < 1;
                      return (
                        <tr
                          key={tier.name}
                          className={isBest ? 'bg-[#0F766E]/5' : 'hover:bg-slate-50'}
                        >
                          <td className="py-3.5 pr-4 font-medium text-slate-800">
                            {tier.name}
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono-tabular text-slate-700">
                            ¥{tier.price.toFixed(1)}
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono-tabular text-slate-700">
                            {tier.feasibleQ.toLocaleString()} 件
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono-tabular text-slate-700">
                            ¥{(tier.matCost / 10000).toFixed(2)}万
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono-tabular text-slate-700">
                            ¥{((tier.holdCost + tier.ordCost) / 10000).toFixed(2)}万
                          </td>
                          <td className="py-3.5 pl-3 text-right font-mono-tabular font-semibold text-slate-900">
                            ¥{(tier.totalCost / 10000).toFixed(2)}万
                          </td>
                          <td className="py-3.5 pl-4 text-right">
                            {isBest ? (
                              <StatusLabel tone="nominal" text="全局最优" />
                            ) : (
                              <span className="text-slate-400 font-mono-tabular">
                                +¥{((tier.totalCost - calc.minTierCost) / 10000).toFixed(2)}万
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 space-y-3">
                <div className="text-xs font-medium text-slate-600">
                  各方案年度总成本对比柱形切片
                </div>
                {calc.tiers.map((tier) => {
                  const maxTier = Math.max(...calc.tiers.map((t) => t.totalCost));
                  const pct = (tier.totalCost / maxTier) * 100;
                  const isBest = Math.abs(tier.totalCost - calc.minTierCost) < 1;
                  return (
                    <div key={tier.name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-700">{tier.name}</span>
                        <span className="font-mono-tabular font-medium text-slate-900">
                          ¥{(tier.totalCost / 10000).toFixed(2)} 万元
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isBest ? 'bg-[#0F766E]' : 'bg-slate-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </SectionPanel>
          )}

          {modelTab === 'allocation' && (
            <SectionPanel
              title="主辅双源配额优化权衡切片"
              subtitle="在主供应商价格优势与备选供应商断供缓冲之间寻找最优分配比例"
            >
              <div className="space-y-6">
                <LabeledSlider
                  label="主供应商分配比例 (备选供应商自动承接余量)"
                  value={primaryShare}
                  min={50}
                  max={100}
                  step={5}
                  unit="%"
                  onChange={setPrimaryShare}
                  hint={`主供 ${primaryShare}% / 备供 ${allocationCalc.secShare}%`}
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4">
                    <div className="text-xs text-slate-500">主供分配采购量</div>
                    <div className="text-xl font-semibold text-slate-900 font-mono-tabular mt-1">
                      {allocationCalc.primaryQty.toLocaleString()} 件
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      基准单价 ¥{allocationCalc.primaryPrice}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4">
                    <div className="text-xs text-slate-500">备供分配采购量</div>
                    <div className="text-xl font-semibold text-slate-900 font-mono-tabular mt-1">
                      {allocationCalc.secondaryQty.toLocaleString()} 件
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      二供保底溢价单价 ¥{allocationCalc.secondaryPrice}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4">
                    <div className="text-xs text-slate-500">加权总支出与风险指数</div>
                    <div className="text-xl font-semibold text-[#0F766E] font-mono-tabular mt-1">
                      ¥{allocationCalc.totalSpendWan.toFixed(1)} 万
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      断供集中度风险：{allocationCalc.disruptionRiskScore} / 100
                    </div>
                  </div>
                </div>

                {/* 配额可视化条 */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>主供份额 ({primaryShare}%)</span>
                    <span>备供份额 ({allocationCalc.secShare}%)</span>
                  </div>
                  <div className="w-full h-4 rounded-lg overflow-hidden flex border border-slate-200">
                    <div
                      className="bg-[#0F766E] transition-all duration-200"
                      style={{ width: `${primaryShare}%` }}
                    />
                    <div
                      className="bg-[#1D4ED8]/75 transition-all duration-200"
                      style={{ width: `${allocationCalc.secShare}%` }}
                    />
                  </div>
                </div>
              </div>
            </SectionPanel>
          )}
        </div>
      </div>
    </div>
  );
};
