import { IndustryCase } from '../types/procurement';

export interface CaseRawMaterialRow {
  skuCode: string;
  materialName: string;
  spec: string;
  annualQty: number;
  unit: string;
  unitPrice: number;
  leadTimeDays: number;
  supplierName: string;
  defectPpm: number;
  otdPct: number;
  paymentTerms: string;
}

export interface CaseEoqComputed {
  eoqQty: number;
  ordersPerYear: number;
  holdingCostPerUnit: number;
  annualOrderingCost: number;
  annualHoldingCost: number;
  annualPurchaseSpend: number;
  safetyStock: number;
  reorderPoint: number;
}

export interface ReportSection {
  id: string;
  indexLabel: string;
  title: string;
  lead: string;
  bullets: string[];
  metrics?: { label: string; value: string }[];
  table?: {
    headers: string[];
    rows: string[][];
  };
}

export const CASE_RAW_DATASETS: Record<string, CaseRawMaterialRow[]> = {
  'case-mfg': [
    {
      skuCode: 'MFG-SP-01',
      materialName: '五轴高速电主轴总成',
      spec: 'HSK-A63 / 24000rpm',
      annualQty: 2400,
      unit: '台',
      unitPrice: 2860,
      leadTimeDays: 42,
      supplierName: '华东精机传动（主供）',
      defectPpm: 22,
      otdPct: 96.8,
      paymentTerms: '月结60天',
    },
    {
      skuCode: 'MFG-BR-02',
      materialName: '混合陶瓷角接触球轴承',
      spec: 'P4级 / 7014C-HQ1',
      annualQty: 4800,
      unit: '套',
      unitPrice: 640,
      leadTimeDays: 28,
      supplierName: '北辰重工精机（二供）',
      defectPpm: 35,
      otdPct: 94.2,
      paymentTerms: '月结60天',
    },
    {
      skuCode: 'MFG-SV-03',
      materialName: '绝对值编码器伺服电机',
      spec: '23-bit / 4.5kW',
      annualQty: 3200,
      unit: '台',
      unitPrice: 1120,
      leadTimeDays: 25,
      supplierName: '德瑞传感技术（上海）',
      defectPpm: 16,
      otdPct: 98.1,
      paymentTerms: '月结90天',
    },
    {
      skuCode: 'MFG-GD-04',
      materialName: '重型滚柱直线导轨副',
      spec: 'RGH45 / 3000mm',
      annualQty: 1600,
      unit: '根',
      unitPrice: 780,
      leadTimeDays: 18,
      supplierName: '精工恒达精密制造',
      defectPpm: 40,
      otdPct: 95.5,
      paymentTerms: '月结60天',
    },
  ],
  'case-retail': [
    {
      skuCode: 'RTL-FR-01',
      materialName: '冷链直采精品车厘子/浆果',
      spec: 'JJ级 / 5kg冷链标准箱',
      annualQty: 26000,
      unit: '箱',
      unitPrice: 148,
      leadTimeDays: 2,
      supplierName: '绿源生鲜基地直供',
      defectPpm: 320,
      otdPct: 98.4,
      paymentTerms: 'T+15滚动结算',
    },
    {
      skuCode: 'RTL-DY-02',
      materialName: '巴氏杀菌低温鲜牛乳',
      spec: '950mL*12箱 / 2-6℃',
      annualQty: 34000,
      unit: '箱',
      unitPrice: 72,
      leadTimeDays: 1,
      supplierName: '华东乳业冷链中心',
      defectPpm: 110,
      otdPct: 99.2,
      paymentTerms: '月结30天',
    },
    {
      skuCode: 'RTL-FM-03',
      materialName: '商超自营高周转食用油组合',
      spec: '5L*4桶标准托盘',
      annualQty: 14000,
      unit: '箱',
      unitPrice: 186,
      leadTimeDays: 4,
      supplierName: '中粮区域统采DC',
      defectPpm: 65,
      otdPct: 97.6,
      paymentTerms: '月结45天',
    },
    {
      skuCode: 'RTL-PK-04',
      materialName: '可降解生鲜气调保鲜盒',
      spec: 'PET/EVOH 高阻隔',
      annualQty: 12000,
      unit: '箱',
      unitPrice: 44,
      leadTimeDays: 5,
      supplierName: '天成新材料包装',
      defectPpm: 95,
      otdPct: 96.1,
      paymentTerms: '月结60天',
    },
  ],
  'case-auto': [
    {
      skuCode: 'AUT-HV-01',
      materialName: '800V高压平台三电主线束总成',
      spec: '50mm²屏蔽硅胶铜缆',
      annualQty: 18000,
      unit: '套',
      unitPrice: 760,
      leadTimeDays: 14,
      supplierName: '星联汽车电子（苏州）',
      defectPpm: 14,
      otdPct: 98.9,
      paymentTerms: '月结90天',
    },
    {
      skuCode: 'AUT-AL-02',
      materialName: 'VAVE轻量化铝代铜充电线束',
      spec: '超声波焊接端子',
      annualQty: 15000,
      unit: '套',
      unitPrice: 430,
      leadTimeDays: 12,
      supplierName: '华芯微电子线束事业部',
      defectPpm: 19,
      otdPct: 97.5,
      paymentTerms: '月结90天',
    },
    {
      skuCode: 'AUT-CN-03',
      materialName: '车规IP68高压互锁连接器',
      spec: 'IATF 16949 / 镀银触点',
      annualQty: 9000,
      unit: '套',
      unitPrice: 315,
      leadTimeDays: 18,
      supplierName: '德瑞传感技术（上海）',
      defectPpm: 11,
      otdPct: 99.1,
      paymentTerms: '月结90天',
    },
    {
      skuCode: 'AUT-TH-04',
      materialName: '电池包NTC温度采样线排',
      spec: 'FPC柔性电路集成',
      annualQty: 6000,
      unit: '套',
      unitPrice: 285,
      leadTimeDays: 11,
      supplierName: '锐捷精密模塑（宁波）',
      defectPpm: 25,
      otdPct: 96.4,
      paymentTerms: '月结60天',
    },
  ],
  'case-pharma': [
    {
      skuCode: 'PHM-VL-01',
      materialName: '中性硼硅管制无菌西林瓶',
      spec: '2mL USP Type I / 免洗免灭菌',
      annualQty: 8000,
      unit: '盒',
      unitPrice: 340,
      leadTimeDays: 24,
      supplierName: '康泰药用玻璃（GMP认证）',
      defectPpm: 8,
      otdPct: 99.3,
      paymentTerms: '月结60天',
    },
    {
      skuCode: 'PHM-PC-02',
      materialName: '2-8℃相变蓄冷保温周转箱',
      spec: 'VIP真空隔热 / 96h温控',
      annualQty: 3200,
      unit: '套',
      unitPrice: 520,
      leadTimeDays: 18,
      supplierName: '医用级高阻隔冷链中心',
      defectPpm: 12,
      otdPct: 98.6,
      paymentTerms: '月结60天',
    },
    {
      skuCode: 'PHM-EX-03',
      materialName: '注射级海藻糖与表面活性剂辅料',
      spec: 'FDA DMF备案 / 批次溯源',
      annualQty: 4200,
      unit: '瓶',
      unitPrice: 265,
      leadTimeDays: 21,
      supplierName: '瑞安生物制剂辅料',
      defectPpm: 5,
      otdPct: 99.5,
      paymentTerms: '月结45天',
    },
    {
      skuCode: 'PHM-FL-04',
      materialName: '0.22μm除菌级囊式过滤器',
      spec: 'PES双层膜 / 完整性测试',
      annualQty: 2600,
      unit: '支',
      unitPrice: 195,
      leadTimeDays: 19,
      supplierName: '赛诺膜分离技术',
      defectPpm: 10,
      otdPct: 97.9,
      paymentTerms: '月结60天',
    },
  ],
  'case-ecom': [
    {
      skuCode: 'ECM-AP-01',
      materialName: '爆款智能桌面空气循环扇',
      spec: '直流无刷 / 基础锁单+30%期权',
      annualQty: 38000,
      unit: '台',
      unitPrice: 108,
      leadTimeDays: 7,
      supplierName: '顺德智造柔性工厂',
      defectPpm: 140,
      otdPct: 97.8,
      paymentTerms: '预付20%+货到30天',
    },
    {
      skuCode: 'ECM-HM-02',
      materialName: '网红抗菌针织四件套礼盒',
      spec: '60支长绒棉 / 7天快反补单',
      annualQty: 32000,
      unit: '套',
      unitPrice: 118,
      leadTimeDays: 6,
      supplierName: '南通云织家纺产业带',
      defectPpm: 185,
      otdPct: 98.5,
      paymentTerms: '货到月结30天',
    },
    {
      skuCode: 'ECM-CF-03',
      materialName: '便携意式浓缩胶囊咖啡机',
      spec: '大促弹性备货款',
      annualQty: 22000,
      unit: '台',
      unitPrice: 92,
      leadTimeDays: 8,
      supplierName: '慈溪小家电协同联盟',
      defectPpm: 160,
      otdPct: 96.9,
      paymentTerms: '月结45天',
    },
    {
      skuCode: 'ECM-BX-04',
      materialName: '电商抗压自锁飞机盒耗材',
      spec: 'E瓦楞三层覆膜定制',
      annualQty: 18000,
      unit: '捆',
      unitPrice: 46,
      leadTimeDays: 3,
      supplierName: '天成新材料包装',
      defectPpm: 90,
      otdPct: 99.4,
      paymentTerms: '月结60天',
    },
  ],
  'case-crossborder': [
    {
      skuCode: 'XBD-IC-01',
      materialName: '车规级32位MCU微控制器',
      spec: 'QFP100 / 新加坡保税仓备货',
      annualQty: 11000,
      unit: '片',
      unitPrice: 310,
      leadTimeDays: 38,
      supplierName: '泰克半导体分销（新加坡）',
      defectPpm: 28,
      otdPct: 91.2,
      paymentTerms: 'L/C 30天美元结算',
    },
    {
      skuCode: 'XBD-PM-02',
      materialName: '高压隔离栅极驱动芯片',
      spec: 'SOP-16 / CIF上海口岸',
      annualQty: 9500,
      unit: '片',
      unitPrice: 245,
      leadTimeDays: 32,
      supplierName: '马来西亚槟城封测分销',
      defectPpm: 34,
      otdPct: 92.8,
      paymentTerms: 'T/T 45天远期锁汇',
    },
    {
      skuCode: 'XBD-ML-03',
      materialName: '高容车规贴片MLCC电容包',
      spec: '1210 X7R 10uF / 空运应急备线',
      annualQty: 7500,
      unit: '盘',
      unitPrice: 290,
      leadTimeDays: 18,
      supplierName: '越南北宁电子保税中心',
      defectPpm: 20,
      otdPct: 95.4,
      paymentTerms: '月结60天',
    },
    {
      skuCode: 'XBD-LN-04',
      materialName: '东南亚海空联运干线清关包',
      spec: '40HQ整柜+保税中转',
      annualQty: 4000,
      unit: '票',
      unitPrice: 280,
      leadTimeDays: 35,
      supplierName: '宏远国际供应链物流',
      defectPpm: 45,
      otdPct: 90.6,
      paymentTerms: '月结30天',
    },
  ],
};

export function buildCaseEoqMetrics(c: IndustryCase): CaseEoqComputed {
  const { annualDemand, orderCost, unitPrice, holdingRate, leadTimeDays, dailyStdDev, serviceLevelZ } =
    c.presetEoq;
  const holdingCostPerUnit = Math.max(0.01, (unitPrice * holdingRate) / 100);
  const eoqQty = Math.round(Math.sqrt((2 * annualDemand * orderCost) / holdingCostPerUnit));
  const ordersPerYear = annualDemand / Math.max(1, eoqQty);
  const annualOrderingCost = ordersPerYear * orderCost;
  const annualHoldingCost = (eoqQty / 2) * holdingCostPerUnit;
  const annualPurchaseSpend = annualDemand * unitPrice;
  const safetyStock = Math.round(serviceLevelZ * dailyStdDev * Math.sqrt(leadTimeDays));
  const avgDailyDemand = annualDemand / 365;
  const reorderPoint = Math.round(avgDailyDemand * leadTimeDays + safetyStock);

  return {
    eoqQty,
    ordersPerYear,
    holdingCostPerUnit,
    annualOrderingCost,
    annualHoldingCost,
    annualPurchaseSpend,
    safetyStock,
    reorderPoint,
  };
}

export function buildCaseReportSections(
  c: IndustryCase,
  rawRows: CaseRawMaterialRow[]
): ReportSection[] {
  const eoq = buildCaseEoqMetrics(c);
  const avgBenchmark = {
    costEfficiency: 81,
    leadTimeAgility: 77,
    qualityCompliance: 89,
    supplyResilience: 80,
    digitalMaturity: 86,
  };
  const avgOtd =
    rawRows.reduce((s, r) => s + r.otdPct, 0) / Math.max(1, rawRows.length);
  const avgPpm =
    rawRows.reduce((s, r) => s + r.defectPpm, 0) / Math.max(1, rawRows.length);
  const rawTotalSpendWan =
    rawRows.reduce((s, r) => s + r.annualQty * r.unitPrice, 0) / 10000;

  return [
    {
      id: 'sec-1',
      indexLabel: '第一部分',
      title: '案例背景与 Kraljic 战略定位',
      lead: `${c.industry}场景聚焦「${c.title}」，企业主体为 ${c.companyProfile}。`,
      metrics: [
        { label: '所属行业', value: c.industry },
        { label: 'Kraljic 品类象限', value: c.kraljicCategory },
        { label: '供应风险坐标 (X)', value: `${c.kraljicX} / 100` },
        { label: '利润影响坐标 (Y)', value: `${c.kraljicY} / 100` },
      ],
      bullets: [
        `战略象限研判：该品类在 Kraljic 矩阵中位于「${c.kraljicCategory}」（风险度 ${c.kraljicX}、财务影响 ${c.kraljicY}），决定了采购组织不能采用单一低价竞标策略，需匹配对应的合同与库存制度。`,
        `样本物料覆盖：本案例原始台账归集 ${rawRows.length} 类核心物料/服务，年度合同口径金额合计 ¥${rawTotalSpendWan.toFixed(1)} 万元。`,
      ],
    },
    {
      id: 'sec-2',
      indexLabel: '第二部分',
      title: '核心业务痛点与供应风险识别',
      lead: c.challenge,
      metrics: [
        { label: '样本平均准时交付 (OTD)', value: `${avgOtd.toFixed(1)}%` },
        { label: '样本平均不良率 (PPM)', value: `${avgPpm.toFixed(0)} PPM` },
        { label: '基准采购提前期', value: `${c.presetEoq.leadTimeDays} 天` },
        { label: '需求日波动标准差 σ', value: `${c.presetEoq.dailyStdDev} 件/日` },
      ],
      bullets: [
        `核心瓶颈诊断：${c.challenge}`,
        `波动传导机制：在 ${c.presetEoq.leadTimeDays} 天采购提前期内，日均需求波动（σ=${c.presetEoq.dailyStdDev}）叠加履约不确定性，要求采购方在服务水平（Z=${c.presetEoq.serviceLevelZ}）与库存资金占用间建立精确量化防线。`,
      ],
    },
    {
      id: 'sec-3',
      indexLabel: '第三部分',
      title: '采购代数建模与 EOQ / ROP 量化测算',
      lead: `基于模块 01 采购代数框架，对 ${c.industry} 预设参数进行最优订货批量与再订货点求解。`,
      metrics: [
        { label: '经济订货批量 Q*', value: `${eoq.eoqQty.toLocaleString()} 件` },
        { label: '年度最优订货频次', value: `${eoq.ordersPerYear.toFixed(1)} 次/年` },
        { label: '安全库存水位 SS', value: `${eoq.safetyStock.toLocaleString()} 件` },
        { label: '再订货点 ROP', value: `${eoq.reorderPoint.toLocaleString()} 件` },
      ],
      bullets: [
        `全年货款基准支出：年需求 ${c.presetEoq.annualDemand.toLocaleString()} 件 × 基准单价 ¥${c.presetEoq.unitPrice} = ¥${(eoq.annualPurchaseSpend / 10000).toFixed(2)} 万元。`,
        `平衡点成本校验：当单次批量取 Q* = ${eoq.eoqQty.toLocaleString()} 件时，年订货成本（¥${(eoq.annualOrderingCost / 10000).toFixed(2)} 万）与年持有成本（¥${(eoq.annualHoldingCost / 10000).toFixed(2)} 万）达到理论平衡最优解。`,
      ],
    },
    {
      id: 'sec-4',
      indexLabel: '第四部分',
      title: 'TCO 总拥有成本拆解与降本杠杆',
      lead: `穿透显性出厂单价，从物料、物流关务、库存持有与合规风险四个维度解析 ${c.industry} 成本结构。`,
      metrics: [
        { label: '物料本体占比', value: `${c.costStructure.material}%` },
        { label: '物流与关务占比', value: `${c.costStructure.logistics}%` },
        { label: '库存资金持有占比', value: `${c.costStructure.inventory}%` },
        { label: '合规与风险准备占比', value: `${c.costStructure.complianceAndRisk}%` },
      ],
      bullets: [
        `成本重心识别：物料本体占比 ${c.costStructure.material}%，非物料隐性/履约成本合计占比 ${100 - c.costStructure.material}%（其中物流 ${c.costStructure.logistics}%、库存 ${c.costStructure.inventory}%、合规风控 ${c.costStructure.complianceAndRisk}%）。`,
        `优先降本抓手：${
          c.costStructure.logistics >= 15
            ? '物流与关务占比较高，应重点推进港口直清、保税仓分拨与干线整柜拼载降本。'
            : c.costStructure.complianceAndRisk >= 15
            ? '合规与质量保障占比较突出，应通过预认证二供与过程自动化抽检压缩质量失效隐性成本。'
            : c.costStructure.inventory >= 15
            ? '库存持有占比偏高，应通过 VMI 寄售、短周期快反与滚动预测释放流动资金。'
            : '物料直接采购占比居首，应聚焦标杆核价（Should-Cost）、阶梯返利与 VAVE 联合技术降本。'
        }`,
      ],
    },
    {
      id: 'sec-5',
      indexLabel: '第五部分',
      title: '五维采购能力评估与行业基准对标',
      lead: '对照全行业综合基准线（成本 81 / 交期 77 / 质量 89 / 韧性 80 / 数字化 86），识别能力长板与短板。',
      table: {
        headers: ['能力维度', '本案例得分', '行业基准线', '基准差值', '评价结论'],
        rows: [
          [
            '成本效率',
            `${c.radarScores.costEfficiency}`,
            `${avgBenchmark.costEfficiency}`,
            `${c.radarScores.costEfficiency - avgBenchmark.costEfficiency >= 0 ? '+' : ''}${c.radarScores.costEfficiency - avgBenchmark.costEfficiency}`,
            c.radarScores.costEfficiency >= avgBenchmark.costEfficiency ? '优于基准' : '需强化议价与TCO优化',
          ],
          [
            '交期敏捷',
            `${c.radarScores.leadTimeAgility}`,
            `${avgBenchmark.leadTimeAgility}`,
            `${c.radarScores.leadTimeAgility - avgBenchmark.leadTimeAgility >= 0 ? '+' : ''}${c.radarScores.leadTimeAgility - avgBenchmark.leadTimeAgility}`,
            c.radarScores.leadTimeAgility >= avgBenchmark.leadTimeAgility ? '响应敏捷' : '长周期预警需缓冲',
          ],
          [
            '质量合规',
            `${c.radarScores.qualityCompliance}`,
            `${avgBenchmark.qualityCompliance}`,
            `${c.radarScores.qualityCompliance - avgBenchmark.qualityCompliance >= 0 ? '+' : ''}${c.radarScores.qualityCompliance - avgBenchmark.qualityCompliance}`,
            c.radarScores.qualityCompliance >= avgBenchmark.qualityCompliance ? '品控领先' : '加强IQC抽检管控',
          ],
          [
            '供应韧性',
            `${c.radarScores.supplyResilience}`,
            `${avgBenchmark.supplyResilience}`,
            `${c.radarScores.supplyResilience - avgBenchmark.supplyResilience >= 0 ? '+' : ''}${c.radarScores.supplyResilience - avgBenchmark.supplyResilience}`,
            c.radarScores.supplyResilience >= avgBenchmark.supplyResilience ? '抗断供较强' : '需补齐备选二供',
          ],
          [
            '数字化水平',
            `${c.radarScores.digitalMaturity}`,
            `${avgBenchmark.digitalMaturity}`,
            `${c.radarScores.digitalMaturity - avgBenchmark.digitalMaturity >= 0 ? '+' : ''}${c.radarScores.digitalMaturity - avgBenchmark.digitalMaturity}`,
            c.radarScores.digitalMaturity >= avgBenchmark.digitalMaturity ? '数智协同成熟' : '推进SRM电子看板',
          ],
        ],
      },
      bullets: [
        `综合竞争态势：本案例在「质量合规 (${c.radarScores.qualityCompliance})」与「数字化 (${c.radarScores.digitalMaturity})」等维度形成差异化优势，为后续深化寻源谈判提供支撑。`,
      ],
    },
    {
      id: 'sec-6',
      indexLabel: '第六部分',
      title: '寻源治理策略、实证成效与执行路线图',
      lead: `实证治理结果：${c.kpiOutcome}`,
      bullets: [
        `核心寻源策略：${c.strategy}`,
        `短期执行（1–30天）：将上述 EOQ（${eoq.eoqQty.toLocaleString()} 件）与安全库存（${eoq.safetyStock.toLocaleString()} 件）参数同步至模块 01 与模块 03 MRP 计划，核查在途 PO 风险。`,
        `中期优化（1–3个月）：在模块 05 组织核心物料多轮 RFQ 比价，按「价格+交期+质量+账期」复合权重重新分配主辅供应商配额。`,
        `长期治理（3–12个月）：联动模块 06 QCDST 季度考核与模块 10 蒙特卡洛尾部风险仿真，建立可复制的 ${c.industry} 采购标准化沙盘。`,
      ],
    },
    {
      id: 'sec-7',
      indexLabel: '第七部分',
      title: '核心物料与供应商原始台账摘要',
      lead: `以下摘录 ${c.industry} 案例原始业务台账中的 ${rawRows.length} 项代表性采购明细，完整记录可通过页面上方 CSV / JSON 按钮下载。`,
      table: {
        headers: ['物料编码', '物料名称', '年采购量', '含税单价', '提前期', '准时率', '缺陷PPM', '主供方'],
        rows: rawRows.map((r) => [
          r.skuCode,
          r.materialName,
          `${r.annualQty.toLocaleString()} ${r.unit}`,
          `¥${r.unitPrice}`,
          `${r.leadTimeDays}天`,
          `${r.otdPct.toFixed(1)}%`,
          `${r.defectPpm}`,
          r.supplierName,
        ]),
      },
      bullets: [
        `原始数据口径说明：以上台账包含 SKU 规格、年需求量、合同单价、提前期、质检 PPM、OTD 准时交付率及账期条款，可直接用于 Excel 透视或 Python 运筹建模。`,
      ],
    },
  ];
}

function escapeCsvCell(val: string | number): string {
  const s = String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function generateCaseRawCsv(
  c: IndustryCase,
  rawRows: CaseRawMaterialRow[]
): string {
  const eoq = buildCaseEoqMetrics(c);
  const lines: string[] = [
    '# 供应链采购WebApp实验室 - 行业案例原始采购数据明细',
    `案例ID,${escapeCsvCell(c.id)},行业,${escapeCsvCell(c.industry)},Kraljic象限,${escapeCsvCell(c.kraljicCategory)}`,
    `案例标题,${escapeCsvCell(c.title)},企业画像,${escapeCsvCell(c.companyProfile)}`,
    `预设EOQ参数,年需求=${c.presetEoq.annualDemand},订货费=${c.presetEoq.orderCost},基准单价=${c.presetEoq.unitPrice},持有率=${c.presetEoq.holdingRate}%,提前期=${c.presetEoq.leadTimeDays}天,理论EOQ=${eoq.eoqQty},ROP=${eoq.reorderPoint}`,
    '',
    '物料编码,物料名称,规格型号,年采购数量,单位,采购单价(元),采购提前期(天),主供供应商,来料不良率(PPM),准时交付率(%),结算账期',
    ...rawRows.map((r) =>
      [
        r.skuCode,
        r.materialName,
        r.spec,
        r.annualQty,
        r.unit,
        r.unitPrice,
        r.leadTimeDays,
        r.supplierName,
        r.defectPpm,
        r.otdPct,
        r.paymentTerms,
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];
  return '\uFEFF' + lines.join('\r\n');
}

export function generateCaseRawJson(
  c: IndustryCase,
  rawRows: CaseRawMaterialRow[]
): string {
  const eoq = buildCaseEoqMetrics(c);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      source: '供应链采购WebApp实验室',
      caseMetadata: {
        id: c.id,
        industry: c.industry,
        title: c.title,
        companyProfile: c.companyProfile,
        kraljicCategory: c.kraljicCategory,
        kraljicCoordinates: { riskX: c.kraljicX, profitImpactY: c.kraljicY },
        challenge: c.challenge,
        strategy: c.strategy,
        kpiOutcome: c.kpiOutcome,
      },
      presetEoqParams: c.presetEoq,
      computedAlgebraicMetrics: eoq,
      radarScores: c.radarScores,
      costStructurePct: c.costStructure,
      rawProcurementRecords: rawRows,
    },
    null,
    2
  );
}

export function generateCaseReportMarkdown(
  c: IndustryCase,
  sections: ReportSection[]
): string {
  const lines: string[] = [
    `# ${c.industry}采购诊断与决策分析报告：${c.title}`,
    '',
    `> 企业画像：${c.companyProfile}  `,
    `> 战略定位：${c.kraljicCategory}（供应风险 ${c.kraljicX} / 利润影响 ${c.kraljicY}）  `,
    `> 生成来源：供应链采购WebApp实验室`,
    '',
    '---',
    '',
  ];

  for (const sec of sections) {
    lines.push(`## ${sec.indexLabel} · ${sec.title}`);
    lines.push('');
    lines.push(sec.lead);
    lines.push('');
    if (sec.metrics && sec.metrics.length > 0) {
      lines.push('| 核心指标 | 测算数值 |');
      lines.push('| :--- | :--- |');
      for (const m of sec.metrics) {
        lines.push(`| ${m.label} | **${m.value}** |`);
      }
      lines.push('');
    }
    if (sec.table) {
      lines.push(`| ${sec.table.headers.join(' | ')} |`);
      lines.push(`| ${sec.table.headers.map(() => ':---').join(' | ')} |`);
      for (const row of sec.table.rows) {
        lines.push(`| ${row.join(' | ')} |`);
      }
      lines.push('');
    }
    for (const b of sec.bullets) {
      lines.push(`- ${b}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

export function generateCaseReportHtml(
  c: IndustryCase,
  sections: ReportSection[]
): string {
  const bodyHtml = sections
    .map((sec) => {
      const metricsHtml = sec.metrics
        ? `<div class="metrics">${sec.metrics
            .map(
              (m) =>
                `<div class="metric-box"><div class="m-label">${m.label}</div><div class="m-val">${m.value}</div></div>`
            )
            .join('')}</div>`
        : '';

      const tableHtml = sec.table
        ? `<table><thead><tr>${sec.table.headers
            .map((h) => `<th>${h}</th>`)
            .join('')}</tr></thead><tbody>${sec.table.rows
            .map(
              (r) =>
                `<tr>${r.map((cell) => `<td>${cell}</td>`).join('')}</tr>`
            )
            .join('')}</tbody></table>`
        : '';

      const bulletsHtml = `<ul>${sec.bullets
        .map((b) => `<li>${b}</li>`)
        .join('')}</ul>`;

      return `<section>
        <h2><span>${sec.indexLabel}</span> ${sec.title}</h2>
        <p class="lead">${sec.lead}</p>
        ${metricsHtml}
        ${tableHtml}
        ${bulletsHtml}
      </section>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>${c.industry}采购诊断与决策分析报告</title>
<style>
  body { font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; color: #0f172a; max-width: 900px; margin: 36px auto; padding: 0 24px; line-height: 1.65; background: #fff; }
  header { border-bottom: 2px solid #0f766e; padding-bottom: 16px; margin-bottom: 28px; }
  .kicker { font-size: 12px; color: #0f766e; font-weight: 600; }
  h1 { font-size: 22px; margin: 6px 0 8px; }
  .meta { font-size: 13px; color: #475569; }
  section { margin-bottom: 28px; padding-bottom: 20px; border-bottom: 1px solid #e2e8f0; }
  h2 { font-size: 16px; margin: 0 0 8px; color: #0f172a; }
  h2 span { color: #0f766e; margin-right: 6px; }
  .lead { font-size: 14px; color: #334155; margin: 0 0 12px; }
  .metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin: 12px 0; }
  .metric-box { border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 12px; background: #f8fafc; }
  .m-label { font-size: 11px; color: #64748b; }
  .m-val { font-size: 14px; font-weight: 600; color: #0f172a; margin-top: 2px; font-variant-numeric: tabular-nums; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 12px; }
  th, td { border: 1px solid #e2e8f0; padding: 7px 10px; text-align: left; font-variant-numeric: tabular-nums; }
  th { background: #f8fafc; color: #475569; font-weight: 600; }
  ul { margin: 10px 0 0; padding-left: 18px; font-size: 13px; color: #334155; }
  li { margin-bottom: 6px; }
</style>
</head>
<body>
  <header>
    <div class="kicker">供应链采购WebApp实验室 · 专题诊断报告</div>
    <h1>${c.industry}采购诊断与决策分析报告：${c.title}</h1>
    <div class="meta">${c.companyProfile} · Kraljic 象限：${c.kraljicCategory}</div>
  </header>
  ${bodyHtml}
</body>
</html>`;
}
