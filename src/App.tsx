import React, { useState, useEffect } from 'react';
import {
  ModuleId,
  EoqParams,
  DemandPlanItem,
  SupplierRecord,
  OnboardingStatus,
  RfqQuote,
  SupplierPerformance,
  ContractOrder,
  OrderStage,
  RiskItem,
} from './types/procurement';
import {
  MODULE_NAV_ITEMS,
  DEFAULT_EOQ_PARAMS,
  INITIAL_DEMAND_PLANS,
  INITIAL_SUPPLIERS,
  INITIAL_RFQ_QUOTES,
  INITIAL_PERFORMANCE_RECORDS,
  INITIAL_CONTRACT_ORDERS,
  INITIAL_RISK_ITEMS,
  KNOWLEDGE_NODES,
} from './data/procurementData';
import { Module01Algebra } from './components/modules/Module01Algebra';
import { Module02Cases } from './components/modules/Module02Cases';
import { Module03DemandPlan } from './components/modules/Module03DemandPlan';
import { Module04Sourcing } from './components/modules/Module04Sourcing';
import { Module05RfqBidding } from './components/modules/Module05RfqBidding';
import { Module06Performance } from './components/modules/Module06Performance';
import { Module07Contracts } from './components/modules/Module07Contracts';
import { Module08SpendTco } from './components/modules/Module08SpendTco';
import { Module09RiskQuality } from './components/modules/Module09RiskQuality';
import { Module10PythonAi } from './components/modules/Module10PythonAi';
import { Module11Knowledge } from './components/modules/Module11Knowledge';
import {
  Calculator,
  Briefcase,
  ClipboardList,
  UserCheck,
  Scale,
  Award,
  FileText,
  PieChart,
  ShieldAlert,
  Cpu,
  BookOpen,
  Menu,
  X,
  RotateCcw,
} from 'lucide-react';

const STORAGE_KEY = 'procurement_lab_state_v1';

const MODULE_ICONS: Record<ModuleId, React.ComponentType<{ className?: string }>> = {
  '01': Calculator,
  '02': Briefcase,
  '03': ClipboardList,
  '04': UserCheck,
  '05': Scale,
  '06': Award,
  '07': FileText,
  '08': PieChart,
  '09': ShieldAlert,
  '10': Cpu,
  '11': BookOpen,
};

const GROUPS: ('基础建模' | '寻源计划' | '履约风控' | '智能学习')[] = [
  '基础建模',
  '寻源计划',
  '履约风控',
  '智能学习',
];

const ORDER_STAGES: OrderStage[] = [
  '合同生效',
  '备料生产',
  '物流在途',
  '到货质检',
  '入库结算',
];

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>('01');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [eoqParams, setEoqParams] = useState<EoqParams>(DEFAULT_EOQ_PARAMS);
  const [activeCaseLabel, setActiveCaseLabel] = useState<string | undefined>(undefined);
  const [demandPlans, setDemandPlans] = useState<DemandPlanItem[]>(INITIAL_DEMAND_PLANS);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>(INITIAL_SUPPLIERS);
  const [rfqQuotes, setRfqQuotes] = useState<RfqQuote[]>(INITIAL_RFQ_QUOTES);
  const [perfRecords, setPerfRecords] = useState<SupplierPerformance[]>(
    INITIAL_PERFORMANCE_RECORDS
  );
  const [contractOrders, setContractOrders] = useState<ContractOrder[]>(
    INITIAL_CONTRACT_ORDERS
  );
  const [risks, setRisks] = useState<RiskItem[]>(INITIAL_RISK_ITEMS);
  const [masteredIds, setMasteredIds] = useState<string[]>(['kn-1']);
  const [awardedNotice, setAwardedNotice] = useState<string | null>(null);

  // Restore saved lab progress across all modules
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.activeModule) setActiveModule(parsed.activeModule);
        if (parsed.eoqParams) setEoqParams(parsed.eoqParams);
        if (typeof parsed.activeCaseLabel === 'string') {
          setActiveCaseLabel(parsed.activeCaseLabel);
        }
        if (Array.isArray(parsed.demandPlans)) setDemandPlans(parsed.demandPlans);
        if (Array.isArray(parsed.suppliers)) setSuppliers(parsed.suppliers);
        if (Array.isArray(parsed.rfqQuotes)) setRfqQuotes(parsed.rfqQuotes);
        if (Array.isArray(parsed.perfRecords)) setPerfRecords(parsed.perfRecords);
        if (Array.isArray(parsed.contractOrders)) setContractOrders(parsed.contractOrders);
        if (Array.isArray(parsed.risks)) setRisks(parsed.risks);
        if (Array.isArray(parsed.masteredIds)) setMasteredIds(parsed.masteredIds);
      }
    } catch {
      // ignore invalid cache
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          activeModule,
          eoqParams,
          activeCaseLabel,
          demandPlans,
          suppliers,
          rfqQuotes,
          perfRecords,
          contractOrders,
          risks,
          masteredIds,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [
    activeModule,
    eoqParams,
    activeCaseLabel,
    demandPlans,
    suppliers,
    rfqQuotes,
    perfRecords,
    contractOrders,
    risks,
    masteredIds,
  ]);

  const currentMeta =
    MODULE_NAV_ITEMS.find((m) => m.id === activeModule) ?? MODULE_NAV_ITEMS[0];

  const handleResetAll = () => {
    setEoqParams(DEFAULT_EOQ_PARAMS);
    setActiveCaseLabel(undefined);
    setDemandPlans(INITIAL_DEMAND_PLANS);
    setSuppliers(INITIAL_SUPPLIERS);
    setRfqQuotes(INITIAL_RFQ_QUOTES);
    setPerfRecords(INITIAL_PERFORMANCE_RECORDS);
    setContractOrders(INITIAL_CONTRACT_ORDERS);
    setRisks(INITIAL_RISK_ITEMS);
    setAwardedNotice(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  const handleApplyCase = (preset: EoqParams, label: string) => {
    setEoqParams(preset);
    setActiveCaseLabel(label);
    setActiveModule('01');
  };

  const handleAddDemandPlan = (item: DemandPlanItem) => {
    setDemandPlans((prev) => [item, ...prev]);
  };

  const handleUpdateDemandPlan = (id: string, patch: Partial<DemandPlanItem>) => {
    setDemandPlans((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  };

  const handleChangeSupplierStatus = (id: string, nextStatus: OnboardingStatus) => {
    setSuppliers((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: nextStatus } : s))
    );
  };

  const handleNegotiateRound = (id: string) => {
    setRfqQuotes((prev) =>
      prev.map((q) =>
        q.id === id
          ? {
              ...q,
              unitPrice: Math.round(q.unitPrice * 0.97 * 10) / 10,
              negotiatedRound: q.negotiatedRound + 1,
            }
          : q
      )
    );
  };

  const handleAwardContract = (
    quote: RfqQuote,
    orderQty: number,
    effectivePrice: number
  ) => {
    const newOrder: ContractOrder = {
      id: `ord-${Date.now()}`,
      contractNo: `CT-2026-0${Math.floor(300 + Math.random() * 600)}`,
      poNo: `PO-2612-${Math.floor(1000 + Math.random() * 8999)}`,
      supplierName: quote.supplierName,
      category: '核心电子',
      contractType: orderQty >= 2000 ? '年度框架协议' : '单次采购合同',
      quantity: orderQty,
      unitPrice: Math.round(effectivePrice * 10) / 10,
      deliveredQty: 0,
      stage: '合同生效',
      dueDate: '2026-12-28',
      otdStatus: '准时',
      rebateTargetAmount: Math.round(orderQty * effectivePrice * 1.4),
      executedAmount: Math.round(orderQty * effectivePrice),
    };
    setContractOrders((prev) => [newOrder, ...prev]);
    setAwardedNotice(
      `已定标「${quote.supplierName}」，生成采购单 ${newOrder.poNo}（${orderQty.toLocaleString()} 件，折后单价 ¥${newOrder.unitPrice}），已同步至模块 07 合同台账。`
    );
  };

  const handleUpdatePerfScore = (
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
  ) => {
    setPerfRecords((prev) =>
      prev.map((r) => (r.supplierId === supplierId ? { ...r, ...patch } : r))
    );
  };

  const handleAdvanceOrderStage = (id: string) => {
    setContractOrders((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const idx = ORDER_STAGES.indexOf(o.stage);
        if (idx < 0 || idx >= ORDER_STAGES.length - 1) return o;
        const nextStage = ORDER_STAGES[idx + 1];
        const ratio = (idx + 2) / ORDER_STAGES.length;
        return {
          ...o,
          stage: nextStage,
          deliveredQty:
            nextStage === '入库结算'
              ? o.quantity
              : Math.min(o.quantity, Math.round(o.quantity * ratio)),
          otdStatus: nextStage === '入库结算' ? '准时' : o.otdStatus,
        };
      })
    );
  };

  const handleToggleRiskStatus = (id: string, nextStatus: RiskItem['status']) => {
    setRisks((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r))
    );
  };

  const handleToggleMastered = (id: string) => {
    setMasteredIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectModule = (id: ModuleId) => {
    setActiveModule(id);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F6F8FA] text-[#0F172A]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/25 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[272px] shrink-0 bg-white border-r border-slate-200/90 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-slate-900 tracking-tight">
              供应链采购实验室
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              建模 · 寻源 · 履约 · 智能决策
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-800 rounded-md"
            aria-label="关闭导航"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {GROUPS.map((group) => {
            const items = MODULE_NAV_ITEMS.filter((m) => m.group === group);
            return (
              <div key={group} className="space-y-1">
                <div className="px-2.5 pb-1 text-[11px] font-semibold text-slate-400 tracking-wide">
                  {group}
                </div>
                {items.map((item) => {
                  const Icon = MODULE_ICONS[item.id];
                  const active = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectModule(item.id)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-xs rounded-lg transition-colors text-left cursor-pointer ${
                        active
                          ? 'bg-[#0F766E]/10 text-[#0F766E] font-semibold'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-[#0F766E]' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{item.title}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="px-4 py-3.5 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
          <span>全流程 11 模块闭环</span>
          <span className="font-mono-tabular text-[#0F766E] font-medium">
            {masteredIds.length}/{KNOWLEDGE_NODES.length} 掌握
          </span>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean 3-Zone Top Bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200/80 px-5 lg:px-8 py-3.5 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg"
              aria-label="打开左侧导航"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
              <span className="hidden sm:inline whitespace-nowrap">
                供应链采购WebApp实验室
              </span>
              <span className="hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="text-slate-900 font-semibold truncate">
                {currentMeta.title}
              </span>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-5 text-xs font-medium text-slate-600">
            {(
              [
                { id: '01', label: '代数建模' },
                { id: '05', label: 'RFQ比价' },
                { id: '08', label: 'TCO支出' },
                { id: '10', label: 'Python与AI' },
              ] as { id: ModuleId; label: string }[]
            ).map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => selectModule(link.id)}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeModule === link.id
                    ? 'text-[#0F766E] underline underline-offset-4'
                    : 'hover:text-slate-900'
                }`}
              >
                {link.label}
              </button>
            ))}
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              重置实验数据
            </button>
          </div>
        </header>

        {/* Active Module Workspace */}
        <main className="flex-1 px-5 lg:px-8 py-6 max-w-[1360px] w-full mx-auto space-y-6">
          {/* Module Heading */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-xl lg:text-2xl font-bold text-slate-900 tracking-tight">
                {currentMeta.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          {/* Module Views */}
          {activeModule === '01' && (
            <Module01Algebra
              eoqParams={eoqParams}
              onChangeParams={setEoqParams}
              onResetParams={() => {
                setEoqParams(DEFAULT_EOQ_PARAMS);
                setActiveCaseLabel(undefined);
              }}
              activeCaseLabel={activeCaseLabel}
            />
          )}
          {activeModule === '02' && (
            <Module02Cases onApplyCaseToLab={handleApplyCase} />
          )}
          {activeModule === '03' && (
            <Module03DemandPlan
              plans={demandPlans}
              onAddPlan={handleAddDemandPlan}
              onUpdatePlan={handleUpdateDemandPlan}
            />
          )}
          {activeModule === '04' && (
            <Module04Sourcing
              suppliers={suppliers}
              onChangeStatus={handleChangeSupplierStatus}
            />
          )}
          {activeModule === '05' && (
            <Module05RfqBidding
              quotes={rfqQuotes}
              onNegotiateRound={handleNegotiateRound}
              onAwardContract={handleAwardContract}
              awardedNotice={awardedNotice}
            />
          )}
          {activeModule === '06' && (
            <Module06Performance
              records={perfRecords}
              onUpdateScore={handleUpdatePerfScore}
            />
          )}
          {activeModule === '07' && (
            <Module07Contracts
              orders={contractOrders}
              onAdvanceStage={handleAdvanceOrderStage}
            />
          )}
          {activeModule === '08' && <Module08SpendTco />}
          {activeModule === '09' && (
            <Module09RiskQuality
              risks={risks}
              onToggleRiskStatus={handleToggleRiskStatus}
            />
          )}
          {activeModule === '10' && (
            <Module10PythonAi
              eoqParams={eoqParams}
              quotes={rfqQuotes}
              risks={risks}
              onNavigateModule={selectModule}
            />
          )}
          {activeModule === '11' && (
            <Module11Knowledge
              masteredIds={masteredIds}
              onToggleMastered={handleToggleMastered}
              onNavigateModule={selectModule}
            />
          )}
        </main>
      </div>
    </div>
  );
}
