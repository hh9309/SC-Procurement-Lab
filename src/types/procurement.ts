export type ModuleId =
  | '01'
  | '02'
  | '03'
  | '04'
  | '05'
  | '06'
  | '07'
  | '08'
  | '09'
  | '10'
  | '11';

export interface ModuleNavItem {
  id: ModuleId;
  code: string;
  title: string;
  shortTitle: string;
  group: '基础建模' | '寻源计划' | '履约风控' | '智能学习';
  subtitle: string;
}

export interface EoqParams {
  annualDemand: number; // D: 件/年
  orderCost: number; // S: 元/次
  unitPrice: number; // P: 元/件
  holdingRate: number; // h: %/年
  leadTimeDays: number; // L: 天
  dailyStdDev: number; // sigma_d: 件/天
  serviceLevelZ: number; // Z值 (1.28=90%, 1.65=95%, 2.33=99%)
  budgetCap: number; // 单次采购预算约束 (万元)
}

export interface IndustryCase {
  id: string;
  industry: '制造业' | '零售业' | '汽车' | '医药' | '电子商务' | '跨境采购';
  title: string;
  companyProfile: string;
  kraljicCategory: '战略品项' | '杠杆品项' | '瓶颈品项' | '常规品项';
  kraljicX: number; // 供应风险 0-100
  kraljicY: number; // 利润影响 0-100
  challenge: string;
  strategy: string;
  kpiOutcome: string;
  presetEoq: EoqParams;
  radarScores: {
    costEfficiency: number;
    leadTimeAgility: number;
    qualityCompliance: number;
    supplyResilience: number;
    digitalMaturity: number;
  };
  costStructure: {
    material: number;
    logistics: number;
    inventory: number;
    complianceAndRisk: number;
  };
}

export interface DemandPlanItem {
  id: string;
  skuCode: string;
  materialName: string;
  category: '核心电子' | '结构精密件' | '化工包材' | 'MRO辅料';
  month: '1月' | '2月' | '3月' | '4月' | '5月' | '6月';
  grossDemand: number;
  onHandStock: number;
  unitPrice: number;
  leadTimeDays: number;
  safetyBufferPct: number;
  priority: '紧急' | '常规' | '战略备库';
}

export type OnboardingStatus = '合格名录' | '现场审核中' | '初筛候选' | '观察整改';

export interface SupplierRecord {
  id: string;
  name: string;
  region: '华东' | '华南' | '华北' | '西南' | '海外';
  category: '核心电子' | '结构精密件' | '化工包材' | '物流与MRO';
  kraljic: '战略' | '杠杆' | '瓶颈' | '常规';
  status: OnboardingStatus;
  isoCertified: boolean;
  esgScore: number; // 0-100
  financialHealth: number; // 0-100
  capacityUtilization: number; // %
  onTimeRate: number; // %
  defectPpm: number;
  registeredCapitalWan: number;
  leadTimeDays: number;
  annualCapacityUnits: number;
}

export interface RfqQuote {
  id: string;
  supplierId: string;
  supplierName: string;
  region: string;
  unitPrice: number;
  tierDiscountPct: number; // 满量阶梯折扣%
  moq: number;
  leadTimeDays: number;
  qualityPassRate: number; // %
  paymentTermDays: number; // 账期天数
  warrantyMonths: number;
  esgScore: number;
  negotiatedRound: number;
}

export interface SupplierPerformance {
  supplierId: string;
  supplierName: string;
  category: string;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  qualityScore: number;
  costScore: number;
  deliveryScore: number;
  serviceScore: number;
  techEsgScore: number;
  trend: number[]; // Q1-Q4 综合分趋势
}

export type OrderStage =
  | '合同生效'
  | '备料生产'
  | '物流在途'
  | '到货质检'
  | '入库结算';

export interface ContractOrder {
  id: string;
  contractNo: string;
  poNo: string;
  supplierName: string;
  category: string;
  contractType: '年度框架协议' | '单次采购合同' | 'VMI寄售协议';
  quantity: number;
  unitPrice: number;
  deliveredQty: number;
  stage: OrderStage;
  dueDate: string;
  otdStatus: '准时' | '预警' | '延误';
  rebateTargetAmount: number;
  executedAmount: number;
}

export interface SpendCategoryItem {
  category: string;
  department: '生产制造部' | '研发中心' | '供应链物流' | '运营支持';
  annualSpendWan: number;
  supplierCount: number;
  baselineUnitCost: number;
  logisticsAndDutyPct: number;
  qualityFailurePct: number;
  capitalHoldingPct: number;
  savingPotentialPct: number;
}

export interface RiskItem {
  id: string;
  title: string;
  riskType: '供应中断' | '价格波动' | '质量异常' | '交付延误';
  supplierName: string;
  probability: number; // 1-5
  impact: number; // 1-5
  exposureWan: number;
  bufferDays: number;
  mitigationPlan: string;
  status: '高危预警' | '持续监控' | '已缓释';
}

export interface KnowledgeNode {
  id: string;
  stageOrder: number;
  title: string;
  linkedModule: ModuleId;
  category: '理论基石' | '寻源招标' | '履约风控' | '数智决策';
  coreConcept: string;
  formulaOrFramework: string;
  keyTakeaways: string[];
  commonPitfall: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  moduleRef: ModuleId;
}
