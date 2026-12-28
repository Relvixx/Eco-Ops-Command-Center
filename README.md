# Eco-Ops Command Center

**Gamified sustainability dashboard · React / TypeScript**

A secondary software-engineering portfolio project by Rahul Chaudhari. Eco-Ops turns self-reported everyday activities into a tactical base-health score and an optional AI-assisted suggestion. It demonstrates state-driven UI, local persistence, and graceful fallback when a network integration is unavailable.

[Project deployment](https://eco-ops-command-center.vercel.app) · [Source](src/) · [Tests](tests/)

> [!NOTE]
> Base Health (HP) is a game score, not a measurement of kilograms of greenhouse-gas emissions, a validated carbon-footprint calculator, or proof of environmental outcomes.

## System overview

```mermaid
flowchart LR
    A["Activity form"] --> B["HP rules and streak engine"]
    B --> C["React state"]
    C --> D["Mission dashboard"]
    C --> E["Browser local storage"]
    C --> F["Optional APEX request"]
    F --> G["Vercel serverless function"]
    G --> H["Gemini / Groq"]
    H --> G
    G --> F
    F --> I["Local fallback tips"]
    F --> D
    I --> D
```

| Capability | Implementation |
|---|---|
| Activity logging | 12 preset activities across transport, food, energy and offsets |
| Base health | Clamped 0–150 HP, five health states, distance-based game scoring and streaks |
| Mission history | Newest-first entries, browser local storage with validation and a 100-entry limit |
| APEX advisor | Server-side provider attempts, client timeout and rotating offline suggestions |
| Demo mode | Sample session with 62 HP and three logs; does not replace real saved progress |
| UI | Tailwind CSS, Framer Motion, responsive dashboard, reduced-motion CSS |

## Run locally

Use Node.js 24 and npm.

```bash
git clone https://github.com/Relvixx/Eco-Ops-Command-Center.git
cd Eco-Ops-Command-Center
npm ci
npm run dev
```

Open the URL printed by Vite (normally port 3000). The dashboard and offline advisor do **not** require API credentials. Plain Vite serves the frontend only; if the serverless endpoint is unavailable, the client uses local suggestions.

### Optional APEX integration

For Vercel's local serverless runtime, use `vercel dev` with your own configured Vercel project. For deployment, configure optional server-side environment variables in your own project settings. The [environment example](.env.example) documents:

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Primary provider credential |
| `GROQ_API_KEY` | Secondary provider credential |
| `GEMINI_MODEL`, `GROQ_MODEL` | Optional model overrides selected for your enabled provider account |

Never expose keys using a `VITE_` prefix or commit secret files. The original provider model defaults are retained for compatibility; live availability is not guaranteed and can be overridden. The advisor sends the base score and up to three recent activity labels/categories/HP changes to the server and configured AI provider. It does not send local log IDs or timestamps.

## Repository map

| Location | Responsibility |
|---|---|
| [src/components](src/components/) | Dashboard, activity form, advisor and demo controls |
| [src/context](src/context/) | Separate live and demo session state |
| [src/hooks](src/hooks/) | Activity processing and optional advisor requests |
| [src/utils](src/utils/) | HP scoring, streaks, storage and text processing |
| [api/apex-advisor.ts](api/apex-advisor.ts) | Serverless request validation and AI provider fallback |
| [tests](tests/) | Unit and integration checks |
| [vercel.json](vercel.json) | Deployment headers and function configuration |

## Verification

```bash
npm run lint
npm test
npm run build
```

The GitHub Actions workflow runs the same checks without provider keys. Tests cover scoring boundaries, date-based streaks, storage migration and newest-first retention, live/demo isolation, explicit reset confirmation, latest-activity advisor requests, offline fallback and serverless input validation. No real provider API requests or deployment verification are required by these checks.

## Scope and limitations

- Browser-local history; no authentication or cross-device synchronization.
- HP values are illustrative game weights, not standardized emissions factors.
- AI advice is optional and may be unavailable, inaccurate or delayed; the app has local fallback suggestions. Provider output is displayed as plain text; no guarantees are made about exact word count.
- The public serverless endpoint needs appropriate rate limiting and abuse controls before production-scale use.
- The deployment link is the repository's existing configured homepage; its current availability and production provider credentials are not verified by local tests.

---

[Relvixx · Rahul Chaudhari](https://github.com/Relvixx)
