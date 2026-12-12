import { PYTHON_HARNESS } from './pythonHarness';

export interface PythonPlotSeries {
  type: 'bar' | 'line' | 'hist';
  x: (string | number)[];
  y: number[];
  label: string;
  binEdges?: number[];
}

export interface PythonCapturedPlot {
  title: string;
  xlabel: string;
  ylabel: string;
  series: PythonPlotSeries[];
  vlines: { x: number; label: string; color: string }[];
}

export interface PythonRunOutput {
  stdout: string;
  stderr: string;
  plots: PythonCapturedPlot[];
}

export type PythonEngine = 'server' | 'browser';

export interface PythonExecution {
  output: PythonRunOutput;
  engine: PythonEngine;
}

const PYODIDE_VERSION = '0.26.4';
const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

interface PyodideRuntime {
  runPythonAsync: (code: string) => Promise<unknown>;
}

declare global {
  interface Window {
    loadPyodide?: (options: { indexURL: string }) => Promise<PyodideRuntime>;
  }
}

let runtimePromise: Promise<PyodideRuntime> | null = null;
let harnessLoaded = false;

/** 浏览器端加载 Pyodide 运行时（首次约需下载数 MB，之后走浏览器缓存） */
function loadRuntime(): Promise<PyodideRuntime> {
  if (!runtimePromise) {
    runtimePromise = (async () => {
      if (!window.loadPyodide) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement('script');
          script.src = `${PYODIDE_INDEX_URL}pyodide.js`;
          script.async = true;
          script.onload = () => resolve();
          script.onerror = () => reject(new Error('无法下载浏览器 Python 运行时'));
          document.head.appendChild(script);
        });
      }
      const loader = window.loadPyodide;
      if (!loader) throw new Error('浏览器 Python 运行时不可用');
      return loader({ indexURL: PYODIDE_INDEX_URL });
    })().catch((error) => {
      runtimePromise = null;
      throw error;
    });
  }
  return runtimePromise;
}

function normalizeOutput(raw: unknown): PythonRunOutput {
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : {};
  return {
    stdout: typeof parsed?.stdout === 'string' ? parsed.stdout : '',
    stderr: typeof parsed?.stderr === 'string' ? parsed.stderr : '',
    plots: Array.isArray(parsed?.plots) ? parsed.plots : [],
  };
}

/** 在浏览器内直接用 Pyodide 执行 Python，发布到静态站点后依然可用 */
export async function runPythonInBrowser(code: string): Promise<PythonRunOutput> {
  const pyodide = await loadRuntime();
  if (!harnessLoaded) {
    await pyodide.runPythonAsync(PYTHON_HARNESS);
    harnessLoaded = true;
  }
  const raw = await pyodide.runPythonAsync(`__scpro_run(${JSON.stringify(code)})`);
  return normalizeOutput(raw);
}

/** 优先调用项目自带的 Python 执行接口；接口不存在（部署为静态站点）时返回 null 以便回退 */
async function runOnServer(code: string): Promise<PythonRunOutput | null> {
  const candidates = Array.from(
    new Set([
      '/api/python/run',
      `${import.meta.env.BASE_URL.replace(/\/$/, '')}/api/python/run`,
    ])
  );

  for (const endpoint of candidates) {
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
    } catch {
      continue;
    }

    const rawText = await response.text();
    let data: { error?: string; stdout?: string; stderr?: string; plots?: PythonCapturedPlot[] } | null =
      null;
    try {
      data = rawText ? JSON.parse(rawText) : null;
    } catch {
      continue;
    }

    if (!response.ok) {
      if (response.status === 400 && typeof data?.error === 'string') {
        throw new Error(data.error);
      }
      continue;
    }
    if (!data || typeof data.stdout !== 'string') continue;

    return {
      stdout: data.stdout,
      stderr: data.stderr ?? '',
      plots: Array.isArray(data.plots) ? data.plots : [],
    };
  }

  return null;
}

/** 统一入口：本地后端优先，缺失时自动切换到浏览器 Python 引擎 */
export async function executePython(code: string): Promise<PythonExecution> {
  const serverOutput = await runOnServer(code);
  if (serverOutput) {
    return { output: serverOutput, engine: 'server' };
  }
  try {
    return { output: await runPythonInBrowser(code), engine: 'browser' };
  } catch (error) {
    const reason = error instanceof Error ? error.message : '未知错误';
    throw new Error(
      `本地执行服务不可用，浏览器 Python 运行时也加载失败（${reason}）。请检查网络后重试，或使用 npm run dev 启动带后端的服务。`
    );
  }
}
