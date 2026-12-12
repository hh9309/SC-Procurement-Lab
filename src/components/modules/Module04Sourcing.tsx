import React, { useState, useMemo } from 'react';
import { SupplierRecord, OnboardingStatus } from '../../types/procurement';
import {
  MetricStrip,
  SectionPanel,
  SegmentedSlicer,
  LabeledSlider,
  StatusLabel,
} from '../ui/LabPrimitives';
import { Search } from 'lucide-react';

interface Module04SourcingProps {
  suppliers: SupplierRecord[];
  onChangeStatus: (id: string, nextStatus: OnboardingStatus) => void;
}

export const Module04Sourcing: React.FC<Module04SourcingProps> = ({
  suppliers,
  onChangeStatus,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('全部');
  const [regionFilter, setRegionFilter] = useState<string>('全部');
  const [minEsg, setMinEsg] = useState<number>(60);
  const [minFin, setMinFin] = useState<number>(65);
  const [isoOnly, setIsoOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string>(suppliers[0]?.id ?? '');

  const filtered = useMemo(() => {
    return suppliers.filter((s) => {
      if (statusFilter !== '全部' && s.status !== statusFilter) return false;
      if (regionFilter !== '全部' && s.region !== regionFilter) return false;
      if (s.esgScore < minEsg || s.financialHealth < minFin) return false;
      if (isoOnly && !s.isoCertified) return false;
      if (
        searchQuery.trim() &&
        !s.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) &&
        !s.category.includes(searchQuery.trim())
      ) {
        return false;
      }
      return true;
    });
  }, [suppliers, statusFilter, regionFilter, minEsg, minFin, isoOnly, searchQuery]);

  const activeSupplier =
    filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? suppliers[0];

  const funnelStats = useMemo(() => {
    const total = suppliers.length;
    const qualified = suppliers.filter((s) => s.status === '合格名录').length;
    const auditing = suppliers.filter((s) => s.status === '现场审核中').length;
    const candidate = suppliers.filter((s) => s.status === '初筛候选').length;
    const watchlist = suppliers.filter((s) => s.status === '观察整改').length;
    const avgOtd =
      suppliers.reduce((sum, s) => sum + s.onTimeRate, 0) / (total || 1);
    return { total, qualified, auditing, candidate, watchlist, avgOtd };
  }, [suppliers]);

  const statusTone = (status: OnboardingStatus) => {
    switch (status) {
      case '合格名录':
        return 'nominal';
      case '现场审核中':
        return 'pending';
      case '初筛候选':
        return 'warning';
      case '观察整改':
        return 'danger';
    }
  };

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '寻源资源池总量',
            value: `${funnelStats.total}`,
            unit: '家',
            deltaText: `当前筛选命中 ${filtered.length} 家供应商`,
          },
          {
            label: '合格供应商名录 (AVL)',
            value: `${funnelStats.qualified}`,
            unit: '家',
            deltaText: `准入转化率 ${Math.round((funnelStats.qualified / funnelStats.total) * 100)}%`,
            tone: 'teal',
          },
          {
            label: '现场审核与初筛池',
            value: `${funnelStats.auditing + funnelStats.candidate}`,
            unit: '家',
            deltaText: `现场审核 ${funnelStats.auditing} 家 · 初筛 ${funnelStats.candidate} 家`,
          },
          {
            label: '资源池平均准时交付率',
            value: `${funnelStats.avgOtd.toFixed(1)}%`,
            deltaText: `观察整改名单 ${funnelStats.watchlist} 家`,
            tone: funnelStats.watchlist > 0 ? 'amber' : 'teal',
          },
        ]}
      />

      {/* Slicer Panel */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <SegmentedSlicer
            label="准入状态切片"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: '全部', label: '全部', count: funnelStats.total },
              { value: '合格名录', label: '合格名录', count: funnelStats.qualified },
              { value: '现场审核中', label: '现场审核中', count: funnelStats.auditing },
              { value: '初筛候选', label: '初筛候选', count: funnelStats.candidate },
              { value: '观察整改', label: '观察整改', count: funnelStats.watchlist },
            ]}
          />
          <SegmentedSlicer
            label="区域分布"
            value={regionFilter}
            onChange={setRegionFilter}
            options={[
              { value: '全部', label: '全部区域' },
              { value: '华东', label: '华东' },
              { value: '华南', label: '华南' },
              { value: '华北', label: '华北' },
              { value: '西南', label: '西南' },
              { value: '海外', label: '海外' },
            ]}
          />
        </div>

        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-4 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="按供应商名称或品类检索..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>
          <div className="md:col-span-3">
            <LabeledSlider
              label="ESG 合规最低分"
              value={minEsg}
              min={50}
              max={95}
              step={1}
              unit="分"
              onChange={setMinEsg}
            />
          </div>
          <div className="md:col-span-3">
            <LabeledSlider
              label="财务健康度门槛"
              value={minFin}
              min={50}
              max={95}
              step={1}
              unit="分"
              onChange={setMinFin}
            />
          </div>
          <div className="md:col-span-2 flex justify-end">
            <button
              type="button"
              onClick={() => setIsoOnly((v) => !v)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                isoOnly
                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {isoOnly ? '仅看 ISO 认证 ✓' : '要求 ISO 认证'}
            </button>
          </div>
        </div>
      </div>

      {/* Funnel + Table & Review Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <SectionPanel
            title="供应商准入漏斗与资源分布"
            subtitle="从市场初筛到合格名录的阶段转化情况"
          >
            <div className="space-y-2.5">
              {[
                { label: '寻源市场资源池总计', count: funnelStats.total, color: 'bg-slate-400' },
                {
                  label: '通过合规门槛（ISO + ESG达标）',
                  count: suppliers.filter((s) => s.isoCertified && s.esgScore >= 75).length,
                  color: 'bg-[#1D4ED8]',
                },
                {
                  label: '进入现场审核及合格名录',
                  count: funnelStats.qualified + funnelStats.auditing,
                  color: 'bg-[#0D9488]',
                },
                {
                  label: '正式纳入合格供应商名录 (AVL)',
                  count: funnelStats.qualified,
                  color: 'bg-[#0F766E]',
                },
              ].map((step) => (
                <div key={step.label} className="flex items-center gap-3 text-xs">
                  <span className="w-48 text-slate-600 shrink-0">{step.label}</span>
                  <div className="flex-1 h-5 bg-slate-100 rounded-md overflow-hidden">
                    <div
                      className={`h-full ${step.color} rounded-md transition-all duration-300`}
                      style={{
                        width: `${Math.max(8, (step.count / (funnelStats.total || 1)) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="w-12 text-right font-mono-tabular font-semibold text-slate-800">
                    {step.count} 家
                  </span>
                </div>
              ))}
            </div>
          </SectionPanel>

          <SectionPanel
            title="供应商资源库名录"
            subtitle="点击任意行在右侧查看详细资质档案并执行准入审批流转"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-3 pr-3 font-medium">供应商名称</th>
                    <th className="py-3 px-2 font-medium">区域 · 品类</th>
                    <th className="py-3 px-2 font-medium text-right">ESG</th>
                    <th className="py-3 px-2 font-medium text-right">财务分</th>
                    <th className="py-3 px-2 font-medium text-right">准时率</th>
                    <th className="py-3 pl-2 font-medium text-right">准入状态</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        当前筛选阈值下无匹配供应商，请适当放宽筛选滑块条件。
                      </td>
                    </tr>
                  ) : (
                    filtered.map((s) => {
                      const isSel = s.id === activeSupplier?.id;
                      return (
                        <tr
                          key={s.id}
                          onClick={() => setSelectedId(s.id)}
                          className={`cursor-pointer transition-colors ${
                            isSel ? 'bg-[#0F766E]/6' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-3 pr-3">
                            <div className="font-medium text-slate-900">{s.name}</div>
                            <div className="text-[11px] text-slate-400">
                              {s.kraljic}品项 · {s.isoCertified ? 'ISO 9001已认证' : '未提供ISO证书'}
                            </div>
                          </td>
                          <td className="py-3 px-2 text-slate-600">
                            {s.region} · {s.category}
                          </td>
                          <td className="py-3 px-2 text-right font-mono-tabular text-slate-700">
                            {s.esgScore}
                          </td>
                          <td className="py-3 px-2 text-right font-mono-tabular text-slate-700">
                            {s.financialHealth}
                          </td>
                          <td className="py-3 px-2 text-right font-mono-tabular text-slate-700">
                            {s.onTimeRate}%
                          </td>
                          <td className="py-3 pl-2 text-right">
                            <StatusLabel tone={statusTone(s.status)} text={s.status} />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </SectionPanel>
        </div>

        {/* Right: Qualification Audit Drawer */}
        <SectionPanel
          title="供应商资质审查与准入决策"
          subtitle="核验合规指标并动态调整供应商准入阶段"
          className="lg:col-span-4"
        >
          {activeSupplier ? (
            <div className="space-y-5">
              <div>
                <div className="text-xs text-slate-500">
                  {activeSupplier.region} · {activeSupplier.category} · {activeSupplier.kraljic}类
                </div>
                <h4 className="text-base font-semibold text-slate-900 mt-1">
                  {activeSupplier.name}
                </h4>
                <div className="mt-2">
                  <StatusLabel
                    tone={statusTone(activeSupplier.status)}
                    text={`当前阶段：${activeSupplier.status}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/70">
                  <div className="text-slate-500">注册资本</div>
                  <div className="font-mono-tabular font-semibold text-slate-900 mt-1">
                    {activeSupplier.registeredCapitalWan.toLocaleString()} 万元
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/70">
                  <div className="text-slate-500">年可用产能</div>
                  <div className="font-mono-tabular font-semibold text-slate-900 mt-1">
                    {activeSupplier.annualCapacityUnits.toLocaleString()} 件
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/70">
                  <div className="text-slate-500">产能利用率</div>
                  <div className="font-mono-tabular font-semibold text-slate-900 mt-1">
                    {activeSupplier.capacityUtilization}%
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/70">
                  <div className="text-slate-500">历史缺陷率</div>
                  <div className="font-mono-tabular font-semibold text-slate-900 mt-1">
                    {activeSupplier.defectPpm} PPM
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="text-xs font-medium text-slate-700">
                  准入审批流转操作
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      '初筛候选',
                      '现场审核中',
                      '合格名录',
                      '观察整改',
                    ] as OnboardingStatus[]
                  ).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onChangeStatus(activeSupplier.id, st)}
                      className={`py-2 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        activeSupplier.status === st
                          ? 'bg-[#0F766E] text-white border-[#0F766E]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </SectionPanel>
      </div>
    </div>
  );
};
