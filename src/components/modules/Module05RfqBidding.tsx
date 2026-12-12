import React, { useState, useMemo } from 'react';
import { RfqQuote } from '../../types/procurement';
import {
  MetricStrip,
  SectionPanel,
  SegmentedSlicer,
  LabeledSlider,
  StatusLabel,
} from '../ui/LabPrimitives';
import { RadarCompareChart } from '../charts/LabCharts';
import { Gavel, TrendingDown } from 'lucide-react';

interface Module05RfqBiddingProps {
  quotes: RfqQuote[];
  onNegotiateRound: (id: string) => void;
  onAwardContract: (quote: RfqQuote, orderQty: number, effectivePrice: number) => void;
  awardedNotice: string | null;
}

export const Module05RfqBidding: React.FC<Module05RfqBiddingProps> = ({
  quotes,
  onNegotiateRound,
  onAwardContract,
  awardedNotice,
}) => {
  const [orderQty, setOrderQty] = useState<string>('1000');
  const [wPrice, setWPrice] = useState<number>(40);
  const [wQuality, setWQuality] = useState<number>(25);
  const [wDelivery, setWDelivery] = useState<number>(20);
  const [wTerm, setWTerm] = useState<number>(15);

  const qtyNum = Number(orderQty);

  const evaluated = useMemo(() => {
    const totalW = wPrice + wQuality + wDelivery + wTerm || 1;
    const nwP = wPrice / totalW;
    const nwQ = wQuality / totalW;
    const nwD = wDelivery / totalW;
    const nwT = wTerm / totalW;

    const withEffective = quotes.map((q) => {
      const discountApplied = qtyNum >= q.moq * 1.2 ? q.tierDiscountPct : 0;
      const effectivePrice = q.unitPrice * (1 - discountApplied / 100);
      return { ...q, discountApplied, effectivePrice };
    });

    const minPrice = Math.min(...withEffective.map((q) => q.effectivePrice));
    const minLead = Math.min(...withEffective.map((q) => q.leadTimeDays));
    const maxTerm = Math.max(...withEffective.map((q) => q.paymentTermDays));

    const scored = withEffective.map((q) => {
      const priceScore = (minPrice / q.effectivePrice) * 100;
      const qualityScore = Math.max(0, Math.min(100, (q.qualityPassRate - 95) * 20));
      const deliveryScore = (minLead / q.leadTimeDays) * 100;
      const termScore = (q.paymentTermDays / maxTerm) * 100;
      const moqFeasible = qtyNum >= q.moq;

      const composite =
        priceScore * nwP +
        qualityScore * nwQ +
        deliveryScore * nwD +
        termScore * nwT;

      return {
        ...q,
        priceScore,
        qualityScore,
        deliveryScore,
        termScore,
        composite,
        moqFeasible,
      };
    });

    scored.sort((a, b) => b.composite - a.composite);
    return { scored, nwP, nwQ, nwD, nwT };
  }, [quotes, qtyNum, wPrice, wQuality, wDelivery, wTerm]);

  const topBid = evaluated.scored[0];
  const minEffectivePrice =
    evaluated.scored.length > 0
      ? Math.min(...evaluated.scored.map((s) => s.effectivePrice))
      : 0;

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '本次 RFQ 招标采购批量',
            value: qtyNum.toLocaleString(),
            unit: '件',
            deltaText: `收到 ${quotes.length} 家有效竞标报价`,
          },
          {
            label: '综合评标最优推荐',
            value: topBid?.supplierName ?? '-',
            deltaText: `加权综合得分 ${(topBid?.composite ?? 0).toFixed(1)} 分`,
            tone: 'teal',
          },
          {
            label: '最低折后有效单价',
            value: `¥${minEffectivePrice.toFixed(1)}`,
            unit: '/件',
            deltaText: `推荐中标总额 ¥${(((topBid?.effectivePrice ?? 0) * qtyNum) / 10000).toFixed(2)} 万`,
          },
          {
            label: '最优账期与交付周期',
            value: `${topBid?.paymentTermDays ?? 0} 天`,
            unit: `账期 · ${topBid?.leadTimeDays ?? 0} 天交期`,
            deltaText: `质量良率 ${topBid?.qualityPassRate ?? 0}%`,
          },
        ]}
      />

      {awardedNotice && (
        <div className="bg-[#0F766E]/8 border border-[#0F766E]/25 rounded-xl px-5 py-3 text-xs text-[#0F766E] font-medium flex items-center justify-between">
          <span>{awardedNotice}</span>
        </div>
      )}

      {/* Batch Size Slicer + Weighting Sliders */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <SegmentedSlicer
            label="招标批量切片（触发阶梯折扣与 MOQ 校验）"
            value={orderQty}
            onChange={setOrderQty}
            options={[
              { value: '400', label: '小批量试产 (400件)' },
              { value: '1000', label: '标准采购包 (1,000件)' },
              { value: '2000', label: '大宗协议包 (2,000件)' },
              { value: '5000', label: '年度集采包 (5,000件)' },
            ]}
          />
          <div className="text-xs text-slate-500 font-mono-tabular">
            归一化权重：价格 {Math.round(evaluated.nwP * 100)}% · 质量 {Math.round(evaluated.nwQ * 100)}% · 交期 {Math.round(evaluated.nwD * 100)}% · 账期 {Math.round(evaluated.nwT * 100)}%
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-3 border-t border-slate-100">
          <LabeledSlider
            label="价格权重"
            value={wPrice}
            min={10}
            max={70}
            step={5}
            unit="%"
            onChange={setWPrice}
          />
          <LabeledSlider
            label="质量良率权重"
            value={wQuality}
            min={5}
            max={50}
            step={5}
            unit="%"
            onChange={setWQuality}
          />
          <LabeledSlider
            label="交期敏捷权重"
            value={wDelivery}
            min={5}
            max={50}
            step={5}
            unit="%"
            onChange={setWDelivery}
          />
          <LabeledSlider
            label="付款账期权重"
            value={wTerm}
            min={0}
            max={40}
            step={5}
            unit="%"
            onChange={setWTerm}
          />
        </div>
      </div>

      {/* Main Comparison Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <SectionPanel
          title="供应商报价对比与招评审定表"
          subtitle="支持发起“二轮追价”模拟议价，或直接点击“定标签合同”同步至模块07"
          className="lg:col-span-8"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-3 pr-3 font-medium">竞标供应商</th>
                  <th className="py-3 px-2 font-medium text-right">标价/折后价</th>
                  <th className="py-3 px-2 font-medium text-right">MOQ校验</th>
                  <th className="py-3 px-2 font-medium text-right">交期 · 良率</th>
                  <th className="py-3 px-2 font-medium text-right">账期</th>
                  <th className="py-3 px-2 font-medium text-right">综合得分</th>
                  <th className="py-3 pl-3 font-medium text-right">招标操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {evaluated.scored.map((q, idx) => (
                  <tr
                    key={q.id}
                    className={idx === 0 ? 'bg-[#0F766E]/5' : 'hover:bg-slate-50'}
                  >
                    <td className="py-3.5 pr-3">
                      <div className="font-semibold text-slate-900">
                        {idx + 1}. {q.supplierName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {q.region} · 第 {q.negotiatedRound} 轮报价
                      </div>
                    </td>
                    <td className="py-3.5 px-2 text-right font-mono-tabular">
                      <div className="font-semibold text-slate-900">
                        ¥{q.effectivePrice.toFixed(1)}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {q.discountApplied > 0
                          ? `享 ${q.discountApplied}% 满量折`
                          : `原价 ¥${q.unitPrice.toFixed(0)}`}
                      </div>
                    </td>
                    <td className="py-3.5 px-2 text-right">
                      {q.moqFeasible ? (
                        <StatusLabel tone="nominal" text={`达标 (${q.moq})`} />
                      ) : (
                        <StatusLabel tone="danger" text={`未达 (${q.moq})`} />
                      )}
                    </td>
                    <td className="py-3.5 px-2 text-right font-mono-tabular text-slate-700">
                      {q.leadTimeDays}天 · {q.qualityPassRate}%
                    </td>
                    <td className="py-3.5 px-2 text-right font-mono-tabular text-slate-700">
                      Net {q.paymentTermDays}
                    </td>
                    <td className="py-3.5 px-2 text-right font-mono-tabular font-bold text-[#0F766E] text-sm">
                      {q.composite.toFixed(1)}
                    </td>
                    <td className="py-3.5 pl-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onNegotiateRound(q.id)}
                          title="模拟二轮压价 3%"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
                        >
                          <TrendingDown className="w-3 h-3" />
                          追价3%
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAwardContract(q, qtyNum, q.effectivePrice)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md cursor-pointer whitespace-nowrap"
                        >
                          <Gavel className="w-3 h-3" />
                          定标
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 综合评分条形图对比 */}
          <div className="mt-6 pt-4 border-t border-slate-100 space-y-3">
            <div className="text-xs font-medium text-slate-700">
              各竞标方加权总分可视化对比
            </div>
            {evaluated.scored.map((q, idx) => (
              <div key={q.id} className="flex items-center gap-3 text-xs">
                <span className="w-36 truncate text-slate-700 font-medium shrink-0">
                  {q.supplierName}
                </span>
                <div className="flex-1 h-4 bg-slate-100 rounded-md overflow-hidden">
                  <div
                    className={`h-full rounded-md transition-all duration-300 ${
                      idx === 0 ? 'bg-[#0F766E]' : 'bg-[#1D4ED8]/70'
                    }`}
                    style={{ width: `${Math.min(100, q.composite)}%` }}
                  />
                </div>
                <span className="w-12 text-right font-mono-tabular font-semibold text-slate-900">
                  {q.composite.toFixed(1)}
                </span>
              </div>
            ))}
          </div>
        </SectionPanel>

        <SectionPanel
          title="前三名报价四维雷达对比"
          subtitle="直观审视价格、质量、交期与账期的能力均衡度"
          className="lg:col-span-4"
        >
          <RadarCompareChart
            axes={['价格竞争力', '质量良率', '交期敏捷', '账期优势', 'ESG合规']}
            series={evaluated.scored.slice(0, 3).map((q, i) => ({
              name: q.supplierName,
              color: i === 0 ? '#0F766E' : i === 1 ? '#1D4ED8' : '#B45309',
              values: [
                Math.round(q.priceScore),
                Math.round(q.qualityScore),
                Math.round(q.deliveryScore),
                Math.round(q.termScore),
                q.esgScore,
              ],
            }))}
          />
        </SectionPanel>
      </div>
    </div>
  );
};
