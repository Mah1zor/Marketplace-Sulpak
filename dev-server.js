import express from 'express';
import { handler as checkoutHandler } from './netlify/functions/checkout.js';
import { handler as getStatsHandler } from './netlify/functions/get-stats.js';
import { spawn } from 'child_process';
import path from 'path';

const app = express();
app.use(express.json());

const netlifyAdapter = (handler) => async (req, res) => {
  const event = {
    httpMethod: req.method,
    body: JSON.stringify(req.body),
    headers: req.headers,
    queryStringParameters: req.query
  };
  const context = {};
  
  try {
    const result = await handler(event, context);
    res.status(result.statusCode || 200);
    if (result.headers) {
      for (const [key, value] of Object.entries(result.headers)) {
        res.setHeader(key, value);
      }
    }
    res.send(result.body);
  } catch (err) {
    console.error("Express Netlify Adapter error:", err);
    res.status(500).json({ error: "Netlify function adapter error: " + err.message });
  }
};

app.post('/checkout', netlifyAdapter(checkoutHandler));
app.post('/get-stats', netlifyAdapter(getStatsHandler));

app.get('/', (req, res) => {
  res.json({ status: "ok", message: "Sulpak Netlify functions local dev server" });
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`\n🚀 API Server running on port ${PORT} (hosting Netlify Functions)`);
  console.log(`👉 Proxy configured: Vite requests on /api/* will route here.`);
  
  console.log('\n🎨 Starting Vite Dev Server...');
  
  const isWindows = process.platform === 'win32';
  const npmCmd = isWindows ? '.\\.node-portable\\npm.cmd' : 'npm';
  
  const viteProcess = spawn(npmCmd, ['run', 'vite-dev'], { 
    stdio: 'inherit',
    shell: true
  });
  
  viteProcess.on('close', (code) => {
    console.log(`Vite server closed with code ${code}`);
    process.exit(code);
  });
});
