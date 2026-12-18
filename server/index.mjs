import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

/**
 * QUEUEWISE 2.0 — Secure Server-Side AI Proxy
 * Reads AI credentials strictly from server environment variables.
 * Never exposes API keys to the frontend.
 * Enforces role-based authorization before supplying outlet analytics context.
 */

const PORT = Number(process.env.PORT || 8787);
const AI_PROVIDER = (process.env.AI_PROVIDER || 'none').toLowerCase();

function loadDotEnvServer() {
  const envPath = path.resolve(process.cwd(), '.env.server');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx <= 0) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadDotEnvServer();

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

async function verifyAuthorization(req, body) {
  const role = body?.actor?.role;
  const allowedRoles = ['canteen_manager', 'franchise_owner', 'platform_admin'];
  if (!role || !allowedRoles.includes(role)) {
    return { ok: false, status: 403, reason: 'Students and unauthenticated callers cannot access private outlet AI analytics.' };
  }

  // If Supabase Service Role is configured and a Bearer token is supplied, verify JWT + membership
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const authHeader = req.headers.authorization || '';
  if (supabaseUrl && serviceKey && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: serviceKey },
    });
    if (!userRes.ok) {
      return { ok: false, status: 401, reason: 'Invalid or expired Supabase session token.' };
    }
    const user = await userRes.json();
    // Verify organization membership when organizationId is provided
    if (body?.context?.organizationId && role !== 'platform_admin') {
      const memRes = await fetch(
        `${supabaseUrl}/rest/v1/memberships?user_id=eq.${user.id}&organization_id=eq.${body.context.organizationId}&is_active=eq.true&select=role`,
        { headers: { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey } }
      );
      const memberships = memRes.ok ? await memRes.json() : [];
      if (!Array.isArray(memberships) || memberships.length === 0) {
        return { ok: false, status: 403, reason: 'Organization isolation check failed: caller is not an active member of this organization.' };
      }
    }
  }

  return { ok: true };
}

function buildSystemPrompt(context) {
  return [
    'You are QUEUEWISE INTELLIGENCE, an AI decision-support analyst for college canteen queues.',
    'Rules you MUST follow:',
    '1. Never invent historical data or metrics not present in the provided outlet context.',
    '2. Clearly distinguish OBSERVED FACTS (from context) from AI HYPOTHESES.',
    '3. Never promise a guaranteed reduction in waiting time without evidence.',
    '4. Respect the IPS algorithm: Wait = (Students Ahead * Average Service Time) / Active Counters (Low: 0-3 min, Moderate: >3-7 min, High: >7 min).',
    '5. When recommending staffing or process changes, frame them as optional operator investigations, never claim they are already implemented.',
    '6. Return JSON with keys: "summary" (string), "observedFacts" (string[]), "hypotheses" (string[]), and "recommendations" (array of objects with identifiedProblem, supportingData, suggestedAction, expectedImpact, confidenceLevel, howToMeasure).',
    `Authorized Outlet Context:\n${JSON.stringify(context, null, 2)}`,
  ].join('\n');
}

async function callOpenAI(question, context) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY not configured');
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.25,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: buildSystemPrompt(context) },
        { role: 'user', content: question },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI upstream error (${response.status})`);
  }
  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  return JSON.parse(content);
}

async function callGemini(question, context) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not configured');
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${buildSystemPrompt(context)}\n\nOperator Question: ${question}` }],
          },
        ],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.25 },
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini upstream error (${response.status})`);
  }
  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  return JSON.parse(text);
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 204, {});
  }

  if (req.url === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, {
      status: 'ok',
      providerConfigured: AI_PROVIDER !== 'none' && Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY),
      provider: AI_PROVIDER,
      timestamp: new Date().toISOString(),
    });
  }

  if (req.url === '/api/ai/analyze' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const auth = await verifyAuthorization(req, body);
      if (!auth.ok) {
        return sendJson(res, auth.status, { error: auth.reason });
      }

      const question = String(body?.question || '').trim().slice(0, 1200);
      if (!question) {
        return sendJson(res, 400, { error: 'Question is required.' });
      }

      const provider = (process.env.AI_PROVIDER || 'none').toLowerCase();
      if (provider === 'openai' && process.env.OPENAI_API_KEY) {
        const result = await callOpenAI(question, body.context);
        return sendJson(res, 200, { provider: 'openai', isFallback: false, ...result });
      }
      if (provider === 'gemini' && process.env.GEMINI_API_KEY) {
        const result = await callGemini(question, body.context);
        return sendJson(res, 200, { provider: 'gemini', isFallback: false, ...result });
      }

      return sendJson(res, 503, {
        error: 'External AI provider is not configured on server. Client should use deterministic rule-based fallback.',
        fallbackRequired: true,
      });
    } catch (err) {
      return sendJson(res, 502, {
        error: err instanceof Error ? err.message : 'AI provider failure',
        fallbackRequired: true,
      });
    }
  }

  return sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`[QUEUEWISE AI Server] Listening on http://localhost:${PORT} (provider=${AI_PROVIDER})`);
});
