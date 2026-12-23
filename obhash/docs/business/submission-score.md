# Submission Score: questions, options and current answers

Copied 2026-12-12 from the organizer's submission form (old OBHASH submission, view-only), so we can work without revisiting the site. Companion file: [pre-judgment-score.md](pre-judgment-score.md) (the same form seen through the richness rubric).

**Score now: 208/215** (+18 bonus, "Master"). Story 30/30, Proof 21/25, AI-Native Build 109/110, Data Lifecycle 23/25, Ready to Submit 25/25.

How to read this file: `[x]` ticked, `[ ]` not ticked. `Q:` is the form question, `A:` is the answer currently saved. Answers are verbatim except line breaks.

**Important:** the old submission states "planned" for most of its architecture (RAG, MCP servers, agents, evaluation, guardrails, data stack). It says so itself, e.g. "These tools represent our intended architecture, not a claim that every component is already integrated". Treat the answers as a plan, not as proof of what was built.

---

## 1. Story tab (30/30): Project Info

**Q: Project Name \***
A: OBHASH

**Q: Elevator Pitch \***
A: OBHASH is an AI-powered platform that helps people become more creative, curious, thoughtful, empathetic, and independent.

**Q: Public Summary \***
A: OBHASH is an AI-powered Human Capability Development Platform designed to act as a catalyst for human potential rather than a substitute for it. As AI becomes increasingly capable of thinking, creating, and solving problems, there is a growing need to ensure that people continue developing their own abilities rather than becoming overly dependent on AI-generated answers and solutions. OBHASH addresses this challenge by reimagining how people interact with AI: instead of simply doing the thinking for people, AI helps create the conditions for people to think, explore, create, and grow. Through personalized capability-development journeys, Socratic AI guidance, progressive assistance, practical challenges, reflection, and independent assessments, OBHASH helps people strengthen six interconnected human capabilities: Creative Intelligence, Curiosity Intelligence, Critical Thinking Intelligence, Empathy Intelligence, Human Connection Intelligence, and Self-Discovery Intelligence. Users can develop these capabilities through meaningful experiences and demonstrate their progress through AI-free assessments and a portfolio of their own work. The platform initially focuses on critical thinking, creative problem-solving, and curiosity, with a broader vision of supporting holistic human development. OBHASH envisions a future where AI does not diminish human potential but helps people become more creative, curious, thoughtful, empathetic, and independent. Our mission: Build AI that makes humanity more human. Our promise: Become more capable with AI. Become more independent without it.

**Q: Domain** A: LearnSphere AI  **Q: Challenge** A: SkillBridge (cannot be changed for finalist submissions)

**Q: Problem Statement \*** (What problem does it solve?)
A: Artificial intelligence is rapidly becoming capable of performing tasks that traditionally required human thinking, creativity, research, and problem-solving. While these capabilities offer enormous opportunities, they also raise an important concern: as people increasingly rely on AI to generate answers, make decisions, and complete tasks, they may miss opportunities to develop and exercise their own abilities. Most AI-powered tools are designed to optimize productivity, speed, and task completion. Their primary focus is on what AI can accomplish for people, rather than what people can become capable of accomplishing themselves. As a result, impressive AI-assisted outcomes do not necessarily reflect stronger human reasoning, creativity, judgment, or independent problem-solving abilities. This creates a growing gap between AI-assisted performance and genuine human capability. Students, young professionals, and other AI users may obtain high-quality outputs without necessarily developing the critical thinking, curiosity, creativity, empathy, and independence needed to navigate complex real-world challenges. Furthermore, existing approaches to learning and personal development often lack systematic ways to cultivate, assess, and demonstrate these interconnected human capabilities while distinguishing AI-assisted performance from independent mastery. The fundamental problem is that while AI is rapidly optimizing to do work for humans, too few systems are designed to ensure humans become more capable through AI. There is a need for a new generation of human-centered AI experiences that move beyond simply delivering answers and completing tasks to actively strengthening human capabilities, preserving human agency, and helping people become more independent.

**Q: Solution Description \*** (How does your solution work?)
A: OBHASH is an AI-powered Human Capability Development Platform that transforms artificial intelligence from an answer-generating tool into a guided partner for human growth. Instead of completing tasks on a user's behalf, it creates structured opportunities for people to think independently, explore ideas, and develop their own solutions. Through personalized capability-development journeys, OBHASH helps people cultivate six interconnected human capabilities:
1. Creative Intelligence: imagine, invent, express, and create original things.
2. Curiosity Intelligence: question, explore, discover, and continuously learn.
3. Critical Thinking Intelligence: independent reasoning, analysis, judgment, and decision-making.
4. Empathy Intelligence: understanding, compassion, emotional awareness, and perspective-taking.
5. Human Connection Intelligence: relationships, collaboration, community, and meaningful human interaction.
6. Self-Discovery Intelligence: understand themselves, their values, potential, aspirations, and purpose.

The initial version focuses on three: critical thinking, creative problem-solving, and curiosity, to validate the core methodology before expanding.

*How OBHASH works*, a seven-stage journey:
1. Assess: establish initial capability through an AI-free baseline assessment.
2. Explore: present real-world challenges that encourage independent thinking and investigation.
3. Guide: a Socratic AI Thinking Partner asks questions, gives targeted hints, challenges assumptions, and explains through progressive levels of assistance rather than immediately generating complete solutions.
4. Create: users develop, refine, and submit their own ideas, distinguishing their contributions from AI-generated suggestions.
5. Reflect: examine their reasoning, creative process, decisions, discoveries, and learning.
6. Demonstrate: evaluate independent capability through a separate, comparable AI-free transfer assessment.
7. Track: present evidence through an Independence Profile and Human Capability Portfolio (assessment results, reflections, examples of users' own work).

*Core technology: Human Capability Engine.* A shared engine coordinates personalized AI guidance, progressive assistance, human-agency safeguards, independent assessments, and evidence tracking. Key mechanisms: Socratic AI Guidance; Progressive AI Assistance (from hints to explanations as needed); Human Agency Guardrails (encourage independent attempts, separate human and AI contributions, protect AI-free assessment environments); Independence Assessment (separates AI-assisted performance from independent capability through rubrics); Evidence-Based Progress Tracking (assessments, reflections, portfolio).

OBHASH does not rely on the AI model to enforce its own restrictions. Its development workflow, state transitions, and AI-free assessment locks are enforced at the application and backend levels, so the AI cannot bypass assessment restrictions or change the user's development journey. Unlike conventional AI tools that measure the quality or speed of outputs, OBHASH aims to evaluate what people can understand, create, and accomplish independently. Initially targeting young adults aged 18–30, it aims to serve individuals and institutions through personalized development experiences and structured capability-assessment programs. Ultimately it seeks to establish Human-Centered Intelligence: AI that strengthens, not replaces, human thinking, creativity, and connection. Our mission: Build AI that makes humanity more human. Our promise: Become more capable with AI. Become more independent without it.

---

## 2. Proof tab (21/25): Links & Demo

| Question | Current answer |
|----------|----------------|
| YouTube Video \* (max 3 min 1 s, public or unlisted) | 1 link: https://youtu.be/SrV29a_Zo1k, duration 2:59, within the limit |
| Facebook Video | none |
| GitHub Repository | 1: https://github.com/kaziakil/OBHASH |
| Figma / Design Link | none |
| Demo / Live Links \* | 1: https://obhash.vercel.app/ ("No login required to test this demo") |
| Other Links | none |

Note for judges saved with the demo link (visible part): the live prototype is at the link above; test login credentials are in the project's GitHub repository; the environment configuration and required environment variables are still being finalized, so access or configuration issues may occur.

---

## 3. AI-Native Build tab (109/110): AI Detail Usage

**Q: Prompt Usage**
A: We used structured, role-based, and context-rich prompts to guide AI-assisted product development. Prompts defined the agent's role, project objectives, technical requirements, architectural constraints, expected deliverables, and acceptance criteria. We followed an iterative prompting approach: establishing the overall product vision, translating it into a technical architecture, dividing development into clearly defined phases, and generating detailed implementation instructions for each phase. We emphasized context preservation, consistency across development phases, explicit constraints, and task-specific instructions to reduce ambiguity and improve implementation quality. Human review remains central to validating architectural decisions and generated outputs.

**Q: Token Optimization**
A: We prioritize efficient context management through phase-based development, focused task instructions, and limiting each AI agent task to the relevant project requirements. Instead of repeatedly providing the entire product vision and architecture, we organize development around structured phases and reusable project context. This helps reduce unnecessary context repetition, improve response relevance, and maintain consistency. We also aim to use task-appropriate models and avoid unnecessary AI calls. Further optimization through prompt caching, token monitoring, context summarization, and model routing will be introduced where supported by the implementation.

**Q: Token Optimization Tools & Methods** (17 options; 10 ticked)
- [ ] Graphify (graph-based prompt compression)  - [ ] Caveman (token-slimming prompt compressor)  - [ ] Codeburn (code-aware prompt optimizer)  - [ ] LLMLingua (Microsoft)  - [ ] LongLLMLingua / LLMLingua-2
- [x] Anthropic Prompt Caching  - [x] OpenAI Prompt Caching  - [x] Gemini Context Caching  - [x] DeepSeek Context Caching
- [ ] Semantic chunk dedup  - [x] Sliding-window / context trimming  - [x] Rolling summary memory  - [x] Structured outputs / JSON mode  - [x] Cheap-model routing  - [x] Request batching  - [x] KV-cache reuse  - [ ] Speculative decoding

**Q: LLMs / Models Used** (9 options; 5 ticked)
- [x] Claude  - [x] ChatGPT  - [x] Gemini  - [ ] Kimi  - [x] DeepSeek  - [ ] Llama  - [ ] Mistral  - [x] Grok  - [ ] Qwen

**Q: How & why did you use these LLMs?**
A: We used multiple LLMs to leverage their complementary strengths throughout OBHASH's research, strategic planning, product design, and development process. Claude: in-depth reasoning, critical evaluation, architectural discussions, and structured development planning. ChatGPT: product strategy, ideation, prompt engineering, technical specifications, and synthesizing feedback into actionable plans. Gemini: exploring alternative approaches, technical problem-solving, and AI-assisted development workflows. DeepSeek: technical reasoning, code-related problem-solving, and evaluating implementation approaches. Grok: independent perspectives, challenging assumptions, exploring unconventional ideas, and alternative evaluations. Using multiple models allowed us to compare perspectives, cross-examine recommendations, identify inconsistencies, and reduce dependence on a single model's reasoning. Rather than treating any model as the ultimate authority, we used AI as a collaborative development resource, with human judgment guiding final decisions. This multi-model approach reflects OBHASH's own philosophy: leveraging AI capabilities while preserving human agency, critical thinking, and independent decision-making.

**Q: Retrieval & RAG** (13 options; 6 ticked)
- [x] Naive RAG (chunk + embed + retrieve)  - [x] Vector Database (Pinecone, Weaviate, pgvector, etc.)  - [x] Contextual RAG (Anthropic-style)  - [ ] Variable / Semantic Chunking  - [ ] Late Chunking  - [x] Graph RAG  - [ ] Knowledge Graph / Other Graph Methods  - [x] Hybrid Search (keyword + vector)  - [ ] Rerankers (Cohere, BGE, etc.)  - [x] Agentic RAG / Multi-step Retrieval  - [ ] Self-RAG  - [ ] Corrective RAG (CRAG)  - [ ] Query Rewriting / HyDE

**Q: RAG architecture details (data sources, chunking, embeddings, index)**
A: A planned RAG architecture using vector embeddings and semantic chunking to retrieve relevant learning resources, knowledge, and user-specific context. Hybrid retrieval will combine keyword and vector search, while multi-step retrieval will provide context-aware information to support personalized AI guidance and capability development.

**Q: MCP (Model Context Protocol) Usage**
- [x] We built and/or used MCP servers / clients in this build

**Q: MCP Servers we BUILT** (option: "[x] Reused across multiple projects / clients")

| Field | Server 1 | Server 2 |
|-------|----------|----------|
| Name | obhash-core-mcp | obhash-knowledge-mcp |
| Tools exposed | 8 | 7 |
| Transport | Streamable HTTP (remote), stdio (local dev) | Streamable HTTP (remote), stdio (local dev and testing) |
| Stack | TypeScript, official MCP TypeScript SDK, Zod | TypeScript |
| Purpose | Expose OBHASH's core human-capability functionality to compatible AI agents: user development profiles, assessments, learning journeys, challenge and resource discovery, recording reflections and progress, with centralized authorization, application logic and human oversight | Expose the curated knowledge base, capability framework, research and learning resources for context-aware, evidence-grounded retrieval via RAG |
| Tools | get_user_profile, get_capability_profile, get_learning_journey, get_recommended_challenges, search_learning_resources, submit_reflection, record_progress, evaluate_submission | search_knowledge, retrieve_learning_resources, get_capability_framework, get_development_methodology, get_research_evidence, get_contextual_recommendations, get_resource_metadata |
| Integration | Planned for Google Antigravity as primary MCP host; later reusable by Claude Desktop and other MCP clients | (same hosts) |

**Q: MCP Servers we USED (third-party or our own)**

| Server | Source | Tools | Resources / prompts | Use |
|--------|--------|------:|---------------------|-----|
| filesystem | MCP official reference server | 5 | file read, write, search, directory navigation; no prompts | Connected to Google Antigravity: controlled access to the project workspace to inspect files, create and update implementation files, maintain docs |
| supabase | Supabase | 5 | database inspection, SQL execution, migrations, type generation | Intended for Antigravity: inspect schemas, migrations, generate types, investigate backend issues; restricted to an authorized dev environment |
| github-mcp-server | GitHub (official) | 6 | repository search, code inspection, issue management, pull requests | Connected to Antigravity: repository-aware development, referencing existing code, version-controlled collaboration |

**Q: MCP Clients / Hosts** (transports; 4 options, all ticked): [x] stdio  [x] Streamable HTTP  [x] SSE (legacy)  [x] WebSocket
A: Google Antigravity: primary AI development environment and MCP host, used to connect compatible MCP servers and enable AI agents to interact with project files, documentation, repositories, and backend services.

**Q: Reuse, architecture & integration notes**
A: OBHASH follows a modular MCP integration architecture in which compatible AI clients connect to specialized MCP servers through standardized transports. Each server exposes a focused set of tools and capabilities, allowing AI agents to interact with project resources, documentation, source repositories, and backend infrastructure. We prioritize reusable integrations rather than duplicating functionality across agents. The planned OBHASH Core MCP Server will provide a standardized interface to the platform's capability assessments, personalized learning journeys, challenges, resources, and progress tracking. Authentication, authorization, and sensitive business operations remain controlled by the underlying backend. Development integrations use scoped permissions, while future production integrations will enforce user-level access controls, input validation, and execution logging.

**Q: Anything else about MCP in this build?**
A: Our MCP strategy focuses on interoperability, modularity, and responsible agent integration. We aim to make OBHASH's core capabilities accessible through standardized interfaces so that different AI agents and compatible clients can interact with the platform without requiring duplicated integrations. Our next step is developing a custom OBHASH Core MCP Server, enabling reusable access to learning journeys, capability profiles, assessments, challenges, and progress data. This will help establish an extensible foundation for future multi-agent workflows while keeping human agency, user permissions, and backend-controlled decisions central to the architecture.

**Q: Open Source Tools & Libraries**
A: *Currently used* (the form asks to list only technologies verified in the codebase): React (UI), Next.js (routing, frontend/backend integration), TypeScript, Tailwind CSS, Supabase (database, auth, backend, "if integrated"), Zod (runtime validation, "if integrated"). *Planned / future:* LangChain (LLM workflows, tool calling), LlamaIndex (ingestion, indexing, RAG), Ollama (local open-source models), vLLM (inference and serving), Hugging Face Transformers, Sentence Transformers (embeddings), pgvector (vector search in PostgreSQL), LiteLLM (unified multi-provider interface), Ragas (RAG evaluation), Microsoft Presidio (PII detection), MCP TypeScript SDK (custom MCP server).

**Q: Agent Frameworks & Orchestration**
A: *Planned architecture:* a modular, multi-agent system in which specialized agents support different stages of the development journey. Potential technologies: LangGraph (stateful multi-step workflows with conditional routing), LangChain (LLMs with tools and structured outputs), custom agent orchestration (roles, transitions, delegation), model tool calling (retrieve resources, access authorized user context, generate challenges, give feedback), MCP (standard interfaces to platform capabilities), and human-in-the-loop oversight. *Proposed agents:* Assessment Agent, Learning Path Agent, Challenge Agent, Reflection Agent, Feedback Agent, Resource Retrieval Agent (RAG), Progress Analysis Agent. *Orchestration and control:* a central layer coordinates agents, workflow states, tool access and context; the backend stays responsible for authentication, authorization, assessment scoring, progression rules and persistent data. Core principle: progressive assistance, with AI guidance gradually decreasing as independent capability grows; AI-free transfer assessments check whether users can apply skills unaided. *Implementation status:* planned architecture; agents and integrations should be marked implemented only after they are built and tested.

**Q: Fine-tuning / Adaptation**
A: Planned to explore: LoRA and QLoRA (parameter-efficient fine-tuning of open-source LLMs), instruction tuning (follow OBHASH's human-centered methodology), knowledge distillation (smaller models from capable teachers), embedding fine-tuning (better semantic retrieval), and full fine-tuning of selected open-source models. To be explored progressively based on evaluation results, data availability and performance requirements.

**Q: Evaluation & Quality Measurement**
A: A planned multi-layer strategy: human evaluation (feedback, learning paths, challenges, recommendations for relevance, accuracy, clarity, usefulness); LLM-as-Judge; custom benchmarks across capability-development scenarios and user contexts; regression testing after prompt, model or system changes; RAGAS (retrieval relevance, faithfulness, answer quality); cross-model evaluation (Claude, ChatGPT, Gemini, DeepSeek, Grok); AI-free transfer assessments (whether users can apply capabilities without AI). The goal is to evaluate both AI output quality and whether OBHASH genuinely strengthens human capabilities. Status: planned framework; mark methods implemented only when actively used.

**Q: Guardrails, Safety & Privacy**
A: A planned multi-layer safety architecture: PII protection (detect and minimize exposure); content moderation (harmful, abusive or inappropriate content); jailbreak protection (prompt injection and bypass attempts); output validation (structured outputs, schema validation, backend checks); hallucination mitigation (ground responses in verified resources via RAG, communicate uncertainty); access control and privacy (authentication, authorization, data minimization, secure handling). Human-centered safeguard: progressive AI assistance, with assessment scoring, capability progression and AI-free transfer assessments under backend control rather than an LLM deciding outcomes. Status: planned safety framework; mark safeguards implemented only after development and testing.

**Q: Frontend AI / Visual App Builders** (10 options; 7 ticked)
- [x] Lovable  - [x] v0 (Vercel)  - [x] Bolt.new  - [ ] Cursor Composer / Agent  - [x] Claude Artifacts  - [x] Gemini Canvas  - [x] ChatGPT Canvas  - [ ] Windsurf  - [ ] Replit Agent  - [x] Framer AI
Notes: (empty)

**Q: Workflow Automation** (10 options; 3 ticked)
- [x] n8n (self-hosted)  - [ ] Zapier  - [x] Make (Integromat)  - [ ] Apache Airflow  - [ ] Temporal  - [ ] Dagster  - [ ] Prefect  - [x] LangGraph  - [ ] Windmill  - [ ] Activepieces
Notes: (empty)

**Q: Local / On-device LLMs** (17 options; 8 ticked)
- Runtimes: [x] Ollama  - [ ] LM Studio  - [x] vLLM  - [ ] llama.cpp  - [ ] Apple MLX  - [ ] GPT4All  - [ ] Text Generation Inference (TGI)  - [ ] TensorRT-LLM
- Models: [ ] Kimi (Moonshot)  - [x] DeepSeek (R1, V3, Coder)  - [x] GLM (ChatGLM, GLM-4)  - [x] Llama 3 / 3.1 / 3.2  - [x] Qwen 2 / 2.5  - [x] Mistral / Mixtral  - [x] Phi-3 / Phi-4  - [ ] Gemma 2  - [ ] Yi
Hardware / quantization notes: (empty)

**Q: Agentic Frameworks Used** (14 options; 6 ticked)
- [ ] Hermes (Nous Research)  - [x] OpenClaw  - [x] LangGraph  - [x] CrewAI  - [x] AutoGen (Microsoft)  - [ ] OpenAI Swarm  - [ ] OpenAI Agents SDK  - [ ] Letta / MemGPT  - [ ] smolagents (HuggingFace)  - [x] Pydantic-AI  - [ ] Mastra  - [ ] DSPy  - [ ] Agno (formerly Phidata)  - [x] Google ADK

**Q: AI Development Lifecycle (AI-DLC)** (10 options; 5 ticked)
- [x] AWS Kiro (spec-driven AI-DLC IDE)  - [x] AWS AI-DLC GitHub workflow (aws-samples)  - [ ] BMAD-METHOD  - [x] GitHub Spec-Kit  - [ ] Cursor Rules + PRD workflow  - [ ] Cline Memory Bank  - [ ] Aider conventions / CONVENTIONS.md  - [ ] Windsurf Rules / Cascade workflows  - [x] Claude Skills  - [x] AGENTS.md spec
Process notes (phases, artifacts, review gates): (empty)

**Q: Build a Live /docs Module (recommended)**
- [x] "Yes: we will run the /docs module prompt and ship a live documentation page"

**Q: Anything else about your AI usage?**
A: OBHASH uses multiple LLMs and AI-assisted development tools to support research, strategic planning, architecture, and implementation. Our development process combines phase-based specifications, Google Antigravity, and human oversight. Our core philosophy is to use AI to strengthen human creativity, critical thinking, and independence – not create dependency. We are building toward a modular, responsible AI architecture with specialized agents, RAG, custom MCP servers, and AI-free capability assessments.

---

## 4. Data Lifecycle tab (23/25): Data Lifecycle & Engineering

**1. Data Sources** (Q: Where does your data come from? Select all that apply.)
- [x] Internal (own DB / app data)  - [x] External APIs (paid/free)  - [x] Public Web (scraping)  - [x] Open Datasets (Kaggle, HF, gov)  - [x] User Uploads / Bulk Import  - [ ] IoT / Sensor / Streaming  - [ ] Third-party / Partner Data  - [x] Synthetic / AI-generated Data
Data source details: (empty)

**2. Acquisition Methods** (Q: How do you collect the data?)
- [ ] Web Scrapers (Playwright, Puppeteer, Scrapy)  - [x] AI Extraction (LLM parsing of unstructured)  - [x] MCP Servers for data access  - [x] Bulk Upload (CSV/XLSX/PDF intake)  - [x] Automated Flows (n8n, Airflow, cron, webhooks)  - [x] API Pull / SDK integrations  - [ ] RSS / Atom Feeds  - [ ] Email Inbox / Inbound Parsing  - [ ] OCR (Tesseract, Donut, Textract)  - [ ] Speech-to-Text (Whisper, Deepgram)

**Q: Scrapers / crawlers used**
A: No dedicated web scraping or crawling tools have been integrated yet. Playwright, Puppeteer, and Scrapy may be considered for future structured collection of publicly available educational and research resources.

**Q: MCP servers for data access**
A: obhash-core-mcp (Custom): authorized access to user profiles, capability assessments, learning journeys, challenges, reflections, and progress data. obhash-knowledge-mcp (Custom): access to the capability framework, curated learning resources, research materials, and knowledge base. Both are planned to use standardized MCP interfaces for secure, structured access by compatible AI agents.
Acquisition details: (empty)

**3. Parsing, Formats & Cleaning** (Raw formats handled and how you normalize them)
Formats (15 options; ticked state inferred from page styling, 7 selected): [x] JSON  [x] CSV  [x] XLSX  [x] PDF  [ ] Parquet  [ ] Avro  [ ] XML  [ ] YAML  [ ] JSONL  [x] Markdown  [x] HTML  [x] Images  [ ] Audio  [ ] Video  [ ] Protobuf

**Q: Parsers used**
A: Planned parsing stack: PDF: PyMuPDF or PyPDF for text extraction. JSON / JSONL: native TypeScript or Python JSON parsers. CSV / XLSX: Papa Parse and SheetJS. HTML: Cheerio. Markdown: remark or unified. Images: OCR integration using Tesseract where required.

**Q: Formatters / converters**
A: Planned normalization pipeline: JSON for standardized structured records; Markdown for normalized knowledge documents; HTML-to-text conversion for web content; PDF-to-text extraction for research materials; CSV/XLSX-to-JSON conversion for bulk imports; consistent metadata, timestamps, and source attribution across records.

**Q: Data cleaning & enrichment**
A: Planned: duplicate detection, whitespace and formatting normalization, metadata extraction, source attribution, missing-field checks, content categorization, and AI-assisted tagging. Retrieved content will retain source references to support traceability and reduce unsupported AI responses.

**Q: Schema validation**
A: Use TypeScript and Zod for runtime schema validation, enforcing consistent data structures, required fields, data types, and input constraints across user submissions, API integrations, MCP tools, and internal application workflows.

**4. Storage Targets** (8 options; 4 ticked)
- [x] Relational (Postgres, MySQL)  - [ ] NoSQL (Mongo, Dynamo, Firestore)  - [x] Vector DB (pgvector, Pinecone, Weaviate)  - [x] Object Storage (S3, R2, GCS)  - [ ] Data Warehouse (BigQuery, Snowflake, DuckDB)  - [ ] Lakehouse (Delta, Iceberg, Hudi)  - [ ] Graph DB (Neo4j, ArangoDB)  - [x] Cache / KV (Redis, Memcached)
Storage details (answer saved under the schema-validation block): OBHASH plans to use PostgreSQL as its primary data store, with Supabase providing database and backend infrastructure. The architecture will progressively incorporate pgvector for semantic retrieval, object storage for user uploads and portfolio evidence, and Redis for caching. This will support structured user data, personalized learning journeys, knowledge retrieval, and future analytics. Status: planned architecture; confirm actual integrations before reporting them as deployed.

**5. Visualization** (open source preferred; 13 options; 4 ticked)
- [x] Recharts  - [x] Chart.js  - [ ] D3.js  - [ ] Plotly  - [x] Apache ECharts  - [ ] Vega/Vega-Lite  - [ ] Observable  - [ ] Superset  - [x] Metabase  - [ ] Grafana  - [ ] Kibana  - [ ] Streamlit  - [ ] Dash

**Q: Visualization details**
A: Planned interactive, data-driven visualizations to communicate capability assessments, individual progress, learning journey milestones, portfolio development, and growth trends. Recharts is the preferred frontend charting library, with others considered as needs evolve.

**Q: Dashboards & reports**
A: Planned dashboards: Personal Development Dashboard (capability profiles, progress, milestones, recommendations); Assessment Dashboard (results, strengths, development opportunities); Learning Journey Dashboard (completed activities, upcoming challenges, milestones); Portfolio Dashboard (evidence of learning, projects, reflections, demonstrated capabilities); Institutional Dashboard (aggregated learner progress, engagement, program-level insights, with privacy controls). Reports prioritize meaningful development evidence rather than only numerical scores.

**6. Insights: AI, ML & Non-AI** (8 options; 5 ticked)
- [x] Classical ML (scikit-learn, XGBoost, LightGBM)  - [ ] Deep Learning (PyTorch, TensorFlow, JAX)  - [x] LLM Inference / RAG over data  - [ ] Forecasting (Prophet, statsmodels, NeuralProphet)  - [ ] Anomaly Detection  - [x] Clustering / Segmentation  - [x] Rule Engine / Heuristics (non-AI)  - [x] Statistical Analysis

**Q: AI / ML details**
A: Plans to use LLMs and RAG to interpret reflections, provide contextual feedback, identify development opportunities, and generate personalized learning recommendations. Future ML models may identify capability-development patterns and learner segments using assessment results, activity data, and portfolio evidence. Evaluation will focus on relevance, accuracy, retrieval quality, and recommendation usefulness.

**Q: Non-AI analytics**
A: Deterministic backend rules, SQL aggregations, and statistical analysis to calculate assessment scores, track progress, monitor milestones, identify development gaps, and control progression between learning stages. Critical scoring and progression decisions remain backend-controlled rather than delegated to LLMs.

**Q: How are insights delivered to users?**
A: Through personalized development dashboards, capability profiles, assessment reports, AI-generated feedback, reflective summaries, progress visualizations, and recommended challenges. Users get actionable guidance while institutions may access privacy-protected aggregate reports. The system will progressively reduce AI assistance as users develop greater independence.

**7. Pipelines & Orchestration**
- Orchestration: Custom application-level orchestration coordinating assessment, learning journeys, AI feedback, and progress workflows. LangGraph: future option for stateful multi-agent workflows. n8n: future option for external workflow automation.
- Scheduling / Triggers: Event-driven webhooks (on assessment, reflection or portfolio submission). Cron / scheduled jobs for periodic progress analysis, reminders and maintenance. pg_cron: potential scheduling integration with PostgreSQL/Supabase.
- Streaming / Real-time: Supabase Realtime for dashboards, progress indicators and activity updates. CDC: potential future integration for data sync and analytics. Kafka, Redpanda and NATS: not necessary for the initial MVP.

**8. Outbound: APIs & Distribution**
- Outbound APIs: Secure REST APIs for authorized access to capability profiles, assessment results, learning journeys, challenges, reflections and progress, with authentication, role-based authorization, rate limiting, input validation and OpenAPI-documented endpoints. GraphQL may be considered later.
- Webhooks & exports: Outbound webhooks on assessment completion, challenge submission, milestone achievement and journey updates. Users and authorized institutions can export reports and development data (CSV, XLSX, PDF). Secure cloud-storage delivery may be added for institutional integrations.
- Embeddings / model serving: Selected capabilities exposed through custom MCP servers (obhash-core-mcp and obhash-knowledge-mcp). Future: embedding APIs for semantic retrieval and hosted inference endpoints. Access control, privacy and backend-controlled business logic remain central.

**9. Open Source Stack** (open-source tools used across the data lifecycle and the role of each)
A: OBHASH is being developed through a phased, AI-assisted workflow using Google Antigravity and human oversight. The open-source stack is being established progressively. Planned: React / Next.js / TypeScript (frontend and application logic); PostgreSQL (user profiles, assessments, journeys, progress); pgvector (vector storage for semantic search and RAG); Zod (runtime validation); LlamaIndex (knowledge ingestion, indexing, retrieval); Sentence Transformers (embeddings); LangGraph (potential future orchestration); MCP TypeScript SDK (custom MCP servers); Recharts (visualization). These tools represent our intended architecture, not a claim that every component is already integrated.

**10. Quality, Governance & Observability**
- Data quality: Data validation, schema checks, completeness checks, duplicate detection, and automated tests across the data lifecycle. TypeScript and Zod for validation, backend rules to verify assessment integrity, progress records and journey consistency; monitor freshness and processing reliability. Great Expectations or Soda may be introduced later.
- Privacy & compliance: Privacy by design: data minimization, transparent consent, secure authentication, role-based access, PII protection. Reflections, assessments and portfolio evidence handled with particular care. Planned: controlled access, secure storage, retention policies, anonymization or aggregation for institutional reporting. GDPR where relevant will guide compliance.
- Lineage & observability: Structured application logs, error tracking, API monitoring, audit records. Data provenance and source attribution to trace knowledge resources and AI recommendations. Monitoring of workflows, retrieval quality, assessment processing and reliability. OpenLineage, Marquez and centralized observability tools may come later.
- Cost & performance: Cost-efficient AI operations: model selection by task complexity, prompt optimization, caching, batching, efficient retrieval; simple tasks use deterministic backend logic; stronger models reserved for deeper reasoning. Monitor inference usage, latency, token consumption and infrastructure cost; scale incrementally.
- Anything else about your data stack? (empty)

**Publish local environment to internet** (open-source tunneling tools; 12 options; 3 ticked)
- [x] ngrok  - [x] Cloudflare Tunnel (cloudflared)  - [ ] Tailscale Funnel  - [ ] localtunnel  - [ ] Pinggy  - [ ] bore  - [ ] frp  - [ ] Serveo  - [ ] PageKite  - [ ] Expose (Beyond Code)  - [ ] zrok (OpenZiti)  - [x] GitHub Codespaces port forwarding
Tunneling usage notes: (empty)

---

## 5. Prompt Library tab (score not shown separately): Build Provenance

**Data & AI Provenance \***
- Data Sources: OBHASH's current research and development have been informed by user-provided project requirements, human-generated inputs, and publicly available educational and research materials consulted during product research and planning. The planned platform will work with user-generated data, including capability assessments, reflections, challenge submissions, learning activities, and portfolio evidence. Public educational resources and research-based knowledge may also support its knowledge base. No third-party production datasets, partner data integrations, or web-scraping pipelines are currently confirmed as implemented.
- AI Models: Multiple LLMs have supported research, strategic planning, critical evaluation, and AI-assisted development: Claude (reasoning, architecture, evaluation), ChatGPT (strategy, ideation, specification, prompt engineering), Gemini (alternative approaches, problem-solving), DeepSeek (technical reasoning, implementation), Grok (independent perspectives, challenging assumptions). Google Antigravity is the primary AI-assisted development environment. These models supported the development process; their use does not imply all are integrated into the OBHASH application. The production model architecture is being developed progressively.
- Responsible AI: Human-centered AI philosophy: AI should strengthen creativity, curiosity, critical thinking, empathy and independence rather than create dependency. Principles: human oversight of important decisions and AI-assisted development; transparency about AI-generated content; privacy-conscious handling of personal data; backend-controlled assessment scoring and progression rather than authoritative LLM decisions; AI-free transfer assessments; progressive reduction of AI assistance; ongoing evaluation of AI outputs for relevance, reliability, bias and usefulness. Technical safeguards are being implemented progressively.

**Tooling & IDE \***
- IDE / Editor: Google Antigravity, an AI-native development environment used for agent-assisted coding, project implementation, debugging, and phase-based development. (The form also has an IDE dropdown whose options were not readable.)
- Deployment Method: Local development environment during prototype development. Production deployment platform is yet to be finalized. Vercel is a potential option for frontend hosting, with cloud-based backend infrastructure to be determined. (The live demo, however, is hosted on Vercel.)
- Frameworks & Libraries: React / Next.js, TypeScript, Tailwind CSS, Supabase / PostgreSQL, Zod, Recharts
- Context / Memory Files: Phase-based development prompts, project specifications, architecture documentation and acceptance criteria maintain context across stages. Agent context files such as AGENTS.md, CLAUDE.md or equivalents may be introduced for consistent standards.

**MCP Usage**
- MCP Servers: OBHASH plans two custom MCP servers: obhash-core-mcp (core platform capabilities: profiles, assessments, journeys, challenges, reflections, progress) and obhash-knowledge-mcp (capability framework, curated learning resources, research evidence, methodologies, knowledge base through contextual retrieval). Both planned in TypeScript with the official MCP TypeScript SDK and Zod validation; Google Antigravity is the intended initial integration environment.
- Tools Exposed: obhash-core-mcp: get_user_profile, get_capability_profile, get_learning_journey, get_recommended_challenges, search_learning_resources, submit_reflection, record_progress, evaluate_submission. obhash-knowledge-mcp: search_knowledge, retrieve_learning_resources, get_capability_framework, get_development_methodology, get_research_evidence, get_contextual_recommendations, get_resource_metadata.
- Permissions: Least-privilege model. Read: authorized profiles, assessments, journeys, progress, knowledge resources. Write: submit reflections, record approved progress, manage permitted user content. Restricted: assessment scoring, developmental progression, authentication, authorization and critical data modifications stay in backend business logic. Tools touching personal information require authentication and are limited to the relevant user's data. Inputs validated, sensitive operations controlled, important actions logged. MCP agents get no unrestricted database access or authority to decide official capability scores or progression.

**Prompt Library** (Team Only; "Prompts used during development"): 2 prompts, **Phase 1** (category: Other) and **Phase 2** (category: UI/UX Design). The prompt bodies were collapsed on the page and are not captured here.

---

## 6. Team tab (7/7)

6 of 6 members (base 5 plus 1 bonus), team at maximum size, one team lead, including at least one member outside the competition country and at least one female member. Names and contact details are deliberately not copied into this file.

## 7. Audit tab
Not captured.
