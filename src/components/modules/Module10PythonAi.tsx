import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { EoqParams, ModuleId, RfqQuote, RiskItem } from '../../types/procurement';
import {
  MetricStrip,
  SectionPanel,
  SegmentedSlicer,
  LabeledSlider,
  StatusLabel,
} from '../ui/LabPrimitives';
import {
  Copy,
  Check,
  Play,
  Send,
  ArrowUpRight,
  Loader2,
  Shuffle,
  RotateCcw,
  Settings,
  X,
  MessageSquare,
  Eye,
  EyeOff,
  ShieldCheck,
} from 'lucide-react';
import {
  MonteCarloHistogramChart,
  MonteCarloLotRiskChart,
  MonteCarloBin,
  LotRiskPoint,
} from '../charts/LabCharts';

interface CapturedPlotSeries {
  type: 'bar' | 'line' | 'hist';
  x: (string | number)[];
  y: number[];
  label: string;
  binEdges?: number[];
}

interface CapturedPlot {
  title: string;
  xlabel: string;
  ylabel: string;
  series: CapturedPlotSeries[];
  vlines: { x: number; label: string; color: string }[];
}

interface PythonRunOutput {
  stdout: string;
  stderr: string;
  plots: CapturedPlot[];
}

interface Module10PythonAiProps {
  eoqParams: EoqParams;
  quotes: RfqQuote[];
  risks: RiskItem[];
  onNavigateModule: (id: ModuleId) => void;
}

interface AiAnalysisResult {
  summary: string;
  insights: { title: string; detail: string; impactLevel: string }[];
  recommendations: {
    action: string;
    rationale: string;
    expectedEffect: string;
    priority: string;
  }[];
  nextModule: string;
}

type AiModelId = 'gemini-3-flash' | 'deepseek-v4-pro';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  modelLabel?: string;
}

const AI_SETTINGS_STORAGE_KEY = 'procurement_lab_ai_settings_v1';
const EMPTY_API_KEYS: Record<AiModelId, string> = {
  'gemini-3-flash': '',
  'deepseek-v4-pro': '',
};
const AI_MODEL_OPTIONS: {
  id: AiModelId;
  name: string;
  model: string;
  endpoint: string;
  keyPlaceholder: string;
}[] = [
  {
    id: 'gemini-3-flash',
    name: 'Gemini 3 Flash',
    model: 'gemini-3-flash-preview',
    endpoint: 'generativelanguage.googleapis.com/v1beta',
    keyPlaceholder: '输入 Gemini API-Key',
  },
  {
    id: 'deepseek-v4-pro',
    name: 'DeepSeek-V4-Pro',
    model: 'deepseek-v4-pro',
    endpoint: 'api.deepseek.com/chat/completions',
    keyPlaceholder: '输入 DeepSeek API-Key（sk-...）',
  },
];

const CHAT_SUGGESTIONS = [
  '当前 LP 配额结果中，哪家供应商的边际降本空间最大？',
  '报童模型 Q* 与蒙特卡洛最优批量不一致，现场应按哪个执行？',
  '如何结合 RFQ 账期与 EOQ 优化采购现金周转？',
  '四条 Python 求解链路分别适合什么采购场景？',
];

export const Module10PythonAi: React.FC<Module10PythonAiProps> = ({
  eoqParams,
  quotes,
  risks,
  onNavigateModule,
}) => {
  const [solverModel, setSolverModel] = useState<'lp' | 'newsvendor' | 'eoq_disc' | 'monte_carlo'>('lp');
  const [lpDemand, setLpDemand] = useState<number>(3600);
  const [maxSharePct, setMaxSharePct] = useState<number>(60);
  const [maxDefectPpm, setMaxDefectPpm] = useState<number>(50);
  const [copied, setCopied] = useState(false);
  const [solverRunCount, setSolverRunCount] = useState(1);

  // Newsvendor parameters
  const [nvPrice, setNvPrice] = useState(260);
  const [nvCost, setNvCost] = useState(145);
  const [nvSalvage, setNvSalvage] = useState(55);
  const [nvMean, setNvMean] = useState(1800);
  const [nvStd, setNvStd] = useState(320);

  // Monte Carlo Demand Volatility & Lot-Size Risk Simulation parameters
  const [mcMeanDemand, setMcMeanDemand] = useState<number>(2000);
  const [mcVolatilityPct, setMcVolatilityPct] = useState<number>(22);
  const [mcLotSize, setMcLotSize] = useState<number>(2150);
  const [mcTrials, setMcTrials] = useState<'500' | '1500' | '3000'>('1500');
  const [mcShortageCost, setMcShortageCost] = useState<number>(280);
  const [mcOverstockCost, setMcOverstockCost] = useState<number>(95);
  const [mcSeed, setMcSeed] = useState<number>(1);

  // Python Editor & Output Console State
  const [customCode, setCustomCode] = useState<string | null>(null);
  const [pyRunning, setPyRunning] = useState<boolean>(false);
  const [pyOutput, setPyOutput] = useState<PythonRunOutput | null>(null);
  const [pyError, setPyError] = useState<string | null>(null);

  // AI State & Model Configuration
  const [confirmedModel, setConfirmedModel] = useState<AiModelId>('deepseek-v4-pro');
  const [draftModel, setDraftModel] = useState<AiModelId>('deepseek-v4-pro');
  const [apiKeys, setApiKeys] = useState<Record<AiModelId, string>>(EMPTY_API_KEYS);
  const [draftApiKeys, setDraftApiKeys] = useState<Record<AiModelId, string>>(EMPTY_API_KEYS);
  const [showApiKey, setShowApiKey] = useState(false);
  const [modelModalOpen, setModelModalOpen] = useState<boolean>(false);
  const [aiScenario, setAiScenario] = useState('综合采购与寻源决策诊断');
  const [aiPrompt, setAiPrompt] = useState(
    '请结合我当前的线性规划配额结果、EOQ经济批量参数以及高危风险台账，诊断采购成本优化空间与断供防线建议。'
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AiAnalysisResult | null>(null);

  // AI 项目问答窗口
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatListRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = chatListRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [chatMessages, chatLoading]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(AI_SETTINGS_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as {
        selectedModel?: AiModelId;
        apiKeys?: Partial<Record<AiModelId, unknown>>;
      };
      const restoredKeys = { ...EMPTY_API_KEYS };
      AI_MODEL_OPTIONS.forEach(({ id }) => {
        const value = saved.apiKeys?.[id];
        if (typeof value === 'string') restoredKeys[id] = value;
      });
      setApiKeys(restoredKeys);
      setDraftApiKeys(restoredKeys);
      if (AI_MODEL_OPTIONS.some(({ id }) => id === saved.selectedModel)) {
        setConfirmedModel(saved.selectedModel as AiModelId);
        setDraftModel(saved.selectedModel as AiModelId);
      }
    } catch {
      // Ignore unavailable or invalid session storage.
    }
  }, []);

  // 真实数值求解：带产能上限、单家集中度上限与平均缺陷约束的最小成本配额分配
  const lpSolution = useMemo(() => {
    const suppliers = [
      { name: '泰克半导体（海外）', price: 398, cap: 1800, ppm: 75 },
      { name: '北辰重工精机', price: 412, cap: 1600, ppm: 58 },
      { name: '华芯微电子科技', price: 428, cap: 2400, ppm: 28 },
      { name: '德瑞传感技术', price: 445, cap: 2000, ppm: 15 },
    ];

    const maxPerSupplier = Math.floor((lpDemand * maxSharePct) / 100);
    // 可行性步进搜索：先按单价升序分配，若平均PPM超标则用低PPM低价差替换
    const alloc = suppliers.map((s) => ({
      ...s,
      upper: Math.min(s.cap, maxPerSupplier),
      qty: 0,
    }));

    let remaining = lpDemand;
    const sortedIdx = alloc
      .map((_, i) => i)
      .sort((a, b) => alloc[a].price - alloc[b].price);

    for (const idx of sortedIdx) {
      const give = Math.min(remaining, alloc[idx].upper);
      alloc[idx].qty = give;
      remaining -= give;
    }

    const totalCapFeasible = remaining === 0;

    // 若平均缺陷率超标，逐步把高PPM供应商的配额转移至低PPM但仍有余量的供应商
    let iter = 0;
    const calcAvgPpm = () =>
      alloc.reduce((s, a) => s + a.qty * a.ppm, 0) / (lpDemand || 1);

    while (totalCapFeasible && calcAvgPpm() > maxDefectPpm && iter < 4000) {
      iter++;
      // 找当前有配额且PPM最高的供方
      const highIdx = alloc
        .map((a, i) => ({ a, i }))
        .filter((x) => x.a.qty > 0)
        .sort((x, y) => y.a.ppm - x.a.ppm)[0]?.i;
      // 找仍有余量且PPM更低、边际加价最小的供方
      const lowCandidates = alloc
        .map((a, i) => ({ a, i }))
        .filter(
          (x) =>
            highIdx !== undefined &&
            x.a.qty < x.a.upper &&
            x.a.ppm < alloc[highIdx].ppm
        )
        .sort(
          (x, y) =>
            (x.a.price - alloc[highIdx!].price) /
              (alloc[highIdx!].ppm - x.a.ppm) -
            (y.a.price - alloc[highIdx!].price) /
              (alloc[highIdx!].ppm - y.a.ppm)
        );
      if (highIdx === undefined || lowCandidates.length === 0) break;
      const lowIdx = lowCandidates[0].i;
      const stepQty = Math.min(50, alloc[highIdx].qty, alloc[lowIdx].upper - alloc[lowIdx].qty);
      if (stepQty <= 0) break;
      alloc[highIdx].qty -= stepQty;
      alloc[lowIdx].qty += stepQty;
    }

    const finalPpm = calcAvgPpm();
    const isFeasible = totalCapFeasible && finalPpm <= maxDefectPpm + 0.01;
    const totalCost = alloc.reduce((s, a) => s + a.qty * a.price, 0);
    const avgUnitPrice = lpDemand > 0 ? totalCost / lpDemand : 0;

    return {
      alloc,
      isFeasible,
      totalCost,
      avgUnitPrice,
      finalPpm,
      maxPerSupplier,
    };
  }, [lpDemand, maxSharePct, maxDefectPpm, solverRunCount]);

  // Newsvendor 报童模型求解 (逆正态分布近似)
  const nvSolution = useMemo(() => {
    const cu = Math.max(1, nvPrice - nvCost); // 缺货边际损失
    const co = Math.max(1, nvCost - nvSalvage); // 过剩边际损失
    const criticalRatio = cu / (cu + co);

    // Beasley-Springer-Moro 逆标准正态近似
    const p = Math.min(0.999, Math.max(0.001, criticalRatio));
    const t = Math.sqrt(-2 * Math.log(p < 0.5 ? p : 1 - p));
    const c0 = 2.515517;
    const c1 = 0.802853;
    const c2 = 0.010328;
    const d1 = 1.432788;
    const d2 = 0.189269;
    const d3 = 0.001308;
    let z = t - (c0 + c1 * t + c2 * t * t) / (1 + d1 * t + d2 * t * t + d3 * t * t * t);
    if (p < 0.5) z = -z;

    const optimalQty = Math.round(nvMean + z * nvStd);
    const pdf = Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
    const expectedProfit =
      (nvPrice - nvCost) * nvMean - (cu + co) * nvStd * pdf;

    return {
      cu,
      co,
      criticalRatio,
      z,
      optimalQty,
      expectedProfit,
    };
  }, [nvPrice, nvCost, nvSalvage, nvMean, nvStd]);

  // 蒙特卡洛需求波动与订货批量风险模拟引擎 (确定性可重现PRNG + Box-Muller正态抽样)
  const monteCarloResult = useMemo(() => {
    const trials = Number(mcTrials);
    const sigma = (mcMeanDemand * mcVolatilityPct) / 100;
    const unitPurchaseCost = eoqParams.unitPrice;
    const fixedOrderCost = eoqParams.orderCost;

    // Mulberry32 PRNG keyed by mcSeed
    let state = (mcSeed * 2654435761) >>> 0;
    const nextRand = () => {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const demands: number[] = [];
    for (let i = 0; i < trials; i++) {
      const u1 = Math.max(1e-7, nextRand());
      const u2 = nextRand();
      const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
      const d = Math.max(0, Math.round(mcMeanDemand + z * sigma));
      demands.push(d);
    }

    const evalLotSize = (q: number) => {
      const costs: number[] = [];
      let stockouts = 0;
      let totalDemandSum = 0;
      let totalFulfilledSum = 0;

      for (let i = 0; i < demands.length; i++) {
        const d = demands[i];
        totalDemandSum += d;
        totalFulfilledSum += Math.min(d, q);
        const shortage = Math.max(0, d - q);
        const overstock = Math.max(0, q - d);
        if (shortage > 0) stockouts++;
        const totalCost =
          fixedOrderCost +
          q * unitPurchaseCost +
          shortage * mcShortageCost +
          overstock * mcOverstockCost;
        costs.push(totalCost / 10000); // 万元
      }

      const sorted = [...costs].sort((a, b) => a - b);
      const meanCostWan = costs.reduce((s, c) => s + c, 0) / trials;
      const var95Index = Math.min(trials - 1, Math.floor(trials * 0.95));
      const var95Wan = sorted[var95Index];
      const stockoutProb = (stockouts / trials) * 100;
      const fillRatePct =
        totalDemandSum > 0 ? (totalFulfilledSum / totalDemandSum) * 100 : 100;

      return {
        costs,
        sorted,
        meanCostWan,
        var95Wan,
        stockoutProb,
        fillRatePct,
      };
    };

    const current = evalLotSize(mcLotSize);

    // 构建 18 个分布直方图箱体
    const binCount = 18;
    const minC = current.sorted[0] ?? 0;
    const maxC = current.sorted[current.sorted.length - 1] ?? minC + 1;
    const span = Math.max(0.5, maxC - minC);
    const step = span / binCount;
    const bins: MonteCarloBin[] = Array.from({ length: binCount }, (_, idx) => {
      const fromWan = minC + idx * step;
      const toWan = fromWan + step;
      return {
        fromWan,
        toWan,
        count: 0,
        pct: 0,
        isTailRisk: fromWan >= current.var95Wan - step * 0.5,
      };
    });

    for (const c of current.costs) {
      const idx = Math.min(binCount - 1, Math.floor((c - minC) / step));
      if (bins[idx]) bins[idx].count++;
    }
    for (const b of bins) {
      b.pct = (b.count / trials) * 100;
    }

    // 扫描 11 个候选订货批量 Q 的风险-成本权衡曲线
    const scanMinQ = Math.max(400, Math.round(mcMeanDemand * 0.55));
    const scanMaxQ = Math.round(mcMeanDemand * 1.55);
    const scanPoints: LotRiskPoint[] = [];
    for (let i = 0; i <= 10; i++) {
      const qVal = Math.round(scanMinQ + ((scanMaxQ - scanMinQ) * i) / 10);
      const res = evalLotSize(qVal);
      scanPoints.push({
        lotSize: qVal,
        meanCostWan: res.meanCostWan,
        var95Wan: res.var95Wan,
        stockoutProb: res.stockoutProb,
      });
    }

    const optimalScan = [...scanPoints].sort(
      (a, b) => a.meanCostWan - b.meanCostWan
    )[0];

    return {
      trials,
      sigma,
      meanCostWan: current.meanCostWan,
      var95Wan: current.var95Wan,
      stockoutProb: current.stockoutProb,
      fillRatePct: current.fillRatePct,
      bins,
      scanPoints,
      optimalScanLot: optimalScan?.lotSize ?? mcLotSize,
    };
  }, [
    mcTrials,
    mcMeanDemand,
    mcVolatilityPct,
    mcLotSize,
    mcShortageCost,
    mcOverstockCost,
    mcSeed,
    eoqParams.unitPrice,
    eoqParams.orderCost,
  ]);

  const templatePythonCode = useMemo(() => {
    if (solverModel === 'lp') {
      return `import pulp
import matplotlib.pyplot as plt

# 1. Initialize Minimum Total Procurement Cost LP Model
prob = pulp.LpProblem("Multi_Supplier_Allocation", pulp.LpMinimize)

suppliers = ["TechSemi", "Beichen", "HuaXin", "Derui"]
prices = {"TechSemi": 398, "Beichen": 412, "HuaXin": 428, "Derui": 445}
caps = {"TechSemi": 1800, "Beichen": 1600, "HuaXin": 2400, "Derui": 2000}
ppms = {"TechSemi": 75, "Beichen": 58, "HuaXin": 28, "Derui": 15}

D = ${lpDemand}
max_share = ${(maxSharePct / 100).toFixed(2)}
max_ppm = ${maxDefectPpm}

# 2. Decision Variables & Objective Function
x = pulp.LpVariable.dicts("Qty", suppliers, lowBound=0, cat="Continuous")
prob += pulp.lpSum(prices[s] * x[s] for s in suppliers)

# 3. Constraints: Demand, Capacity, Concentration & Quality PPM
prob += pulp.lpSum(x[s] for s in suppliers) == D, "Demand_Satisfaction"
for s in suppliers:
    prob += x[s] <= min(caps[s], D * max_share), f"Cap_And_Share_{s}"
prob += pulp.lpSum(ppms[s] * x[s] for s in suppliers) <= max_ppm * D, "Quality_PPM"

prob.solve()
print("Solver Status:", pulp.LpStatus[prob.status])
allocs = [x[s].varValue for s in suppliers]
for s, q in zip(suppliers, allocs):
    print(f"{s}: {q:.0f} units (Price: {prices[s]}, PPM: {ppms[s]})")
print(f"Optimal Total Cost: {pulp.value(prob.objective):,.2f}")

# 4. Plot Allocation Chart (English Labels)
plt.figure(figsize=(7, 4))
plt.bar(suppliers, allocs, label="Allocated Order Qty (Units)")
plt.title("Optimal Multi-Supplier Order Allocation")
plt.xlabel("Supplier")
plt.ylabel("Order Quantity (Units)")
plt.legend()
plt.tight_layout()
plt.show()`;
    }
    if (solverModel === 'newsvendor') {
      return `import numpy as np
from scipy.stats import norm
import matplotlib.pyplot as plt

# Newsvendor Optimal Order Quantity Model
p, c, v = ${nvPrice}, ${nvCost}, ${nvSalvage}
mu, sigma = ${nvMean}, ${nvStd}

Cu = p - c   # Underage cost
Co = c - v   # Overage cost
critical_ratio = Cu / (Cu + Co)
Q_star = mu + norm.ppf(critical_ratio) * sigma

print(f"Critical Ratio: {critical_ratio:.4f}")
print(f"Optimal Order Qty Q*: {Q_star:.0f} units")

# Expected Profit Curve across Order Quantities
q_grid = np.linspace(mu - 2 * sigma, mu + 2 * sigma, 25)
z_grid = (q_grid - mu) / sigma
exp_profit = (p - c) * mu - (Cu + Co) * sigma * norm.pdf(z_grid)

plt.figure(figsize=(7, 4))
plt.plot(q_grid, exp_profit / 10000, label="Expected Profit (10k CNY)")
plt.axvline(Q_star, color="#BE123C", label=f"Optimal Q* = {Q_star:.0f}")
plt.title("Newsvendor Expected Profit vs. Order Quantity")
plt.xlabel("Order Quantity Q (Units)")
plt.ylabel("Expected Profit (10k CNY)")
plt.legend()
plt.tight_layout()
plt.show()`;
    }
    if (solverModel === 'monte_carlo') {
      return `import numpy as np
import matplotlib.pyplot as plt

# Monte Carlo Demand Volatility & Lot-Size Risk Simulation
np.random.seed(${mcSeed})
n_trials = ${mcTrials}
mu, sigma = ${mcMeanDemand}, ${Math.round((mcMeanDemand * mcVolatilityPct) / 100)}
Q = ${mcLotSize}
unit_cost, order_cost = ${eoqParams.unitPrice}, ${eoqParams.orderCost}
c_short, c_over = ${mcShortageCost}, ${mcOverstockCost}

demands = np.maximum(0, np.random.normal(mu, sigma, n_trials))
shortage = np.maximum(0, demands - Q)
overstock = np.maximum(0, Q - demands)
total_costs = (order_cost + Q * unit_cost + shortage * c_short + overstock * c_over) / 10000

mean_cost = np.mean(total_costs)
var_95 = np.percentile(total_costs, 95)
print(f"Stockout Probability P(D > Q): {np.mean(demands > Q) * 100:.2f}%")
print(f"Expected Total Cost: {mean_cost:.2f} (10k CNY)")
print(f"95% VaR Tail Risk Cost: {var_95:.2f} (10k CNY)")

plt.figure(figsize=(7, 4))
plt.hist(total_costs, bins=18, label="Simulated Cost Frequency")
plt.axvline(mean_cost, color="#0F172A", label=f"Mean Cost ({mean_cost:.1f})")
plt.axvline(var_95, color="#BE123C", label=f"95% VaR ({var_95:.1f})")
plt.title("Monte Carlo Total Cost Distribution & 95% VaR")
plt.xlabel("Total Procurement & Risk Cost (10k CNY)")
plt.ylabel("Simulation Frequency")
plt.legend()
plt.tight_layout()
plt.show()`;
    }
    return `import math
import matplotlib.pyplot as plt

# Quantity-Discount EOQ Total Cost Comparison
D, S, h = ${eoqParams.annualDemand}, ${eoqParams.orderCost}, ${(eoqParams.holdingRate / 100).toFixed(2)}
tiers = [
    {"label": "Standard (0%)", "min_q": 1, "price": ${eoqParams.unitPrice}},
    {"label": "Mid-Bulk (4%)", "min_q": 1500, "price": ${Math.round(eoqParams.unitPrice * 0.96)}},
    {"label": "Volume (7.5%)", "min_q": 3500, "price": ${Math.round(eoqParams.unitPrice * 0.925)}},
]

labels, total_costs = [], []
best_q, min_tc = None, float("inf")
for t in tiers:
    H = t["price"] * h
    q_eoq = math.sqrt(2 * D * S / H)
    q_feasible = max(q_eoq, t["min_q"])
    tc = D * t["price"] + (q_feasible / 2) * H + (D / q_feasible) * S
    labels.append(t["label"])
    total_costs.append(round(tc / 10000, 2))
    print(f"{t['label']}: Q={q_feasible:.0f}, Total Cost={tc:,.2f}")
    if tc < min_tc:
        min_tc, best_q = tc, q_feasible

print(f"Global Optimal Lot Size: {best_q:.0f} units, Min Cost: {min_tc:,.2f}")

plt.figure(figsize=(7, 4))
plt.bar(labels, total_costs, label="Annual Total Cost (10k CNY)")
plt.title("Annual Total Cost by Quantity Discount Tier")
plt.xlabel("Discount Tier")
plt.ylabel("Annual Total Cost (10k CNY)")
plt.legend()
plt.tight_layout()
plt.show()`;
  }, [solverModel, lpDemand, maxSharePct, maxDefectPpm, nvPrice, nvCost, nvSalvage, nvMean, nvStd, eoqParams, mcSeed, mcTrials, mcMeanDemand, mcVolatilityPct, mcLotSize, mcShortageCost, mcOverstockCost]);

  const activeCode = customCode ?? templatePythonCode;

  const executePythonCode = useCallback(async (codeToRun: string) => {
    setPyRunning(true);
    setPyError(null);
    try {
      const res = await fetch('/api/python/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: codeToRun }),
      });
      const rawText = await res.text();
      let data: { error?: string; stdout?: string; stderr?: string; plots?: CapturedPlot[] } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        if (!res.ok) {
          throw new Error(`执行服务返回异常 (${res.status})`);
        }
      }
      if (!res.ok) {
        throw new Error(data.error || `执行失败 (${res.status})`);
      }
      setPyOutput({
        stdout: data.stdout ?? '',
        stderr: data.stderr ?? '',
        plots: Array.isArray(data.plots) ? data.plots : [],
      });
    } catch (err: unknown) {
      setPyError(err instanceof Error ? err.message : 'Python 执行服务异常');
    } finally {
      setPyRunning(false);
    }
  }, []);

  useEffect(() => {
    executePythonCode(templatePythonCode);
  }, [solverModel, executePythonCode]);

  const handleRunCodeClick = () => {
    setSolverRunCount((c) => c + 1);
    executePythonCode(activeCode);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const openModelSettings = () => {
    setDraftModel(confirmedModel);
    setDraftApiKeys({ ...apiKeys });
    setShowApiKey(false);
    setModelModalOpen(true);
  };

  const activeModelOption = AI_MODEL_OPTIONS.find(({ id }) => id === confirmedModel)!;
  const hasApiKey = Boolean(apiKeys[confirmedModel]?.trim());

  // 汇整全实验室实时数据，作为大模型调用上下文
  const buildLabContext = () => ({
    eoqParams,
    lpAllocation: {
      demand: lpDemand,
      maxSharePct,
      maxDefectPpm,
      isFeasible: lpSolution.isFeasible,
      totalCost: lpSolution.totalCost,
      avgUnitPrice: Number(lpSolution.avgUnitPrice.toFixed(2)),
      allocations: lpSolution.alloc.map((a) => ({
        supplier: a.name,
        qty: a.qty,
        price: a.price,
        ppm: a.ppm,
      })),
    },
    topRfqQuotes: quotes.map((q) => ({
      supplier: q.supplierName,
      unitPrice: q.unitPrice,
      leadTimeDays: q.leadTimeDays,
      paymentTermDays: q.paymentTermDays,
      qualityPassRate: q.qualityPassRate,
    })),
    highRisks: risks
      .filter((r) => r.status !== '已缓释')
      .map((r) => ({
        title: r.title,
        type: r.riskType,
        exposureWan: r.exposureWan,
        status: r.status,
      })),
    monteCarloRisk: {
      trials: monteCarloResult.trials,
      meanDemand: mcMeanDemand,
      volatilityPct: mcVolatilityPct,
      selectedLotSize: mcLotSize,
      stockoutProbPct: Number(monteCarloResult.stockoutProb.toFixed(1)),
      fillRatePct: Number(monteCarloResult.fillRatePct.toFixed(1)),
      meanTotalCostWan: Number(monteCarloResult.meanCostWan.toFixed(2)),
      var95CostWan: Number(monteCarloResult.var95Wan.toFixed(2)),
      recommendedLowCostLot: monteCarloResult.optimalScanLot,
    },
  });

  // 统一的大模型直连调用：按当前确认的模型走官方接口
  const requestModel = async (
    systemInstruction: string,
    conversation: { role: 'user' | 'assistant'; content: string }[],
    jsonMode: boolean
  ): Promise<string> => {
    const apiKey = apiKeys[confirmedModel]?.trim();
    if (!apiKey) throw new Error('请先在大模型设置中输入 API-Key 并确认。');
    const modelOption = AI_MODEL_OPTIONS.find(({ id }) => id === confirmedModel)!;

    if (confirmedModel === 'deepseek-v4-pro') {
      const response = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: modelOption.model,
          messages: [{ role: 'system', content: systemInstruction }, ...conversation],
          ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.error?.message || `DeepSeek 服务调用失败 (${response.status})`);
      }
      return data?.choices?.[0]?.message?.content ?? '';
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelOption.model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents: conversation.map((message) => ({
            role: message.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: message.content }],
          })),
          ...(jsonMode ? { generationConfig: { responseMimeType: 'application/json' } } : {}),
        }),
      }
    );
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data?.error?.message || `Gemini 服务调用失败 (${response.status})`);
    }
    return (data?.candidates?.[0]?.content?.parts ?? [])
      .map((part: { text?: string }) => part.text ?? '')
      .join('');
  };

  const describeAiError = (err: unknown) =>
    err instanceof TypeError
      ? '浏览器无法连接模型官方接口，请检查网络、浏览器跨域限制或 API-Key 配置。'
      : err instanceof Error
      ? err.message
      : 'AI 请求出错，请检查网络或配置。';

  const handleRunAi = async (customPrompt?: string) => {
    const promptText = customPrompt ?? aiPrompt;
    if (!promptText.trim()) return;
    if (!hasApiKey) {
      setAiError('请先在大模型设置中输入 API-Key 并确认。');
      openModelSettings();
      return;
    }
    setAiLoading(true);
    setAiError(null);

    try {
      const contextData = buildLabContext();
      const systemInstruction = `你是一位资深供应链与战略采购专家、运筹优化顾问，正在「供应链采购WebApp实验室」中为学习者和采购决策者提供诊断与建模支持。
请严格遵循以下要求：
1. 使用简洁、专业、条理清晰的简体中文作答。
2. 结合用户提供的当前实验数据给出定量与定性相结合的诊断。
3. 仅输出 JSON 对象，包含：摘要结论 summary、关键量化洞察 insights（3-4条，每条含 title、detail、impactLevel）、可执行建议 recommendations（3-4条，每条含 action、rationale、expectedEffect、priority）、推荐后续联动实验模块 nextModule。
4. 不编造与输入矛盾的数据，若数据不足请明确说明假设条件。`;
      const fullPrompt = [
        `【当前分析场景】${aiScenario}`,
        `【实验室实时数据切片】\n${JSON.stringify(contextData, null, 2)}`,
        `【用户分析请求】\n${promptText}`,
      ].join('\n\n');
      const rawText = await requestModel(
        systemInstruction,
        [{ role: 'user', content: fullPrompt }],
        true
      );

      if (!rawText.trim()) throw new Error('模型未返回有效诊断内容。');
      const normalizedText = rawText
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '');
      let analysis: AiAnalysisResult;
      try {
        const parsed = JSON.parse(normalizedText);
        analysis = {
          summary: typeof parsed.summary === 'string' ? parsed.summary : rawText,
          insights: Array.isArray(parsed.insights) ? parsed.insights : [],
          recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
          nextModule: typeof parsed.nextModule === 'string' ? parsed.nextModule : '',
        };
      } catch {
        analysis = { summary: rawText, insights: [], recommendations: [], nextModule: '' };
      }
      setAiResult(analysis);
    } catch (err: unknown) {
      setAiError(describeAiError(err));
    } finally {
      setAiLoading(false);
    }
  };

  // 项目问答窗口：携带最近对话与实验室数据切片，支持多轮追问
  const handleAskQuestion = async (presetQuestion?: string) => {
    const question = (presetQuestion ?? chatInput).trim();
    if (!question || chatLoading) return;
    if (!hasApiKey) {
      setChatError('请先在大模型设置中输入 API-Key 并确认。');
      openModelSettings();
      return;
    }

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: question,
    };
    const conversation = [...chatMessages, userMessage].slice(-8);
    setChatMessages(conversation);
    setChatInput('');
    setChatError(null);
    setChatLoading(true);

    try {
      const systemInstruction = `你是「供应链采购WebApp实验室」的资深采购与运筹决策顾问，负责回答用户关于本实验室数据与采购业务的问题。
要求：
1. 使用简洁、专业的简体中文作答，紧扣下方实验室实时数据切片并引用关键数字；
2. 必要时用分点说明，不使用 Markdown 表格与代码块；
3. 数据不足时说明假设条件，不要编造与切片矛盾的结论。

【实验室实时数据切片】
${JSON.stringify(buildLabContext(), null, 2)}`;

      const answer = await requestModel(
        systemInstruction,
        conversation.map(({ role, content }) => ({ role, content })),
        false
      );

      setChatMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}-a`,
          role: 'assistant',
          content: answer.trim() || '模型未返回有效内容，请调整问题后重试。',
          modelLabel: activeModelOption.name,
        },
      ]);
    } catch (err: unknown) {
      setChatError(describeAiError(err));
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <MetricStrip
        items={[
          {
            label: '线性规划求解总成本',
            value: lpSolution.isFeasible
              ? `¥${(lpSolution.totalCost / 10000).toFixed(2)}`
              : '无可行解',
            unit: lpSolution.isFeasible ? '万元' : '',
            deltaText: lpSolution.isFeasible
              ? `加权均价 ¥${lpSolution.avgUnitPrice.toFixed(1)}/件`
              : '请放宽单家份额上限或允许缺陷PPM',
            tone: lpSolution.isFeasible ? 'teal' : 'rose',
          },
          {
            label: '最优分配平均缺陷率',
            value: `${lpSolution.finalPpm.toFixed(1)}`,
            unit: `/ ${maxDefectPpm} PPM`,
            deltaText:
              lpSolution.finalPpm <= maxDefectPpm
                ? '满足来料质量红线约束'
                : '超出设定PPM红线',
            tone: lpSolution.finalPpm <= maxDefectPpm ? 'teal' : 'amber',
          },
          {
            label: '报童模型最优备货 Q*',
            value: nvSolution.optimalQty.toLocaleString(),
            unit: '件',
            deltaText: `临界分位数 ${(nvSolution.criticalRatio * 100).toFixed(1)}% · 期望毛利 ¥${(nvSolution.expectedProfit / 10000).toFixed(1)}万`,
          },
          {
            label: 'Python 优化引擎与 AI 状态',
            value: `求解 #${solverRunCount}`,
            deltaText: '已联动全实验室实时参数切片',
          },
        ]}
      />

      {/* Part 1: Python Solver Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <SectionPanel
          title="Python 采购运筹优化求解器"
          subtitle="调节约束参数或编辑右侧代码，点击「运行代码」即可在项目内执行并输出图表与终端结果"
          className="lg:col-span-6"
          rightSlot={
            <button
              type="button"
              disabled={pyRunning}
              onClick={handleRunCodeClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {pyRunning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              {pyRunning ? '运行中...' : '运行代码'}
            </button>
          }
        >
          <div className="space-y-5">
            <SegmentedSlicer
              label="算法模型"
              value={solverModel}
              onChange={(m) => {
                setCustomCode(null);
                setSolverModel(m);
              }}
              options={[
                { value: 'lp', label: 'LP 多供方配额规划' },
                { value: 'newsvendor', label: '报童模型备货优化' },
                { value: 'eoq_disc', label: '分段折扣 EOQ 求解' },
                { value: 'monte_carlo', label: '蒙特卡洛风险模拟' },
              ]}
            />

            {solverModel === 'lp' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <LabeledSlider
                    label="总需求量 D"
                    value={lpDemand}
                    min={1500}
                    max={6000}
                    step={200}
                    unit="件"
                    onChange={setLpDemand}
                  />
                  <LabeledSlider
                    label="单家最高份额限制"
                    value={maxSharePct}
                    min={30}
                    max={100}
                    step={5}
                    unit="%"
                    onChange={setMaxSharePct}
                  />
                  <LabeledSlider
                    label="平均质量缺陷上限"
                    value={maxDefectPpm}
                    min={20}
                    max={80}
                    step={5}
                    unit="PPM"
                    onChange={setMaxDefectPpm}
                  />
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      最优供应商配额分配结果
                    </span>
                    <StatusLabel
                      tone={lpSolution.isFeasible ? 'nominal' : 'danger'}
                      text={lpSolution.isFeasible ? '全局最优可行解' : '约束冲突无可行解'}
                    />
                  </div>
                  {lpSolution.alloc.map((a) => {
                    const share = lpDemand > 0 ? (a.qty / lpDemand) * 100 : 0;
                    return (
                      <div key={a.name} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-700">
                            {a.name}
                            <span className="text-slate-400 ml-1.5 font-mono-tabular">
                              (¥{a.price} · {a.ppm}PPM · 产能{a.cap})
                            </span>
                          </span>
                          <span className="font-mono-tabular font-semibold text-slate-900">
                            {a.qty.toLocaleString()} 件 ({share.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0F766E] rounded-full transition-all duration-300"
                            style={{ width: `${share}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {solverModel === 'newsvendor' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <LabeledSlider
                    label="商品销售单价 (p)"
                    value={nvPrice}
                    min={180}
                    max={400}
                    step={10}
                    unit="元"
                    onChange={setNvPrice}
                  />
                  <LabeledSlider
                    label="采购成本单价 (c)"
                    value={nvCost}
                    min={80}
                    max={220}
                    step={5}
                    unit="元"
                    onChange={setNvCost}
                  />
                  <LabeledSlider
                    label="季末清仓残值 (v)"
                    value={nvSalvage}
                    min={10}
                    max={100}
                    step={5}
                    unit="元"
                    onChange={setNvSalvage}
                  />
                  <LabeledSlider
                    label="需求均值 / 标准差"
                    value={nvMean}
                    min={800}
                    max={3000}
                    step={100}
                    unit="件"
                    onChange={setNvMean}
                    hint={`σ = ${nvStd}件`}
                  />
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-lg grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <div className="text-slate-500">临界服务分位</div>
                    <div className="font-mono-tabular font-semibold text-slate-900 mt-1">
                      {(nvSolution.criticalRatio * 100).toFixed(1)}% (Z={nvSolution.z.toFixed(2)})
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">最优备货量 Q*</div>
                    <div className="font-mono-tabular font-semibold text-[#0F766E] mt-1">
                      {nvSolution.optimalQty.toLocaleString()} 件
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">期望最大利润</div>
                    <div className="font-mono-tabular font-semibold text-slate-900 mt-1">
                      ¥{(nvSolution.expectedProfit / 10000).toFixed(2)} 万
                    </div>
                  </div>
                </div>
              </div>
            )}

            {solverModel === 'eoq_disc' && (
              <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-lg text-xs text-slate-600 space-y-2 leading-relaxed">
                <div className="font-semibold text-slate-800">
                  已联动模块 01 实时参数进行分段折扣全局搜索
                </div>
                <div>
                  当前参数：年需求量 D = {eoqParams.annualDemand.toLocaleString()} 件，订货成本 S = ¥{eoqParams.orderCost}，基准单价 P = ¥{eoqParams.unitPrice}，年持有率 h = {eoqParams.holdingRate}%。
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateModule('01')}
                  className="inline-flex items-center gap-1 text-[#0F766E] font-medium hover:underline cursor-pointer"
                >
                  前往模块 01 调整 EOQ 基础参数 <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {solverModel === 'monte_carlo' && (
              <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-lg text-xs text-slate-600 space-y-2 leading-relaxed">
                <div className="font-semibold text-slate-800">
                  已同步下方「蒙特卡洛需求波动与订货批量风险模拟」实验参数
                </div>
                <div>
                  当前设定：{monteCarloResult.trials.toLocaleString()} 次随机抽样，需求均值 {mcMeanDemand.toLocaleString()} 件（波动率 {mcVolatilityPct}%），拟定订货批量 {mcLotSize.toLocaleString()} 件，缺货概率 {monteCarloResult.stockoutProb.toFixed(1)}%，95% VaR 成本 ¥{monteCarloResult.var95Wan.toFixed(1)} 万元。
                </div>
              </div>
            )}
          </div>
        </SectionPanel>

        <SectionPanel
          title="Python 源码编辑器 (PuLP / SciPy / NumPy / Matplotlib)"
          subtitle="支持直接编辑参数与代码在项目内运行，或点击「复制代码」导出至本地 Jupyter/Python 运行"
          className="lg:col-span-6"
          rightSlot={
            <div className="flex items-center gap-2">
              {customCode !== null && (
                <button
                  type="button"
                  onClick={() => setCustomCode(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  同步参数模板
                </button>
              )}
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#0F766E]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? '已复制代码' : '复制代码'}
              </button>
            </div>
          }
        >
          <textarea
            value={activeCode}
            onChange={(e) => setCustomCode(e.target.value)}
            spellCheck={false}
            rows={17}
            className="w-full bg-[#0F172A] text-slate-100 rounded-lg p-4 text-xs font-mono-tabular leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0F766E]/40 resize-y"
          />
        </SectionPanel>
      </div>

      {/* Python Output Window (Chart + Table + Stdout Console) */}
      <SectionPanel
        title="输出窗口 · Python 执行结果与可视化"
        subtitle="展示代码运行后的 Matplotlib 图表（英文图题/图例/坐标轴）、结构化结果表及终端输出"
        rightSlot={
          <button
            type="button"
            disabled={pyRunning}
            onClick={handleRunCodeClick}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F766E] bg-[#0F766E]/8 hover:bg-[#0F766E]/15 border border-[#0F766E]/25 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Play className="w-3 h-3" />
            重新运行代码
          </button>
        }
      >
        {pyError && (
          <div className="mb-4 p-3.5 bg-[#BE123C]/8 border border-[#BE123C]/25 rounded-lg text-xs text-[#BE123C]">
            {pyError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Rendered Python Plot (English Title, Legend, Axis Labels) */}
          <div className="lg:col-span-7 p-4 bg-slate-50/70 border border-slate-200/80 rounded-xl">
            {pyOutput && pyOutput.plots.length > 0 ? (
              <PythonPlotView plot={pyOutput.plots[0]} />
            ) : (
              <div className="h-56 flex items-center justify-center text-xs text-slate-400">
                {pyRunning ? '正在执行 Python 代码并生成图表...' : '点击「运行代码」后将在此渲染 Python 图表'}
              </div>
            )}
          </div>

          {/* Right: Structured Output Table + Terminal Stdout */}
          <div className="lg:col-span-5 space-y-4">
            {pyOutput && pyOutput.plots[0]?.series[0] && (
              <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white">
                <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200/80 text-xs font-semibold text-slate-700">
                  结果明细表 ({pyOutput.plots[0].series[0].label})
                </div>
                <div className="max-h-44 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-500">
                        <th className="py-2 px-3 font-medium">
                          {pyOutput.plots[0].xlabel || 'Item'}
                        </th>
                        <th className="py-2 px-3 font-medium text-right">
                          {pyOutput.plots[0].ylabel || 'Value'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono-tabular">
                      {pyOutput.plots[0].series[0].x.slice(0, 12).map((xVal, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="py-1.5 px-3 text-slate-700">
                            {typeof xVal === 'number' ? xVal.toFixed(1) : xVal}
                          </td>
                          <td className="py-1.5 px-3 text-right font-semibold text-slate-900">
                            {pyOutput.plots[0].series[0].y[i]?.toLocaleString(undefined, {
                              maximumFractionDigits: 2,
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div>
              <div className="text-xs font-semibold text-slate-700 mb-1.5">
                终端输出 (Console Stdout)
              </div>
              <pre className="bg-[#0F172A] text-emerald-300 rounded-lg p-3.5 text-xs font-mono-tabular overflow-x-auto max-h-44 leading-relaxed whitespace-pre-wrap">
                {pyOutput?.stderr
                  ? pyOutput.stderr
                  : pyOutput?.stdout || (pyRunning ? 'Running Python script...' : 'Ready.')}
              </pre>
            </div>
          </div>
        </div>
      </SectionPanel>

      {/* Part 1.5: Monte Carlo Demand Volatility & Order Lot-Size Risk Simulation Experiment */}
      <SectionPanel
        title="蒙特卡洛方法：需求波动与订货批量风险模拟实验"
        subtitle="基于随机正态抽样模拟海量需求波动情景，量化不同订货批量下的缺货概率、预期成本与 95% VaR 尾部极端风险"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const H = Math.max(0.01, (eoqParams.unitPrice * eoqParams.holdingRate) / 100);
                const eoq = Math.round(Math.sqrt((2 * eoqParams.annualDemand * eoqParams.orderCost) / H));
                setMcLotSize(Math.min(4000, Math.max(800, eoq)));
              }}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              套用模块01 EOQ批量
            </button>
            <button
              type="button"
              onClick={() => {
                setMcSeed((s) => s + 1);
                setSolverModel('monte_carlo');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              重新随机采样 (#{mcSeed})
            </button>
          </div>
        }
      >
        <div className="space-y-6">
          {/* Controls & Slicers */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <SegmentedSlicer
              label="蒙特卡洛仿真样本量 (N)"
              value={mcTrials}
              onChange={setMcTrials}
              options={[
                { value: '500', label: '500 次抽样' },
                { value: '1500', label: '1,500 次抽样' },
                { value: '3000', label: '3,000 次高精度' },
              ]}
            />
            <div className="text-xs text-slate-500 font-mono-tabular">
              需求标准差 σ = {Math.round(monteCarloResult.sigma)} 件 · 推荐最低均值批量 Q ≈ {monteCarloResult.optimalScanLot.toLocaleString()} 件
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            <LabeledSlider
              label="周期需求均值 (μ)"
              value={mcMeanDemand}
              min={1000}
              max={3200}
              step={100}
              unit="件"
              onChange={setMcMeanDemand}
            />
            <LabeledSlider
              label="需求波动率 (CV=σ/μ)"
              value={mcVolatilityPct}
              min={5}
              max={45}
              step={1}
              unit="%"
              onChange={setMcVolatilityPct}
            />
            <LabeledSlider
              label="拟定订货批量 (Q)"
              value={mcLotSize}
              min={800}
              max={4000}
              step={50}
              unit="件"
              onChange={setMcLotSize}
            />
            <LabeledSlider
              label="单位缺货惩罚 (Cu)"
              value={mcShortageCost}
              min={80}
              max={600}
              step={20}
              unit="元"
              onChange={setMcShortageCost}
            />
            <LabeledSlider
              label="单位过剩呆滞 (Co)"
              value={mcOverstockCost}
              min={20}
              max={260}
              step={15}
              unit="元"
              onChange={setMcOverstockCost}
            />
          </div>

          {/* Live Simulation Risk KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
              <div className="text-xs text-slate-500">模拟缺货概率 P(D &gt; Q)</div>
              <div
                className={`text-xl font-semibold font-mono-tabular mt-1 ${
                  monteCarloResult.stockoutProb > 20
                    ? 'text-[#BE123C]'
                    : monteCarloResult.stockoutProb > 10
                    ? 'text-[#B45309]'
                    : 'text-[#0F766E]'
                }`}
              >
                {monteCarloResult.stockoutProb.toFixed(1)}%
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                订单数量满足率 {monteCarloResult.fillRatePct.toFixed(1)}%
              </div>
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
              <div className="text-xs text-slate-500">预期平均总成本 E[Cost]</div>
              <div className="text-xl font-semibold text-slate-900 font-mono-tabular mt-1">
                ¥{monteCarloResult.meanCostWan.toFixed(2)} 万
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                含采购货款 + 期望缺货/过剩损益
              </div>
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
              <div className="text-xs text-slate-500">95% VaR 尾部极端风险成本</div>
              <div className="text-xl font-semibold text-[#BE123C] font-mono-tabular mt-1">
                ¥{monteCarloResult.var95Wan.toFixed(2)} 万
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                最坏 5% 极端波动下的资金边界
              </div>
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
              <div className="text-xs text-slate-500">尾部风险溢价 (VaR - 均值)</div>
              <div className="text-xl font-semibold text-[#B45309] font-mono-tabular mt-1">
                +¥{(monteCarloResult.var95Wan - monteCarloResult.meanCostWan).toFixed(2)} 万
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                需求剧烈波动导致的额外风险缓冲需求
              </div>
            </div>
          </div>

          {/* Dual Monte Carlo Visualizations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
            <div className="p-4 bg-white border border-slate-200/80 rounded-xl">
              <div className="text-xs font-semibold text-slate-800 mb-3">
                1. 蒙特卡洛总成本概率分布直方图（N = {monteCarloResult.trials.toLocaleString()}）
              </div>
              <MonteCarloHistogramChart
                bins={monteCarloResult.bins}
                meanCostWan={monteCarloResult.meanCostWan}
                var95Wan={monteCarloResult.var95Wan}
                totalTrials={monteCarloResult.trials}
              />
            </div>

            <div className="p-4 bg-white border border-slate-200/80 rounded-xl">
              <div className="text-xs font-semibold text-slate-800 mb-3">
                2. 订货批量 Q 风险-成本权衡敏感性曲线
              </div>
              <MonteCarloLotRiskChart
                points={monteCarloResult.scanPoints}
                selectedLotSize={mcLotSize}
                onSelectLotSize={(q) => setMcLotSize(q)}
              />
            </div>
          </div>
        </div>
      </SectionPanel>

      {/* Part 2: AI Intelligent Procurement Diagnosis */}
      <SectionPanel
        title="AI 智能采购诊断与决策顾问"
        subtitle="自动提取全实验室实时状态（EOQ参数、LP求解配额、蒙特卡洛风险与RFQ报价）进行深度剖析与问答"
        rightSlot={
          <button
            type="button"
            onClick={openModelSettings}
            aria-label="设置大模型"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>
              模型设置：{activeModelOption.name}
            </span>
          </button>
        }
      >
        <div className="space-y-4">
          {/* 项目问答窗口 */}
          <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-50/90 border-b border-slate-200/70">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <MessageSquare className="w-3.5 h-3.5 text-[#0F766E]" />
                <span>项目问答窗口</span>
                <span className="font-normal text-[11px] text-slate-400">
                  · 结合实时实验数据作答
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span className="font-mono-tabular text-[#0F766E]">{activeModelOption.name}</span>
                {chatMessages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setChatMessages([]);
                      setChatError(null);
                    }}
                    className="px-2 py-1 text-[11px] text-slate-500 hover:text-slate-900 border border-slate-200 rounded-md cursor-pointer"
                  >
                    清空对话
                  </button>
                )}
              </div>
            </div>

            <div
              ref={chatListRef}
              className="h-80 overflow-y-auto px-4 py-4 space-y-3 bg-slate-50/40"
            >
              {chatMessages.length === 0 && !chatLoading ? (
                <div className="space-y-3">
                  <div className="bg-white/80 border border-dashed border-slate-200 rounded-lg px-3.5 py-3 text-xs text-slate-500 leading-relaxed">
                    在此向大模型提问与当前实验数据相关的问题，例如配额取舍、成本构成或风险策略；也可点击下方示例直接提问。
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {CHAT_SUGGESTIONS.map((question) => (
                      <button
                        key={question}
                        type="button"
                        disabled={chatLoading}
                        onClick={() => handleAskQuestion(question)}
                        className="px-2.5 py-1.5 text-[11px] text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                chatMessages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[86%] px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap rounded-xl ${
                        message.role === 'user'
                          ? 'bg-[#0F766E] text-white rounded-br-sm'
                          : 'bg-white text-slate-700 border border-slate-200/80 rounded-bl-sm'
                      }`}
                    >
                      {message.role === 'assistant' && message.modelLabel && (
                        <div className="text-[10px] font-mono-tabular text-[#0F766E] mb-1">
                          {message.modelLabel}
                        </div>
                      )}
                      {message.content}
                    </div>
                  </div>
                ))
              )}

              {chatLoading && (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0F766E]" />
                  大模型正在结合实验数据思考...
                </div>
              )}
            </div>

            {chatError && (
              <div className="px-4 py-2.5 bg-[#BE123C]/6 border-t border-[#BE123C]/20 text-xs text-[#BE123C]">
                {chatError}
              </div>
            )}

            <div className="p-3 space-y-2 border-t border-slate-200/70 bg-white">
              <textarea
                rows={2}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleAskQuestion();
                  }
                }}
                placeholder="提一个与项目相关的问题，例如：当前配额方案还有多少降本空间？"
                className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F766E] resize-none leading-relaxed"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">Enter 发送 · Shift + Enter 换行</span>
                <button
                  type="button"
                  disabled={chatLoading || !chatInput.trim() || !hasApiKey}
                  onClick={() => handleAskQuestion()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {chatLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  {hasApiKey ? '发送问题' : '请先配置 API-Key'}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-2 text-xs font-semibold text-slate-800">
            结构化诊断报告
            <span className="ml-2 font-normal text-[11px] text-slate-400">
              一次生成摘要、量化洞察与可执行建议
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 mr-1">快捷诊断主题：</span>
            {[
              {
                label: '综合寻源与配额诊断',
                prompt:
                  '请结合当前LP多供应商配额结果、EOQ参数与风险敞口，指出成本与质量的权衡突破口及下一步行动建议。',
              },
              {
                label: 'RFQ 议价与账期策略',
                prompt:
                  '针对当前4家RFQ供应商报价（价格、账期、MOQ与质量良率），应如何开展第二轮精准议价并设定主辅份额？',
              },
              {
                label: '断供与涨价风控预案',
                prompt:
                  '针对当前高危供应中断与大宗原材料涨价风险，提出可落地的安全库存、双源切换和锁价合同策略。',
              },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={aiLoading || !hasApiKey}
                onClick={() => {
                  setAiScenario(preset.label);
                  setAiPrompt(preset.prompt);
                  handleRunAi(preset.prompt);
                }}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <textarea
              rows={2}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="输入具体的采购管理问题或建模诊断需求..."
              className="flex-1 px-3.5 py-2.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F766E] resize-none leading-relaxed"
            />
            <button
              type="button"
              disabled={aiLoading || !hasApiKey}
              onClick={() => handleRunAi()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  正在推演诊断...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  {hasApiKey ? '生成智能诊断' : '请先配置 API-Key'}
                </>
              )}
            </button>
          </div>

          {aiError && (
            <div className="p-4 bg-[#BE123C]/8 border border-[#BE123C]/25 rounded-lg text-xs text-[#BE123C]">
              诊断请求未能完成：{aiError}
            </div>
          )}

          {aiResult && (
            <div className="pt-4 border-t border-slate-100 space-y-5">
              <div className="p-4 bg-[#0F766E]/6 border border-[#0F766E]/20 rounded-lg">
                <div className="text-xs font-semibold text-[#0F766E] mb-1">
                  核心诊断摘要
                </div>
                <p className="text-sm text-slate-800 leading-relaxed">
                  {aiResult.summary}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-slate-800">
                    关键量化洞察
                  </div>
                  <div className="space-y-2.5">
                    {aiResult.insights?.map((ins, i) => (
                      <div
                        key={i}
                        className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-lg text-xs"
                      >
                        <div className="flex items-center justify-between font-semibold text-slate-900 mb-1">
                          <span>{ins.title}</span>
                          <span className="text-[#0F766E] font-normal">
                            {ins.impactLevel}
                          </span>
                        </div>
                        <p className="text-slate-600 leading-relaxed">
                          {ins.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="text-xs font-semibold text-slate-800">
                    可执行优化与风控建议
                  </div>
                  <div className="space-y-2.5">
                    {aiResult.recommendations?.map((rec, i) => (
                      <div
                        key={i}
                        className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-lg text-xs"
                      >
                        <div className="flex items-center justify-between font-semibold text-slate-900 mb-1">
                          <span>{rec.action}</span>
                          <span className="text-[#B45309] font-normal">
                            {rec.priority}
                          </span>
                        </div>
                        <p className="text-slate-600 leading-relaxed">
                          {rec.rationale}
                        </p>
                        {rec.expectedEffect && (
                          <div className="mt-1.5 text-[#0F766E] font-medium">
                            预期收益：{rec.expectedEffect}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {aiResult.nextModule && (
                <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200/70 rounded-lg px-4 py-2.5">
                  建议后续联动实验：{aiResult.nextModule}
                </div>
              )}
            </div>
          )}
        </div>
      </SectionPanel>

      {/* Model Selection Dialog */}
      {modelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="model-settings-title"
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 shadow-xl"
          >
            <div className="flex items-center justify-between pb-5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <Settings className="w-5 h-5 text-slate-700" />
                <h3 id="model-settings-title" className="text-lg font-semibold text-slate-900">
                  大模型设置（浏览器直连调用）
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModelModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                aria-label="关闭弹窗"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6 pt-6">
              <div className="space-y-3">
                <label htmlFor="ai-api-key" className="text-sm font-semibold text-slate-800">
                  1. 手工输入 API-Key（必填，未配置前禁止调用）
                </label>
                <div className="relative">
                  <input
                    id="ai-api-key"
                    type={showApiKey ? 'text' : 'password'}
                    value={draftApiKeys[draftModel]}
                    onChange={(e) =>
                      setDraftApiKeys((prev) => ({ ...prev, [draftModel]: e.target.value }))
                    }
                    placeholder={AI_MODEL_OPTIONS.find(({ id }) => id === draftModel)?.keyPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full px-4 py-3.5 pr-12 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey((visible) => !visible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label={showApiKey ? '隐藏 API-Key' : '显示 API-Key'}
                  >
                    {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-sm font-semibold text-slate-800">2. 选择大模型</div>
                {AI_MODEL_OPTIONS.map((model) => {
                  const active = draftModel === model.id;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => setDraftModel(model.id)}
                      aria-pressed={active}
                      className={`w-full text-left px-5 py-4 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0F766E]/5 border-[#0F766E]'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <div className="text-base font-semibold text-slate-900">{model.name}</div>
                          <div className="text-xs sm:text-sm text-slate-500 font-mono-tabular mt-1.5 break-all">
                            {model.model} · {model.endpoint}
                          </div>
                        </div>
                        {active && <Check className="w-5 h-5 text-[#0F766E] shrink-0" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-start gap-2.5 p-4 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-500 leading-relaxed">
                <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-slate-400" />
                <p>
                  <span className="font-semibold text-slate-600">安全提示：</span>
                  API-Key 仅保存于当前浏览器会话（sessionStorage），由浏览器直接向所选模型官方接口发起 HTTPS 请求，不会经过或存储于第三方服务器。
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-5 mt-6 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setModelModalOpen(false)}
                className="px-5 py-2.5 text-sm font-medium text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                disabled={!draftApiKeys[draftModel].trim()}
                onClick={() => {
                  const normalizedKeys = {
                    'gemini-3-flash': draftApiKeys['gemini-3-flash'].trim(),
                    'deepseek-v4-pro': draftApiKeys['deepseek-v4-pro'].trim(),
                  };
                  setApiKeys(normalizedKeys);
                  setDraftApiKeys(normalizedKeys);
                  setConfirmedModel(draftModel);
                  setAiError(null);
                  try {
                    sessionStorage.setItem(
                      AI_SETTINGS_STORAGE_KEY,
                      JSON.stringify({ selectedModel: draftModel, apiKeys: normalizedKeys })
                    );
                  } catch {
                    // The active tab can still use the key in memory.
                  }
                  setModelModalOpen(false);
                }}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 disabled:cursor-not-allowed rounded-xl cursor-pointer"
              >
                3. 确认大模型
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const PythonPlotView: React.FC<{ plot: CapturedPlot }> = ({ plot }) => {
  const s = plot.series[0];
  if (!s || s.y.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-slate-400">
        No plottable data returned.
      </div>
    );
  }

  const w = 560;
  const h = 260;
  const pad = { top: 32, right: 24, bottom: 44, left: 56 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const lineColors = ['#0F766E', '#1D4ED8', '#D97706', '#BE123C'];
  const allLineY = plot.series
    .filter((ser) => ser.type === 'line')
    .flatMap((ser) => ser.y);
  const minY =
    s.type === 'line'
      ? Math.floor(Math.min(...(allLineY.length ? allLineY : s.y)) * 0.95)
      : 0;
  const maxY = Math.ceil(
    Math.max(...(s.type === 'line' && allLineY.length ? allLineY : s.y), 1) * 1.1
  );
  const toY = (v: number) =>
    pad.top + plotH - ((v - minY) / (maxY - minY || 1)) * plotH;

  const isNumericX =
    s.type !== 'bar' && s.x.every((v) => typeof v === 'number');
  const numXs = isNumericX ? (s.x as number[]) : [];
  const minX = isNumericX ? Math.min(...numXs) : 0;
  const maxX = isNumericX ? Math.max(...numXs) : Math.max(1, s.x.length - 1);
  const toXNum = (val: number) =>
    pad.left + ((val - minX) / (maxX - minX || 1)) * plotW;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-slate-900">
          {plot.title || 'Python Output Chart'}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
          {plot.series.map((ser, idx) => (
            <span key={idx} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs inline-block"
                style={{ backgroundColor: lineColors[idx % lineColors.length] }}
              />
              {ser.label}
            </span>
          ))}
          {plot.vlines.map((vl, idx) => (
            <span key={idx} className="inline-flex items-center gap-1.5">
              <span
                className="w-3 h-0.5 inline-block"
                style={{ backgroundColor: vl.color || '#BE123C' }}
              />
              {vl.label}
            </span>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto bg-white rounded-lg border border-slate-200/70">
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const y = pad.top + plotH * (1 - t);
          const v = minY + (maxY - minY) * t;
          return (
            <g key={i}>
              <line
                x1={pad.left}
                y1={y}
                x2={w - pad.right}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                {v.toFixed(v >= 100 ? 0 : 1)}
              </text>
            </g>
          );
        })}

        {s.type === 'bar' &&
          s.x.map((lbl, idx) => {
            const slotW = plotW / s.x.length;
            const barW = Math.min(48, slotW * 0.56);
            const cx = pad.left + idx * slotW + slotW / 2;
            const yTop = toY(s.y[idx]);
            const barH = Math.max(0, pad.top + plotH - yTop);
            return (
              <g key={idx}>
                <rect
                  x={cx - barW / 2}
                  y={yTop}
                  width={barW}
                  height={barH}
                  rx="3"
                  fill="#0F766E"
                  fillOpacity="0.86"
                />
                <text
                  x={cx}
                  y={Math.max(pad.top + 10, yTop - 5)}
                  textAnchor="middle"
                  className="fill-slate-700 text-[10px] font-mono font-semibold"
                >
                  {s.y[idx].toLocaleString(undefined, { maximumFractionDigits: 1 })}
                </text>
                <text
                  x={cx}
                  y={h - 20}
                  textAnchor="middle"
                  className="fill-slate-600 text-[10px]"
                >
                  {String(lbl)}
                </text>
              </g>
            );
          })}

        {s.type === 'hist' &&
          s.y.map((cnt, idx) => {
            const barW = plotW / s.y.length;
            const x = pad.left + idx * barW + 1.5;
            const yTop = toY(cnt);
            const barH = Math.max(0, pad.top + plotH - yTop);
            return (
              <rect
                key={idx}
                x={x}
                y={yTop}
                width={Math.max(2, barW - 3)}
                height={barH}
                rx="2"
                fill="#0F766E"
                fillOpacity="0.8"
              />
            );
          })}

        {s.type === 'line' &&
          plot.series
            .filter((ser) => ser.type === 'line' && ser.y.length > 0)
            .map((ser, serIdx) => {
              const serNumericX = ser.x.every((v) => typeof v === 'number');
              return (
                <path
                  key={serIdx}
                  d={ser.y
                    .map((yVal, idx) => {
                      const xPos =
                        isNumericX && serNumericX
                          ? toXNum(Number(ser.x[idx]))
                          : pad.left + (idx / Math.max(1, ser.y.length - 1)) * plotW;
                      return `${idx === 0 ? 'M' : 'L'} ${xPos.toFixed(1)} ${toY(yVal).toFixed(1)}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke={lineColors[serIdx % lineColors.length]}
                  strokeWidth="2.4"
                />
              );
            })}

        {isNumericX &&
          [0, 0.25, 0.5, 0.75, 1].map((t, i) => {
            const val = minX + (maxX - minX) * t;
            return (
              <text
                key={i}
                x={pad.left + plotW * t}
                y={h - 20}
                textAnchor="middle"
                className="fill-slate-500 text-[10px] font-mono"
              >
                {val.toFixed(val >= 100 ? 0 : 1)}
              </text>
            );
          })}

        {isNumericX &&
          plot.vlines.map((vl, idx) => {
            const vx = Math.min(w - pad.right, Math.max(pad.left, toXNum(vl.x)));
            return (
              <g key={idx}>
                <line
                  x1={vx}
                  y1={pad.top}
                  x2={vx}
                  y2={pad.top + plotH}
                  stroke={vl.color || '#BE123C'}
                  strokeWidth="1.6"
                  strokeDasharray="4 3"
                />
              </g>
            );
          })}

        {/* English X & Y Axis Labels */}
        <text
          x={pad.left + plotW / 2}
          y={h - 4}
          textAnchor="middle"
          className="fill-slate-600 text-[10px] font-medium"
        >
          {plot.xlabel || 'X'}
        </text>
        <text
          x={14}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
          className="fill-slate-600 text-[10px] font-medium"
        >
          {plot.ylabel || 'Value'}
        </text>
      </svg>
    </div>
  );
};

