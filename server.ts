import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { execFile } from "child_process";
import { existsSync } from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const isProd = process.env.NODE_ENV === "production";
const localPythonPath = path.resolve(
  __dirname,
  ".python",
  process.platform === "win32" ? "python.exe" : "bin/python3"
);
const pythonExecutable =
  process.env.PYTHON_EXECUTABLE ||
  (existsSync(localPythonPath)
    ? localPythonPath
    : process.platform === "win32"
    ? "python"
    : "python3");

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.post("/api/python/run", (req, res) => {
    const { code } = req.body ?? {};
    if (!code || typeof code !== "string") {
      res.status(400).json({ error: "请提供需要执行的 Python 代码。" });
      return;
    }
    if (code.length > 25000) {
      res.status(400).json({ error: "代码长度超出单次运行限制。" });
      return;
    }

    const harness = `
import sys, types, math, random, json, io, traceback

class _Vec(list):
    def _bin(self, other, fn):
        if isinstance(other, (list, tuple)):
            return _Vec(fn(a, b) for a, b in zip(self, other))
        return _Vec(fn(a, other) for a in self)
    def _rbin(self, other, fn):
        if isinstance(other, (list, tuple)):
            return _Vec(fn(b, a) for a, b in zip(self, other))
        return _Vec(fn(other, a) for a in self)
    def __add__(self, o): return self._bin(o, lambda a, b: a + b)
    def __radd__(self, o): return self._rbin(o, lambda a, b: a + b)
    def __sub__(self, o): return self._bin(o, lambda a, b: a - b)
    def __rsub__(self, o): return self._rbin(o, lambda a, b: a - b)
    def __mul__(self, o): return self._bin(o, lambda a, b: a * b)
    def __rmul__(self, o): return self._rbin(o, lambda a, b: a * b)
    def __truediv__(self, o): return self._bin(o, lambda a, b: a / b if b != 0 else 0.0)
    def __rtruediv__(self, o): return self._rbin(o, lambda a, b: a / b if b != 0 else 0.0)
    def __gt__(self, o): return self._bin(o, lambda a, b: 1.0 if a > b else 0.0)
    def __ge__(self, o): return self._bin(o, lambda a, b: 1.0 if a >= b else 0.0)
    def __lt__(self, o): return self._bin(o, lambda a, b: 1.0 if a < b else 0.0)
    def __le__(self, o): return self._bin(o, lambda a, b: 1.0 if a <= b else 0.0)

# --- numpy shim ---
np_mod = types.ModuleType("numpy")
np_rand = types.ModuleType("numpy.random")
def _np_seed(s=0): random.seed(int(s))
def _np_normal(loc=0.0, scale=1.0, size=None):
    if size is None: return random.gauss(loc, scale)
    return _Vec(random.gauss(loc, scale) for _ in range(int(size)))
np_rand.seed = _np_seed
np_rand.normal = _np_normal
np_mod.random = np_rand
np_mod.array = lambda x: _Vec(x)
np_mod.linspace = lambda a, b, n=50: _Vec(a + (b - a) * i / max(1, int(n) - 1) for i in range(int(n)))
np_mod.arange = lambda a, b=None, step=1: _Vec(range(int(a), int(b), int(step))) if b is not None else _Vec(range(int(a)))
def _np_maximum(a, b):
    if isinstance(b, (list, tuple)): return _Vec(max(a, x) for x in b) if not isinstance(a, (list, tuple)) else _Vec(max(x, y) for x, y in zip(a, b))
    if isinstance(a, (list, tuple)): return _Vec(max(x, b) for x in a)
    return max(a, b)
def _np_minimum(a, b):
    if isinstance(b, (list, tuple)): return _Vec(min(a, x) for x in b) if not isinstance(a, (list, tuple)) else _Vec(min(x, y) for x, y in zip(a, b))
    if isinstance(a, (list, tuple)): return _Vec(min(x, b) for x in a)
    return min(a, b)
np_mod.maximum = _np_maximum
np_mod.minimum = _np_minimum
np_mod.mean = lambda x: sum(x) / max(1, len(x))
np_mod.std = lambda x: math.sqrt(sum((v - sum(x)/max(1,len(x)))**2 for v in x) / max(1, len(x)))
def _np_percentile(x, q):
    s = sorted(x)
    if not s: return 0.0
    idx = (len(s) - 1) * (q / 100.0)
    lo, hi = int(math.floor(idx)), int(math.ceil(idx))
    if lo == hi: return s[lo]
    return s[lo] + (s[hi] - s[lo]) * (idx - lo)
np_mod.percentile = _np_percentile
np_mod.sqrt = lambda x: _Vec(math.sqrt(max(0, v)) for v in x) if isinstance(x, (list, tuple)) else math.sqrt(max(0, x))
np_mod.exp = lambda x: _Vec(math.exp(v) for v in x) if isinstance(x, (list, tuple)) else math.exp(x)
sys.modules["numpy"] = np_mod
sys.modules["numpy.random"] = np_rand

# --- scipy.stats shim ---
scipy_mod = types.ModuleType("scipy")
stats_mod = types.ModuleType("scipy.stats")
class _Norm:
    @staticmethod
    def ppf(p):
        p = min(0.9999, max(0.0001, float(p)))
        t = math.sqrt(-2.0 * math.log(p if p < 0.5 else 1.0 - p))
        z = t - (2.515517 + 0.802853*t + 0.010328*t*t) / (1.0 + 1.432788*t + 0.189269*t*t + 0.001308*t*t*t)
        return -z if p < 0.5 else z
    @staticmethod
    def pdf(x):
        if isinstance(x, (list, tuple)): return _Vec(math.exp(-0.5*v*v)/math.sqrt(2*math.pi) for v in x)
        return math.exp(-0.5*x*x)/math.sqrt(2*math.pi)
    @staticmethod
    def cdf(x):
        return 0.5 * (1.0 + math.erf(x / math.sqrt(2.0)))
stats_mod.norm = _Norm()
scipy_mod.stats = stats_mod
sys.modules["scipy"] = scipy_mod
sys.modules["scipy.stats"] = stats_mod

# --- pulp shim ---
pulp_mod = types.ModuleType("pulp")
pulp_mod.LpMinimize = 1
pulp_mod.LpMaximize = -1
pulp_mod.LpStatus = {1: "Optimal", 0: "Not Solved", -1: "Infeasible"}
class _LpExpr:
    def __init__(self, terms=None, const=0.0):
        self.terms = dict(terms or {})
        self.const = float(const)
    def __add__(self, o):
        res = _LpExpr(self.terms, self.const)
        if isinstance(o, _LpExpr):
            for k, v in o.terms.items(): res.terms[k] = res.terms.get(k, 0.0) + v
            res.const += o.const
        elif isinstance(o, _LpVar):
            res.terms[o.name] = res.terms.get(o.name, 0.0) + 1.0
        else:
            res.const += float(o)
        return res
    def __radd__(self, o): return self.__add__(o)
    def __mul__(self, o):
        f = float(o)
        return _LpExpr({k: v*f for k, v in self.terms.items()}, self.const*f)
    def __rmul__(self, o): return self.__mul__(o)
    def __le__(self, o): return _LpCons(self, "<=", o)
    def __ge__(self, o): return _LpCons(self, ">=", o)
    def __eq__(self, o): return _LpCons(self, "==", o)
class _LpCons:
    def __init__(self, lhs, op, rhs):
        self.lhs = lhs if isinstance(lhs, _LpExpr) else _LpExpr({lhs.name: 1.0} if isinstance(lhs, _LpVar) else {}, 0.0 if isinstance(lhs, _LpVar) else float(lhs))
        self.op = op
        self.rhs = float(rhs)
class _LpVar:
    def __init__(self, name, low=0.0, up=None):
        self.name = name
        self.low = low if low is not None else 0.0
        self.up = up
        self.varValue = 0.0
    def __mul__(self, o): return _LpExpr({self.name: float(o)})
    def __rmul__(self, o): return _LpExpr({self.name: float(o)})
    def __add__(self, o): return _LpExpr({self.name: 1.0}) + o
    def __radd__(self, o): return _LpExpr({self.name: 1.0}) + o
    def __le__(self, o): return _LpCons(self, "<=", o)
    def __ge__(self, o): return _LpCons(self, ">=", o)
    def __eq__(self, o): return _LpCons(self, "==", o)
class _LpVarFactory:
    @staticmethod
    def dicts(prefix, keys, lowBound=0, upBound=None, cat="Continuous"):
        return {k: _LpVar(f"{prefix}_{k}", lowBound, upBound) for k in keys}
pulp_mod.LpVariable = _LpVarFactory()
pulp_mod.lpSum = lambda seq: sum(seq, _LpExpr())
_LAST_ALLOC = {}
class _LpProblem:
    def __init__(self, name="LP", sense=1):
        self.name = name
        self.sense = sense
        self.objective = _LpExpr()
        self.constraints = []
        self.status = 0
        self.vars = {}
    def __iadd__(self, item):
        if isinstance(item, tuple): item = item[0]
        if isinstance(item, _LpCons):
            self.constraints.append(item)
            for k in item.lhs.terms:
                self.vars.setdefault(k, None)
        elif isinstance(item, (_LpExpr, _LpVar)):
            self.objective = item if isinstance(item, _LpExpr) else _LpExpr({item.name: 1.0})
        return self
    def solve(self):
        global _LAST_ALLOC
        names = list(self.objective.terms.keys())
        bounds = {n: [0.0, 1e12] for n in names}
        demand = 0.0
        ppm_coeffs = {}
        ppm_limit = None
        for c in self.constraints:
            terms = c.lhs.terms
            if len(terms) == 1:
                k, coef = next(iter(terms.items()))
                if c.op == "<=" and coef > 0:
                    bounds.setdefault(k, [0.0, 1e12])[1] = min(bounds[k][1], c.rhs / coef)
                elif c.op == ">=" and coef > 0:
                    bounds.setdefault(k, [0.0, 1e12])[0] = max(bounds[k][0], c.rhs / coef)
            elif len(terms) == len(names) and c.op == "==":
                demand = c.rhs
            elif len(terms) == len(names) and c.op == "<=":
                ppm_coeffs = terms
                ppm_limit = c.rhs
        prices = {n: self.objective.terms.get(n, 0.0) for n in names}
        alloc = {n: 0.0 for n in names}
        rem = demand
        for n in sorted(names, key=lambda k: prices[k]):
            give = min(rem, bounds[n][1])
            alloc[n] = give
            rem -= give
        if rem > 1e-6:
            self.status = -1
            return self.status
        if ppm_limit is not None and ppm_coeffs:
            for _ in range(5000):
                cur_ppm = sum(ppm_coeffs.get(n, 0.0) * alloc[n] for n in names)
                if cur_ppm <= ppm_limit + 1e-6:
                    break
                high_cands = [n for n in names if alloc[n] > 1e-6]
                if not high_cands: break
                hi = max(high_cands, key=lambda n: ppm_coeffs.get(n, 0.0))
                low_cands = [n for n in names if alloc[n] < bounds[n][1] - 1e-6 and ppm_coeffs.get(n, 0.0) < ppm_coeffs.get(hi, 0.0)]
                if not low_cands: break
                lo = min(low_cands, key=lambda n: (prices[n] - prices[hi]) / max(1e-9, ppm_coeffs[hi] - ppm_coeffs[n]))
                step = min(25.0, alloc[hi], bounds[lo][1] - alloc[lo])
                if step <= 1e-6: break
                alloc[hi] -= step
                alloc[lo] += step
            if sum(ppm_coeffs.get(n, 0.0) * alloc[n] for n in names) > ppm_limit + 1e-3:
                self.status = -1
                return self.status
        self._alloc = alloc
        _LAST_ALLOC = alloc
        self.status = 1
        f = sys._getframe(1)
        for scope in (f.f_locals, f.f_globals):
            for v in list(scope.values()):
                if isinstance(v, dict):
                    for sub in v.values():
                        if isinstance(sub, _LpVar) and sub.name in alloc:
                            sub.varValue = alloc[sub.name]
        return self.status
pulp_mod.LpProblem = _LpProblem
pulp_mod.value = lambda expr: sum(expr.terms.get(k, 0.0) * v for k, v in _LAST_ALLOC.items()) if isinstance(expr, _LpExpr) else 0.0
sys.modules["pulp"] = pulp_mod

# --- matplotlib.pyplot shim ---
_PLOTS = []
_CUR_PLOT = None
def _ensure_plot():
    global _CUR_PLOT
    if _CUR_PLOT is None:
        _CUR_PLOT = {"title": "", "xlabel": "", "ylabel": "", "series": [], "vlines": []}
    return _CUR_PLOT

mpl_mod = types.ModuleType("matplotlib")
plt_mod = types.ModuleType("matplotlib.pyplot")
def _plt_figure(*args, **kwargs):
    global _CUR_PLOT
    _CUR_PLOT = {"title": "", "xlabel": "", "ylabel": "", "series": [], "vlines": []}
plt_mod.figure = _plt_figure
plt_mod.title = lambda t, **kw: _ensure_plot().__setitem__("title", str(t))
plt_mod.xlabel = lambda t, **kw: _ensure_plot().__setitem__("xlabel", str(t))
plt_mod.ylabel = lambda t, **kw: _ensure_plot().__setitem__("ylabel", str(t))
plt_mod.legend = lambda *a, **kw: None
plt_mod.grid = lambda *a, **kw: None
plt_mod.tight_layout = lambda *a, **kw: None
def _plt_bar(x, height, label=None, **kw):
    p = _ensure_plot()
    p["series"].append({"type": "bar", "x": [str(v) for v in x], "y": [float(v) for v in height], "label": str(label or "Allocation")})
def _plt_plot(x, y=None, label=None, **kw):
    p = _ensure_plot()
    if y is None:
        y = x
        x = list(range(len(y)))
    p["series"].append({"type": "line", "x": [float(v) if isinstance(v, (int, float)) else str(v) for v in x], "y": [float(v) for v in y], "label": str(label or "Series")})
def _plt_hist(x, bins=18, label=None, **kw):
    p = _ensure_plot()
    vals = [float(v) for v in x]
    if not vals: return
    lo, hi = min(vals), max(vals)
    span = max(1e-6, hi - lo)
    nb = int(bins)
    step = span / nb
    counts = [0] * nb
    for v in vals:
        idx = min(nb - 1, int((v - lo) / step))
        counts[idx] += 1
    centers = [round(lo + (i + 0.5) * step, 2) for i in range(nb)]
    p["series"].append({"type": "hist", "x": centers, "y": counts, "label": str(label or "Frequency"), "binEdges": [round(lo + i * step, 2) for i in range(nb + 1)]})
def _plt_axvline(x, label=None, color=None, **kw):
    p = _ensure_plot()
    p["vlines"].append({"x": float(x), "label": str(label or f"x={x:.1f}"), "color": str(color or "#BE123C")})
def _plt_show():
    global _CUR_PLOT
    if _CUR_PLOT is not None and (_CUR_PLOT["series"] or _CUR_PLOT["title"]):
        _PLOTS.append(_CUR_PLOT)
        _CUR_PLOT = None
plt_mod.bar = _plt_bar
plt_mod.plot = _plt_plot
plt_mod.hist = _plt_hist
plt_mod.axvline = _plt_axvline
plt_mod.show = _plt_show
mpl_mod.pyplot = plt_mod
sys.modules["matplotlib"] = mpl_mod
sys.modules["matplotlib.pyplot"] = plt_mod

_buf = io.StringIO()
_old_out = sys.stdout
sys.stdout = _buf
_err = ""
try:
    _user_code = sys.stdin.read()
    exec(compile(_user_code, "<procurement_lab>", "exec"), {})
    if _CUR_PLOT is not None and (_CUR_PLOT["series"] or _CUR_PLOT["title"]):
        _PLOTS.append(_CUR_PLOT)
except Exception:
    _err = traceback.format_exc()
finally:
    sys.stdout = _old_out

print(json.dumps({"stdout": _buf.getvalue(), "stderr": _err, "plots": _PLOTS}, ensure_ascii=False))
`;

    const child = execFile(
      pythonExecutable,
      ["-I", "-c", harness],
      { timeout: 4000, maxBuffer: 1024 * 1024, env: { PATH: process.env.PATH || "/usr/bin:/bin" } },
      (err, stdout, stderr) => {
        if (err && !stdout) {
          const errorCode = (err as NodeJS.ErrnoException).code;
          const message =
            errorCode === "ENOENT"
              ? "未找到 Python 解释器，请配置 PYTHON_EXECUTABLE 或在项目 .python 目录中安装运行时。"
              : stderr || err.message || "Python 执行超时或出错";
          res.status(500).json({ error: message });
          return;
        }
        try {
          const parsed = JSON.parse(stdout.trim());
          res.json(parsed);
        } catch {
          res.json({ stdout: stdout || "", stderr: stderr || (err ? err.message : ""), plots: [] });
        }
      }
    );

    child.stdin?.write(code);
    child.stdin?.end();
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Procurement Lab Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
