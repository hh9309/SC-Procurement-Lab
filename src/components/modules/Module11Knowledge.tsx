import React, { useState, useMemo } from 'react';
import { INDUSTRY_CASES, KNOWLEDGE_NODES } from '../../data/procurementData';
import {
  CASE_RAW_DATASETS,
  buildCaseEoqMetrics,
  buildCaseReportSections,
  generateCaseRawCsv,
  generateCaseRawJson,
  generateCaseReportMarkdown,
  generateCaseReportHtml,
  ReportSection,
} from '../../data/caseReportsData';
import { IndustryCase, ModuleId } from '../../types/procurement';
import {
  MetricStrip,
  SectionPanel,
  SegmentedSlicer,
} from '../ui/LabPrimitives';
import {
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Maximize2,
  X,
  Copy,
  Check,
} from 'lucide-react';

interface Module11KnowledgeProps {
  masteredIds: string[];
  onToggleMastered: (id: string) => void;
  onNavigateModule: (id: ModuleId) => void;
}

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const Module11Knowledge: React.FC<Module11KnowledgeProps> = ({
  masteredIds,
  onToggleMastered,
  onNavigateModule,
}) => {
  // Six-Case Slicer, Raw Data & 7-Section Report State
  const [selectedCaseId, setSelectedCaseId] = useState<string>(INDUSTRY_CASES[0].id);
  const [previewTab, setPreviewTab] = useState<'report' | 'raw'>('report');
  const [activeSectionId, setActiveSectionId] = useState<string>('all');
  const [fullPreviewOpen, setFullPreviewOpen] = useState<boolean>(false);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);

  // Compact Knowledge Guidance State
  const [catFilter, setCatFilter] = useState<string>('全部');
  const [activeNodeId, setActiveNodeId] = useState<string>(KNOWLEDGE_NODES[0].id);

  const activeCase: IndustryCase = useMemo(
    () => INDUSTRY_CASES.find((c) => c.id === selectedCaseId) ?? INDUSTRY_CASES[0],
    [selectedCaseId]
  );

  const rawRows = useMemo(
    () => CASE_RAW_DATASETS[activeCase.id] ?? [],
    [activeCase.id]
  );

  const eoqMetrics = useMemo(() => buildCaseEoqMetrics(activeCase), [activeCase]);

  const reportSections = useMemo(
    () => buildCaseReportSections(activeCase, rawRows),
    [activeCase, rawRows]
  );

  const visibleSections = useMemo(() => {
    if (activeSectionId === 'all') return reportSections;
    return reportSections.filter((s) => s.id === activeSectionId);
  }, [activeSectionId, reportSections]);

  const filteredNodes = useMemo(() => {
    if (catFilter === '全部') return KNOWLEDGE_NODES;
    return KNOWLEDGE_NODES.filter((n) => n.category === catFilter);
  }, [catFilter]);

  const activeNode =
    filteredNodes.find((n) => n.id === activeNodeId) ??
    filteredNodes[0] ??
    KNOWLEDGE_NODES[0];

  const masteredPct = Math.round(
    (masteredIds.length / KNOWLEDGE_NODES.length) * 100
  );

  const handleDownloadCsv = () => {
    const csv = generateCaseRawCsv(activeCase, rawRows);
    triggerFileDownload(
      `${activeCase.industry}_原始采购数据_${activeCase.id}.csv`,
      csv,
      'text/csv;charset=utf-8;'
    );
  };

  const handleDownloadJson = () => {
    const json = generateCaseRawJson(activeCase, rawRows);
    triggerFileDownload(
      `${activeCase.industry}_原始数据与模型参数_${activeCase.id}.json`,
      json,
      'application/json;charset=utf-8;'
    );
  };

  const handleDownloadAllCasesJson = () => {
    const bundle = INDUSTRY_CASES.map((c) =>
      JSON.parse(generateCaseRawJson(c, CASE_RAW_DATASETS[c.id] ?? []))
    );
    triggerFileDownload(
      '六大行业采购案例_全量原始数据集.json',
      JSON.stringify({ exportedAt: new Date().toISOString(), cases: bundle }, null, 2),
      'application/json;charset=utf-8;'
    );
  };

  const handleDownloadReportMd = () => {
    const md = generateCaseReportMarkdown(activeCase, reportSections);
    triggerFileDownload(
      `${activeCase.industry}_采购诊断分析报告.md`,
      md,
      'text/markdown;charset=utf-8;'
    );
  };

  const handleDownloadReportHtml = () => {
    const html = generateCaseReportHtml(activeCase, reportSections);
    triggerFileDownload(
      `${activeCase.industry}_采购诊断分析报告_打印版.html`,
      html,
      'text/html;charset=utf-8;'
    );
  };

  const handleCopyReport = async () => {
    try {
      const md = generateCaseReportMarkdown(activeCase, reportSections);
      await navigator.clipboard.writeText(md);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '当前案例切片',
            value: activeCase.industry,
            deltaText: `${activeCase.kraljicCategory} · 含 ${rawRows.length} 组原始物料明细`,
            tone: 'teal',
          },
          {
            label: '案例理论 EOQ / ROP',
            value: `${eoqMetrics.eoqQty.toLocaleString()}`,
            unit: '件',
            deltaText: `再订货点 ROP ${eoqMetrics.reorderPoint.toLocaleString()} 件`,
          },
          {
            label: '专题诊断报告结构',
            value: `${reportSections.length}`,
            unit: '个核心部分',
            deltaText: '支持在线预览及 Markdown / HTML 导出',
          },
          {
            label: '知识导引掌握进度',
            value: `${masteredPct}%`,
            deltaText: `已掌握 ${masteredIds.length} / ${KNOWLEDGE_NODES.length} 个闭环专题`,
            tone: masteredPct >= 75 ? 'teal' : 'default',
          },
        ]}
      />

      {/* Part 1: Six-Case Slicer + Raw Data Download & Report Export Bar */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <SegmentedSlicer
          label="六大行业案例切片"
          value={selectedCaseId}
          onChange={(id) => {
            setSelectedCaseId(id);
            setActiveSectionId('all');
          }}
          options={INDUSTRY_CASES.map((c) => ({
            value: c.id,
            label: c.industry,
          }))}
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#0F766E]" />
            下载原始数据 (CSV)
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#0F766E]" />
            下载原始数据 (JSON)
          </button>
          <button
            type="button"
            onClick={handleDownloadReportMd}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            导出报告 (Markdown)
          </button>
          <button
            type="button"
            onClick={handleDownloadReportHtml}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F766E] bg-[#0F766E]/8 hover:bg-[#0F766E]/15 border border-[#0F766E]/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            导出打印版报告 (HTML)
          </button>
        </div>
      </div>

      {/* Part 2: Case Report Preview & Raw Data Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Case Brief + 7-Section Directory + Bulk Export */}
        <SectionPanel
          title={`${activeCase.industry}案例档案与章节目录`}
          subtitle={activeCase.companyProfile}
          className="lg:col-span-4"
        >
          <div className="space-y-5">
            <div className="text-xs text-slate-600 leading-relaxed pb-4 border-b border-slate-100 space-y-2">
              <div className="font-semibold text-slate-900">{activeCase.title}</div>
              <div className="text-slate-500">
                {activeCase.kraljicCategory} · 风险坐标 {activeCase.kraljicX} / 利润影响 {activeCase.kraljicY}
              </div>
              <div className="text-[#0F766E] font-medium">
                实证成效：{activeCase.kpiOutcome}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-800 mb-2">
                <span>报告章节结构（共 {reportSections.length} 部分）</span>
                {activeSectionId !== 'all' && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSectionId('all');
                      setPreviewTab('report');
                    }}
                    className="text-[11px] font-medium text-[#0F766E] hover:underline cursor-pointer"
                  >
                    显示全部章节
                  </button>
                )}
              </div>

              {reportSections.map((sec, idx) => {
                const isSelected = activeSectionId === sec.id && previewTab === 'report';
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      setPreviewTab('report');
                      setActiveSectionId((prev) => (prev === sec.id ? 'all' : sec.id));
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-[#0F766E]/8 border-[#0F766E] text-[#0F766E] font-semibold'
                        : 'bg-white border-slate-200/75 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="truncate">
                      <span className="font-mono-tabular text-slate-400 mr-1.5">
                        0{idx + 1}
                      </span>
                      {sec.title}
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {sec.indexLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleDownloadAllCasesJson}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#0F766E]" />
                打包下载全部六案例原始数据 (JSON)
              </button>
            </div>
          </div>
        </SectionPanel>

        {/* Right: Report Preview Canvas & Raw Data Table */}
        <SectionPanel
          title={
            previewTab === 'report'
              ? `${activeCase.industry} · 诊断报告在线预览`
              : `${activeCase.industry} · 原始采购台账明细`
          }
          subtitle={
            previewTab === 'report'
              ? `当前展示 ${visibleSections.length} / ${reportSections.length} 个报告部分，支持全屏预览或导出交付文档`
              : `包含 ${rawRows.length} 项代表性物料/服务采购原始记录，可直接导出 CSV 或 JSON`
          }
          className="lg:col-span-8"
          rightSlot={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPreviewTab('report')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    previewTab === 'report'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  报告预览
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('raw')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    previewTab === 'raw'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileSpreadsheet className="w-3 h-3" />
                  原始数据表
                </button>
              </div>
              <button
                type="button"
                onClick={handleCopyReport}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {copiedReport ? (
                  <Check className="w-3.5 h-3.5 text-[#0F766E]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedReport ? '已复制全文' : '复制报告'}
              </button>
              <button
                type="button"
                onClick={() => setFullPreviewOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0F766E] bg-[#0F766E]/8 hover:bg-[#0F766E]/15 border border-[#0F766E]/25 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                全屏预览
              </button>
            </div>
          }
        >
          {previewTab === 'report' ? (
            <div className="space-y-6 max-h-[680px] overflow-y-auto pr-1">
              <ReportDocumentBody
                activeCase={activeCase}
                sections={visibleSections}
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-lg">
                  <div className="text-slate-500">年需求总量 D</div>
                  <div className="font-mono-tabular font-semibold text-slate-900 mt-1">
                    {activeCase.presetEoq.annualDemand.toLocaleString()} 件
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-lg">
                  <div className="text-slate-500">基准单价 / 订货费</div>
                  <div className="font-mono-tabular font-semibold text-slate-900 mt-1">
                    ¥{activeCase.presetEoq.unitPrice} / ¥{activeCase.presetEoq.orderCost}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-lg">
                  <div className="text-slate-500">持有率 / 提前期</div>
                  <div className="font-mono-tabular font-semibold text-slate-900 mt-1">
                    {activeCase.presetEoq.holdingRate}% / {activeCase.presetEoq.leadTimeDays}天
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-lg">
                  <div className="text-slate-500">理论 EOQ / 安全库存</div>
                  <div className="font-mono-tabular font-semibold text-[#0F766E] mt-1">
                    {eoqMetrics.eoqQty.toLocaleString()} / {eoqMetrics.safetyStock.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500">
                      <th className="py-2.5 px-3 font-medium whitespace-nowrap">物料编码</th>
                      <th className="py-2.5 px-3 font-medium whitespace-nowrap">物料名称与规格</th>
                      <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">年采购量</th>
                      <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">单价</th>
                      <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">提前期</th>
                      <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">OTD</th>
                      <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">PPM</th>
                      <th className="py-2.5 px-3 font-medium whitespace-nowrap">主供方与账期</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rawRows.map((r) => (
                      <tr key={r.skuCode} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-mono-tabular font-medium text-slate-800 whitespace-nowrap">
                          {r.skuCode}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-slate-900">{r.materialName}</div>
                          <div className="text-[11px] text-slate-400">{r.spec}</div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-800 whitespace-nowrap">
                          {r.annualQty.toLocaleString()} {r.unit}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-900 font-semibold whitespace-nowrap">
                          ¥{r.unitPrice}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600 whitespace-nowrap">
                          {r.leadTimeDays}天
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-[#0F766E] whitespace-nowrap">
                          {r.otdPct.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700 whitespace-nowrap">
                          {r.defectPpm}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="text-slate-800 whitespace-nowrap">{r.supplierName}</div>
                          <div className="text-[11px] text-slate-400">{r.paymentTerms}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </SectionPanel>
      </div>

      {/* Part 3: Concise Closed-Loop Knowledge Guidance */}
      <SectionPanel
        title="采购全生命周期知识导引"
        subtitle="梳理核心理论模型、数学表达式与跨模块实操跳转，构建系统化采购决策知识体系"
        rightSlot={
          <SegmentedSlicer
            value={catFilter}
            onChange={(v) => {
              setCatFilter(v);
              const match = KNOWLEDGE_NODES.find(
                (n) => v === '全部' || n.category === v
              );
              if (match) setActiveNodeId(match.id);
            }}
            options={[
              { value: '全部', label: '全周期', count: KNOWLEDGE_NODES.length },
              { value: '理论基石', label: '理论基石' },
              { value: '寻源招标', label: '寻源招标' },
              { value: '履约风控', label: '履约风控' },
              { value: '数智决策', label: '数智决策' },
            ]}
          />
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            {filteredNodes.map((node) => {
              const isSelected = node.id === activeNode.id;
              const isMastered = masteredIds.includes(node.id);
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setActiveNodeId(node.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                    isSelected
                      ? 'bg-[#0F766E]/6 border-[#0F766E]'
                      : 'bg-white border-slate-200/80 hover:border-slate-300'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-400 font-mono-tabular">
                      阶段 0{node.stageOrder} · {node.category} · 模块 {node.linkedModule}
                    </div>
                    <div className="text-xs font-semibold text-slate-900 mt-0.5 truncate">
                      {node.title}
                    </div>
                  </div>
                  {isMastered ? (
                    <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 border border-slate-200/80 rounded-xl p-5 bg-slate-50/50 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-200/70">
              <div>
                <div className="text-[11px] text-slate-500">
                  {activeNode.category} · 联动实验模块 {activeNode.linkedModule}
                </div>
                <h4 className="text-sm font-semibold text-slate-900 mt-0.5">
                  {activeNode.title}
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleMastered(activeNode.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    masteredIds.includes(activeNode.id)
                      ? 'bg-[#0F766E]/10 text-[#0F766E] border-[#0F766E]/30'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {masteredIds.includes(activeNode.id) ? '已掌握' : '标记掌握'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateModule(activeNode.linkedModule)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>前往模块 {activeNode.linkedModule}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {activeNode.coreConcept}
            </p>

            <div className="px-3.5 py-2.5 bg-white border border-slate-200/80 rounded-lg font-mono-tabular text-xs text-[#0F766E] font-medium">
              {activeNode.formulaOrFramework}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <div className="font-semibold text-slate-800">实操要点</div>
                <ul className="space-y-1 text-slate-600 list-disc pl-4 leading-relaxed">
                  {activeNode.keyTakeaways.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1.5">
                <div className="font-semibold text-[#B45309]">决策误区提醒</div>
                <p className="text-slate-600 leading-relaxed">
                  {activeNode.commonPitfall}
                </p>
              </div>
            </div>
          </div>
        </div>
      </SectionPanel>

      {/* Full-Screen Report Preview Modal */}
      {fullPreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 sm:p-6">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {activeCase.industry}采购诊断与决策分析报告 · 全文预览
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeCase.companyProfile} · 共 {reportSections.length} 个完整章节
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadReportMd}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  导出 Markdown
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReportHtml}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  导出 HTML 打印版
                </button>
                <button
                  type="button"
                  onClick={() => setFullPreviewOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                  aria-label="关闭全屏预览"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-[#F8FAFC]">
              <div className="bg-white border border-slate-200/80 rounded-xl p-6 sm:p-8">
                <ReportDocumentBody
                  activeCase={activeCase}
                  sections={reportSections}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const ReportDocumentBody: React.FC<{
  activeCase: IndustryCase;
  sections: ReportSection[];
}> = ({ activeCase, sections }) => {
  return (
    <div className="space-y-6">
      {/* Document Header */}
      <div className="pb-4 border-b border-slate-200">
        <div className="text-[11px] font-medium text-[#0F766E]">
          供应链采购WebApp实验室 · 行业专题诊断报告
        </div>
        <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-1">
          {activeCase.industry}采购诊断与决策分析报告：{activeCase.title}
        </h3>
        <div className="text-xs text-slate-500 mt-1.5">
          {activeCase.companyProfile} · Kraljic 定位：{activeCase.kraljicCategory}
        </div>
      </div>

      {/* Report Sections */}
      <div className="divide-y divide-slate-100">
        {sections.map((sec) => (
          <section key={sec.id} className="py-5 first:pt-0 last:pb-0 space-y-3">
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-semibold text-[#0F766E] whitespace-nowrap">
                {sec.indexLabel}
              </span>
              <h4 className="text-sm font-semibold text-slate-900">
                {sec.title}
              </h4>
            </div>

            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {sec.lead}
            </p>

            {sec.metrics && sec.metrics.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {sec.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="p-3 bg-slate-50 border border-slate-200/70 rounded-lg"
                  >
                    <div className="text-[11px] text-slate-500">{m.label}</div>
                    <div className="text-xs font-semibold text-slate-900 font-mono-tabular mt-1">
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {sec.table && (
              <div className="overflow-x-auto border border-slate-200/80 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500">
                      {sec.table.headers.map((h) => (
                        <th key={h} className="py-2 px-3 font-medium whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono-tabular">
                    {sec.table.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50/70">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`py-2 px-3 whitespace-nowrap ${
                              cIdx === 0 ? 'font-medium text-slate-900' : 'text-slate-700'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4 leading-relaxed">
              {sec.bullets.map((b, idx) => (
                <li key={idx}>{b}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
};
