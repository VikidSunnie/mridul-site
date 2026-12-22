# Munim
Audit and GST workspace with a ledger analyser. All data is made up.

    npm install
    npm run dev          # http://localhost:3000
    npm run build:demo   # one folder in demo/dist, used by the website

- `src/engine/` holds the ledger, tests, risk map, sampling, GST matching and findings. No AI is involved.
- `src/ai/agent.ts` is an optional Gemini agent that calls that engine. It has not been run against the live model yet and the route has no rate limit, so keep it local until both are done.
