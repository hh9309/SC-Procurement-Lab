import React, { useState, useMemo } from 'react';
import { ContractOrder, OrderStage } from '../../types/procurement';
import {
  MetricStrip,
  SectionPanel,
  SegmentedSlicer,
  StatusLabel,
} from '../ui/LabPrimitives';
import { ArrowRight } from 'lucide-react';

interface Module07ContractsProps {
  orders: ContractOrder[];
  onAdvanceStage: (id: string) => void;
}

const STAGE_ORDER: OrderStage[] = [
  '合同生效',
  '备料生产',
  '物流在途',
  '到货质检',
  '入库结算',
];

export const Module07Contracts: React.FC<Module07ContractsProps> = ({
  orders,
  onAdvanceStage,
}) => {
  const [typeFilter, setTypeFilter] = useState<string>('全部');
  const [otdFilter, setOtdFilter] = useState<string>('全部');

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const m1 = typeFilter === '全部' || o.contractType === typeFilter;
      const m2 = otdFilter === '全部' || o.otdStatus === otdFilter;
      return m1 && m2;
    });
  }, [orders, typeFilter, otdFilter]);

  const stats = useMemo(() => {
    const totalAmountWan =
      orders.reduce((s, o) => s + o.quantity * o.unitPrice, 0) / 10000;
    const deliveredQty = orders.reduce((s, o) => s + o.deliveredQty, 0);
    const totalQty = orders.reduce((s, o) => s + o.quantity, 0) || 1;
    const fulfillmentRate = (deliveredQty / totalQty) * 100;
    const onTimeCount = orders.filter((o) => o.otdStatus === '准时').length;
    const otdRate = (onTimeCount / (orders.length || 1)) * 100;
    const completedOrders = orders.filter((o) => o.stage === '入库结算').length;
    return { totalAmountWan, fulfillmentRate, otdRate, completedOrders };
  }, [orders]);

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '在执行合同订单总额',
            value: `¥${stats.totalAmountWan.toFixed(1)}`,
            unit: '万元',
            deltaText: `共 ${orders.length} 份活跃采购执行单`,
          },
          {
            label: '累计数量交付进度',
            value: `${stats.fulfillmentRate.toFixed(1)}%`,
            deltaText: `已闭环入库结算 ${stats.completedOrders} 单`,
            tone: 'teal',
          },
          {
            label: '订单准时交付率 (OTD)',
            value: `${stats.otdRate.toFixed(1)}%`,
            deltaText: '含物流在途与质检预警监控',
            tone: stats.otdRate >= 80 ? 'teal' : 'amber',
          },
          {
            label: '年度框架返利达成平均',
            value: `${Math.round(
              (orders.reduce((s, o) => s + o.executedAmount / (o.rebateTargetAmount || 1), 0) /
                (orders.length || 1)) *
                100
            )}%`,
            deltaText: '达标100%后自动触发年度阶梯返利',
          },
        ]}
      />

      {/* Slicers */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <SegmentedSlicer
          label="合同协议类型"
          value={typeFilter}
          onChange={setTypeFilter}
          options={[
            { value: '全部', label: '全部合同' },
            { value: '年度框架协议', label: '年度框架协议' },
            { value: 'VMI寄售协议', label: 'VMI寄售协议' },
            { value: '单次采购合同', label: '单次采购合同' },
          ]}
        />
        <SegmentedSlicer
          label="履约状态"
          value={otdFilter}
          onChange={setOtdFilter}
          options={[
            { value: '全部', label: '全部状态' },
            { value: '准时', label: '准时' },
            { value: '预警', label: '预警' },
            { value: '延误', label: '延误' },
          ]}
        />
      </div>

      {/* Stage Distribution Strip */}
      <SectionPanel
        title="采购订单执行闭环节点分布"
        subtitle="实时统计各履约节点积压订单数量，识别入库与质检瓶颈"
      >
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {STAGE_ORDER.map((stage, idx) => {
            const count = orders.filter((o) => o.stage === stage).length;
            const pct = Math.round((count / (orders.length || 1)) * 100);
            return (
              <div
                key={stage}
                className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/70"
              >
                <div className="text-[11px] text-slate-400 font-mono-tabular">
                  阶段 0{idx + 1}
                </div>
                <div className="text-xs font-semibold text-slate-800 mt-1">
                  {stage}
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-lg font-semibold text-[#0F766E] font-mono-tabular">
                    {count} 单
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono-tabular">
                    {pct}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </SectionPanel>

      {/* Contract & Order Ledger */}
      <SectionPanel
        title="采购合同与 PO 履约台账"
        subtitle="点击“推进节点”模拟工厂发货、到货质检与财务入库结算闭环"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-3 pr-3 font-medium">合同 / PO 单号</th>
                <th className="py-3 px-2 font-medium">供应商与协议类型</th>
                <th className="py-3 px-2 font-medium text-right">订单总额</th>
                <th className="py-3 px-3 font-medium">履约进度条</th>
                <th className="py-3 px-2 font-medium text-right">框架返利达成</th>
                <th className="py-3 px-2 font-medium text-right">状态</th>
                <th className="py-3 pl-3 font-medium text-right">闭环操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((ord) => {
                const amountWan = (ord.quantity * ord.unitPrice) / 10000;
                const stageIdx = STAGE_ORDER.indexOf(ord.stage);
                const stagePct = ((stageIdx + 1) / STAGE_ORDER.length) * 100;
                const rebatePct = Math.min(
                  100,
                  Math.round(
                    (ord.executedAmount / (ord.rebateTargetAmount || 1)) * 100
                  )
                );
                const isDone = ord.stage === '入库结算';
                return (
                  <tr key={ord.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 pr-3">
                      <div className="font-mono-tabular font-semibold text-slate-900">
                        {ord.poNo}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-tabular">
                        {ord.contractNo} · 交期 {ord.dueDate}
                      </div>
                    </td>
                    <td className="py-3.5 px-2">
                      <div className="font-medium text-slate-800">
                        {ord.supplierName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {ord.contractType} · {ord.category}
                      </div>
                    </td>
                    <td className="py-3.5 px-2 text-right font-mono-tabular">
                      <div className="font-semibold text-slate-900">
                        ¥{amountWan.toFixed(1)}万
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {ord.deliveredQty.toLocaleString()}/{ord.quantity.toLocaleString()}件
                      </div>
                    </td>
                    <td className="py-3.5 px-3 min-w-[160px]">
                      <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                        <span>{ord.stage}</span>
                        <span className="font-mono-tabular">{Math.round(stagePct)}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isDone ? 'bg-[#0F766E]' : 'bg-[#1D4ED8]'
                          }`}
                          style={{ width: `${stagePct}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-2 text-right font-mono-tabular text-slate-700">
                      {rebatePct}%
                    </td>
                    <td className="py-3.5 px-2 text-right">
                      <StatusLabel
                        tone={
                          ord.otdStatus === '准时'
                            ? 'nominal'
                            : ord.otdStatus === '预警'
                            ? 'warning'
                            : 'danger'
                        }
                        text={ord.otdStatus}
                      />
                    </td>
                    <td className="py-3.5 pl-3 text-right">
                      <button
                        type="button"
                        disabled={isDone}
                        onClick={() => onAdvanceStage(ord.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                          isDone
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : 'bg-white border border-slate-200 text-slate-700 hover:border-[#0F766E] hover:text-[#0F766E] cursor-pointer'
                        }`}
                      >
                        <span>{isDone ? '已闭环' : '推进节点'}</span>
                        {!isDone && <ArrowRight className="w-3 h-3" />}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionPanel>
    </div>
  );
};
