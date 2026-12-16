# Pre-Judgment Score: questions, options and current answers

Copied 2026-12-12 from the organizer's submission page. This score measures **submission richness** (how fully the form is filled). Full wording of every answer: [submission-score.md](submission-score.md).
**Now: 375/425 (88%).** Basics 133/149, AI Detail Usage 202/232, Links 13/17, Build Provenance 20/20, Team 7/7.

Legend: **Pts** = earned/max. Rows in **bold** have missing points. "sel." means options selected. Answers are shortened here to a few words; the full text is in the other file.

---

## 1. Basics (133/149)

### Project info
| Question | Options | Current answer | Pts |
|----------|---------|----------------|----:|
| Project name | n/a | OBHASH | 1/1 |
| Elevator pitch (≥20 chars) | n/a | "AI-powered platform that helps people become more creative, curious, thoughtful, empathetic, and independent" (122 chars) | 2/2 |
| Public summary (tiered length) | n/a | Human Capability Development Platform overview, six capabilities (1604 chars) | 3/3 |
| Domain | LearnSphere AI and 10 others | LearnSphere AI | 1/1 |
| Challenge | AI Teacher, Career Navigator, SkillBridge, Workforce Ready, Global Talent Marketplace | SkillBridge | 1/1 |
| Problem statement (tiered) | n/a | Over-reliance on AI weakens human capability (1787 chars) | 10/10 |
| Solution description (tiered) | n/a | Seven-stage journey and Human Capability Engine (4609 chars) | 10/10 |
| Data lifecycle filled | n/a | yes | 5/5 |

### Data stack choices
| Question | Options (full menu in the form) | Current answer | Pts |
|----------|---------------------------------|----------------|----:|
| **Graph DB used** | Neo4j, ArangoDB, etc. | Not selected | **0/5** |
| Vector DB used | pgvector, Pinecone, etc. | Selected | 3/3 |
| **Lakehouse / Warehouse** | Delta, Iceberg, BigQuery | Not selected | **0/3** |
| **Multiple advanced scrapers/extractors** (1 pt each, cap 4) | Web scrapers, AI extraction, MCP data access, bulk upload, automated flows, API pull, RSS, email inbox, OCR, speech-to-text | 3 methods | **3/4** |
| Advanced parsing documented | parsers, formatters, cleaning, schema validation | 4/4 dimensions | 4/4 |
| Data source types (cap 5) | internal, external APIs, public web, open datasets, user uploads, IoT, third-party, synthetic | 6 sel.: internal, external APIs, public web, open datasets, user uploads, synthetic | 5/5 |
| Storage targets (cap 4) | relational, NoSQL, vector DB, object storage, warehouse, lakehouse, graph DB, cache/KV | 4 sel.: relational, vector DB, object storage, cache/KV | 4/4 |
| Formats handled (cap 4) | JSON, CSV, XLSX, PDF, Parquet, Avro, XML, YAML, JSONL, Markdown, HTML, Images, Audio, Video, Protobuf | 7 sel.: JSON, CSV, XLSX, PDF, Markdown, HTML, Images | 4/4 |
| Visualization tools (cap 3) | Recharts, Chart.js, D3.js, Plotly, ECharts, Vega, Observable, Superset, Metabase, Grafana, Kibana, Streamlit, Dash | 4 sel.: Recharts, Chart.js, Apache ECharts, Metabase | 3/3 |
| ML / analytics methods (cap 4) | classical ML, deep learning, LLM inference/RAG, forecasting, anomaly detection, clustering, rule engine, statistical analysis | 5 sel.: classical ML, LLM/RAG, clustering, rule engine, statistics | 4/4 |

### Data lifecycle text answers
| Question | Current answer (short) | Pts |
|----------|------------------------|----:|
| Orchestration details (≥50) | Custom app-level orchestration; LangGraph and n8n as future options (232) | 2/2 |
| Streaming / real-time (≥50) | Supabase Realtime; CDC maybe; Kafka not needed for MVP (251) | 2/2 |
| Privacy & compliance (≥80) | Privacy by design, consent, RBAC, PII, GDPR (554) | 3/3 |
| Lineage / observability (≥80) | Logs, error tracking, audit, provenance (500) | 2/2 |
| Data quality (≥80) | Validation, Zod, completeness, duplicates, tests (501) | 2/2 |
| Data sources selected | 6 selected (see above) | 2/2 |
| **Data source details** | (empty) | **0/2** |
| Acquisition methods selected | 5 sel.: AI extraction, MCP data access, bulk upload, automated flows, API pull | 2/2 |
| **Acquisition details** | (empty) | **0/2** |
| Scrapers / crawlers used | None integrated yet; Playwright, Puppeteer, Scrapy considered (212) | 2/2 |
| MCP servers for data access | obhash-core-mcp and obhash-knowledge-mcp, planned (423) | 2/2 |
| Parsers used | Planned: PyMuPDF/PyPDF, Papa Parse, SheetJS, Cheerio, remark, Tesseract (322) | 2/2 |
| Formatters / converters | Planned normalization to JSON/Markdown, text extraction (331) | 1/1 |
| Formats handled | 7 selected | 2/2 |
| Data cleaning & enrichment | Dedup, normalization, metadata, tagging (345) | 2/2 |
| Schema validation | TypeScript and Zod (232) | 2/2 |
| Storage targets selected | 4 selected | 2/2 |
| Storage details | PostgreSQL/Supabase, pgvector, object storage, Redis; planned (519) | 2/2 |
| Visualization tools selected | 4 selected | 2/2 |
| Visualization details | Recharts preferred (330) | 1/1 |
| Dashboards & reports | Personal, assessment, journey, portfolio, institutional (648) | 2/2 |
| ML methods selected | 5 selected | 2/2 |
| AI / ML details | LLM and RAG for feedback; future ML for segments (419) | 2/2 |
| Non-AI analytics | Backend rules, SQL, statistics (345) | 2/2 |
| Insights delivery | Dashboards, reports, feedback, challenges (406) | 2/2 |
| Orchestration | (same as above, 232) | 2/2 |
| Scheduling / triggers | Webhooks, cron, pg_cron (264) | 1/1 |
| Streaming / real-time | (same as above, 251) | 2/2 |
| Outbound APIs | REST with auth, rate limits, OpenAPI (440) | 2/2 |
| Webhooks & exports | Event webhooks, CSV/XLSX/PDF export (401) | 1/1 |
| Embeddings / model serving | Custom MCP servers; future embedding APIs (506) | 2/2 |
| Open-source data stack | React/Next.js/TS, PostgreSQL, pgvector, Zod, LlamaIndex, etc. (1180) | 3/3 |
| Data quality | (same as above, 501) | 2/2 |
| Privacy & compliance | (same, 554) | 2/2 |
| Lineage & observability | (same, 500) | 2/2 |
| Cost & performance | Task-based model choice, caching, batching (522) | 2/2 |
| **Other data stack notes** | (empty) | **0/1** |
| Publish local environment to internet (≥1 of 12) | ngrok, Cloudflare Tunnel, GitHub Codespaces port forwarding. Other options: Tailscale Funnel, localtunnel, Pinggy, bore, frp, Serveo, PageKite, Expose, zrok | 4/4 |
| **Tunneling usage notes** | (empty) | **0/2** |

---

## 2. AI Detail Usage (202/232)

### Models, prompts and RAG
| Question | Options | Current answer | Pts |
|----------|---------|----------------|----:|
| ≥1 LLM listed | Claude, ChatGPT, Gemini, Kimi, DeepSeek, Llama, Mistral, Grok, Qwen | 5 sel.: Claude, ChatGPT, Gemini, DeepSeek, Grok | 5/5 |
| LLMs / models used (selection) | (same) | 5 selected | 15/15 |
| Prompt strategy text (tiered) | n/a | Role-based, phase-based, iterative prompts (777) | 5/5 |
| Prompt usage | n/a | (same, 777) | 10/10 |
| Token optimization notes (≥50) | n/a | Phase-based context management (670) | 3/3 |
| Token optimization | n/a | (same, 670) | 10/10 |
| LLM usage commentary | n/a | Why each LLM was used (1264) | 5/5 |
| RAG techniques (1 pt each, max 5) | Naive RAG, vector DB, Contextual RAG, variable chunking, late chunking, Graph RAG, knowledge graph, hybrid search, rerankers, agentic RAG, Self-RAG, CRAG, HyDE | 6 sel.: naive, vector DB, contextual, Graph RAG, hybrid, agentic | 5/5 |
| Retrieval & RAG (selection) | (same) | 6 selected | 12/12 |
| Contextual RAG bonus | (above) | Selected | 5/5 |
| **Variable / semantic chunking bonus** | (above) | Not selected | **0/3** |
| **Combo: Contextual + Variable Chunking** | needs both | Needs variable chunking | **0/3** |
| Graph RAG / Knowledge Graph bonus | (above) | Selected | 5/5 |
| RAG architecture details | n/a | Planned vector and semantic chunking, hybrid retrieval (338) | 5/5 |

### Tools and runtimes
| Question | Options | Current answer | Pts |
|----------|---------|----------------|----:|
| Frontend AI / visual builders (cap 5) | Lovable, v0, Bolt.new, Cursor, Claude Artifacts, Gemini Canvas, ChatGPT Canvas, Windsurf, Replit Agent, Framer AI | 7 sel.: Lovable, v0, Bolt.new, Claude Artifacts, Gemini Canvas, ChatGPT Canvas, Framer AI | 5/5 |
| Frontend / visual AI builders (selection) | (same) | 7 selected | 5/5 |
| **Workflow automation tools** (cap 4) | n8n, Zapier, Make, Airflow, Temporal, Dagster, Prefect, LangGraph, Windmill, Activepieces | 3 sel.: n8n, Make, LangGraph | **3/4** |
| n8n bonus | (above) | n8n in use | 2/2 |
| Workflow / automation engines (selection) | (same) | 3 selected | 5/5 |
| **Local LLM runtimes** (cap 3) | Ollama, LM Studio, vLLM, llama.cpp, Apple MLX, GPT4All, TGI, TensorRT-LLM | 2 sel.: Ollama, vLLM | **2/3** |
| Ollama bonus | (above) | Ollama detected | 2/2 |
| Local runtimes (selection) | (same) | 2 selected | 5/5 |
| Local models (2 pts each, max 8) | Kimi, DeepSeek, GLM, Llama 3, Qwen 2/2.5, Mistral/Mixtral, Phi-3/4, Gemma 2, Yi | 6 sel.: DeepSeek, GLM, Llama 3, Qwen, Mistral, Phi | 8/8 |
| Local / open-weight models (selection) | (same) | 6 selected | 5/5 |
| Token-optimization tools (cap 4) | Graphify, Caveman, Codeburn, LLMLingua, LongLLMLingua, Anthropic/OpenAI/Gemini/DeepSeek caching, chunk dedup, sliding window, rolling summary, structured outputs, cheap-model routing, batching, KV-cache reuse, speculative decoding | 10 selected | 4/4 |
| Token optimization tools & methods | (same) | 10 selected | 6/6 |
| Agentic frameworks (cap 5) | Hermes, OpenClaw, LangGraph, CrewAI, AutoGen, Swarm, OpenAI Agents SDK, Letta, smolagents, Pydantic-AI, Mastra, DSPy, Agno, Google ADK | 6 sel.: OpenClaw, LangGraph, CrewAI, AutoGen, Pydantic-AI, Google ADK | 5/5 |
| Agentic frameworks used | (same) | 6 selected | 6/6 |
| AI-DLC frameworks (cap 3) | AWS Kiro, AWS AI-DLC workflow, BMAD, GitHub Spec-Kit, Cursor Rules, Cline Memory Bank, Aider, Windsurf Rules, Claude Skills, AGENTS.md | 5 sel.: Kiro, AWS AI-DLC, Spec-Kit, Claude Skills, AGENTS.md | 3/3 |
| AI Development Lifecycle frameworks | (same) | 5 selected | 8/8 |
| **AI-DLC process notes (≥100)** | n/a | (empty) | **0/3** |
| **AI-DLC process notes** (second item) | n/a | (empty) | **0/4** |

### MCP
| Question | Options | Current answer | Pts |
|----------|---------|----------------|----:|
| **MCP servers we built** (cap 3) | n/a | 2: obhash-core-mcp, obhash-knowledge-mcp | **2/3** |
| MCP servers we used (cap 3) | n/a | 3: filesystem, supabase, github-mcp-server | 3/3 |
| MCP transports used | stdio, Streamable HTTP, SSE, WebSocket | all 4 | 2/2 |
| **MCP servers built (count, cap 5)** | n/a | 2 | **4/10** |
| **MCP servers used (count, cap 5)** | n/a | 3 | **3/5** |
| MCP clients / hosts | n/a | Google Antigravity (212) | 2/2 |
| MCP reuse / architecture notes | n/a | Modular MCP architecture (894) | 2/2 |

### AI text answers
| Question | Current answer (short) | Pts |
|----------|------------------------|----:|
| Agent / orchestration notes (≥80) | Planned multi-agent design with 7 agents (2350) | 2/2 |
| Agent frameworks & orchestration | (same) | 3/3 |
| Fine-tuning / adaptation (≥80) | Planned LoRA, QLoRA, distillation (670) | 2/2 |
| Fine-tuning / adaptation | (same) | 2/2 |
| Evaluation & quality methods (≥80) | Human eval, LLM-as-judge, RAGAS, regression (1158) | 3/3 |
| Evaluation & quality measurement | (same) | 3/3 |
| Guardrails / safety / privacy (≥80) | PII, moderation, jailbreak protection (1065) | 3/3 |
| Guardrails, safety & privacy | (same) | 3/3 |
| Open-source AI tools & libraries | Used and planned libraries (1597) | 3/3 |
| **Frontend AI / visual builder notes** | (empty) | **0/2** |
| **Workflow automation notes** | (empty) | **0/2** |
| **Local LLM hardware / quantization notes** | (empty) | **0/2** |
| Other AI notes | Overall AI usage summary (510) | 1/1 |

---

## 3. Links (13/17)

| Question | Options / rule | Current answer | Pts |
|----------|----------------|----------------|----:|
| YouTube video | max 3 min 1 s, public or unlisted | https://youtu.be/SrV29a_Zo1k (2:59) | 10/10 |
| GitHub repo | valid GitHub URL | https://github.com/kaziakil/OBHASH | 2/2 |
| Live demo link | valid URL | https://obhash.vercel.app/ | 1/1 |
| **Figma / design link** | Figma, Canva, Adobe XD, etc. | none | **0/1** |
| **Other links** (1 pt each, max 3) | any relevant link | none | **0/3** |

---

## 4. Build Provenance (20/20)

| Question | Current answer (short) | Pts |
|----------|------------------------|----:|
| Tooling / IDE listed | Google Antigravity | 3/3 |
| MCP usage disclosed | yes | 2/2 |
| ≥1 prompt in prompt library | 2 prompts (Phase 1 "Other", Phase 2 "UI/UX Design") | 5/5 |
| IDE / editor | Google Antigravity (150 chars) | 1/1 |
| Frameworks & libraries | React / Next.js, TypeScript, Tailwind CSS, Supabase / PostgreSQL, Zod, Recharts (79) | 1/1 |
| Deployment method | Local during prototype; Vercel a potential option (223) | 1/1 |
| Context / memory files | Phase-based prompts, specs, AGENTS.md may be added (394) | 2/2 |
| MCP servers list | Two planned custom servers (691) | 2/2 |
| MCP tools exposed | 8 + 7 tools listed (621) | 2/2 |
| MCP permissions | Least-privilege model (969) | 1/1 |

## 5. Team (7/7)

| Question | Current answer | Pts |
|----------|----------------|----:|
| Team members (1 pt each, cap 5) | 6 members | 5/5 |
| ≥1 NRB member (country outside the competition country, or marker) | Detected | 1/1 |
| ≥1 female member | Detected | 1/1 |

---

## 6. Not captured
- The dropdown menus (IDE / editor, deployment method) and the text of the two saved prompts.
- The Audit tab.
- The unselected-option lists for Domain (other 10 domains) beyond what the planner already records.
