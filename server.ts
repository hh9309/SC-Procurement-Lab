import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { execFile } from "child_process";
import { existsSync } from "fs";
import { PYTHON_HARNESS } from "./src/lib/pythonHarness";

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

// 预置替身库与浏览器 Pyodide 引擎共用同一份源码，保证两端结果一致
const harness = `${PYTHON_HARNESS}
print(__scpro_run(sys.stdin.read()))
`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get("/api/python/status", (_req, res) => {
    res.json({ available: true, engine: "local-python", executable: pythonExecutable });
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

    const child = execFile(
      pythonExecutable,
      ["-I", "-c", harness],
      { timeout: 8000, maxBuffer: 1024 * 1024, env: { PATH: process.env.PATH || "/usr/bin:/bin" } },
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

  // 接口统一返回 JSON 错误，避免前端把 HTML 错误页当作响应体解析
  app.use(
    "/api",
    (
      err: { status?: number; message?: string },
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      const status = typeof err?.status === "number" ? err.status : 500;
      res.status(status).json({ error: err?.message || "服务端请求处理失败。" });
    }
  );

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (!existsSync(distPath)) {
      console.warn(`未找到构建产物 ${distPath}，请先执行 npm run build。`);
    }
    app.use(express.static(distPath));
    app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
      if (req.method !== "GET" && req.method !== "HEAD") {
        next();
        return;
      }
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Procurement Lab Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
