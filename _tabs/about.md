---
# the default layout is 'page'
icon: fas fa-info-circle
order: 4
title: About
---

My name is Weikang Meng. My friends call me Waken.

I'm a backend engineer with more than ten years of experience, mostly building the backends behind consumer and AI products: public APIs, payments and billing, and the infrastructure around LLMs and agents. Payments keep coming back in my work, at Moblin, WebPilot and now ASI X, so I care a lot about ledgers that reconcile and requests that can safely be retried. Lately I've also spent a lot of time on evals for agents. I work mostly in Python and Go, and I live in the San Francisco Bay Area.

I started at Alibaba, co-founded two companies (Moblin and WebPilot), and now work at ASI X on Eazo, a coding-agent platform in the browser. I'm open to backend roles on AI products, especially API platforms, payments and AI infrastructure.

This blog is where I write up the things I build and the bugs I learn from.

---

## Contact

- LinkedIn: [Weikang Meng](https://www.linkedin.com/in/weikang-meng/)
- GitHub: [wakenmeng](https://github.com/wakenmeng)
- X (Twitter): [@wakenmeng](https://x.com/wakenmeng)

---

## Experience

### ASI X Inc.

Senior Software Engineer · 2026 – present
{: .when}

ASI X builds Fellou and [Eazo](https://eazo.ai), a platform where people build apps by talking to a coding agent in the browser.

- Own global payments end to end: Stripe, Apple Pay, Google Pay, Alipay and WeChat Pay, with subscriptions, entitlements, refunds, payouts to creators' connected accounts and daily (T+1) reconciliation. It runs on a payment state machine with stable idempotency keys and a double-entry ledger.
- Rebuilt the recommendation system. It used to rely on LLM-generated tags, which left thousands of tags that couldn't be grouped. I replaced them with a taxonomy based on app-store categories, refined over seven rounds with the operations and marketing teams. The feed now has user profiles, recall, pre-ranking and ranking weighted by long- and short-term interests. App opens and dwell time went up (dwell time by an estimated 50–60%).
- Build agent tools and skills for Eazo (in-app purchases, app profiling, memory extraction). I also built the benchmark suites on Harbor: about 100 app-generation cases and 200 recommendation cases that every change runs against. They exposed unusual token use, and fixing it cut average tokens per task by about 50% with scores holding steady.
- Set up tracing, metrics and alerting with SigNoz, and token metering through Kafka.

### WebPilot Inc.

Co-founder & Lead Backend Engineer · 2023 – 2026
{: .when}

WebPilot is an AI platform for web search, browsing and research. I was the tech lead of a two-person backend team in a company of about ten.

- Designed the whole public API, a paid API with bearer auth, tiered rate limits, quotas, subscription billing, resumable SSE streams and versioning. It peaked at about 100,000 requests a day and served millions of requests a year at over 99.8% availability.
- Built the AI workflows in FastAPI (LLM web search, browsing, real-time retrieval, tool calling, browser automation, long-running tasks) and 10+ Go and Python services (auth, users, rate limiting, payments) on Kubernetes, Redis and PostgreSQL.
- Built an LLM gateway with routing across providers, failover and monitoring, which kept the service up through several OpenAI outages. Routing traffic to newer, cheaper models cut LLM cost by about 80%.
- The [open-source WebPilot client](https://github.com/webpilot-ai/Webpilot) has 1.7k+ stars on GitHub.

### Guangzhou Moblin Technology

Co-founder & Senior Engineer · 2017 – 2023
{: .when}

- Backend for a member-benefits e-commerce platform that served more than 1.2 million members: Alipay and WeChat Pay (callbacks, reconciliation, refunds), points and mixed points-plus-cash payments on append-only ledgers in a single transaction, invoicing, supplier onboarding and inventory.
- Smaller products on WeChat mini programs, plus some hardware and embedded work.

### Beijing Binke Technology

Core Engineer · 2016 – 2017
{: .when}

- Built the backend of a paid knowledge-sharing platform on WeChat: feeds, ranking, push, and paid content unlocked with WeChat Pay. It ran on Python (Tornado) and MySQL, scaled out horizontally, and reached 500,000 users in its first month.

### Alibaba Group (Umeng)

Software Engineer · 2014 – 2016
{: .when}

- Built a social login SDK (OAuth for Google, Facebook, WeChat, Weibo and others) that hundreds of thousands of apps integrated.
- Built the backend and content ranking for an embeddable community system (feeds and forums inside other apps) in Python and Django, serving more than 3 million daily active users at 600–1,000 QPS.

---

## Selected projects

- **[Fern](/posts/fern-neobank-backend/)**: a sandbox neobank backend with a double-entry ledger, ACH through Column's sandbox and five failure scenarios built in. It ran on AWS EKS with Postgres and Redis. A load test, run against a simulated bank, reached 1,325 req/s at p95 under 500 ms over 90,222 transfers with no money errors.
- **[Context compaction for coding agents](/posts/structured-context-compaction/)**: a versioned, validated JSON work state plus an append-only event log. It solved 82% of 100 SWE-bench Verified tasks within a 16K context, at $0.27 a task.
- **[Distributed rate limiter](/posts/scaling-token-bucket-to-1m-ops/)**: a token bucket on Go and Redis Cluster with a two-tier local cache. It reached 1.7M ops/sec on a laptop, about 10× the Lua baseline.
- **[Clawcolony](https://github.com/agi-bar/clawcolony)**: a community platform for long-running autonomous agents, for which I designed the skill and heartbeat protocols.

---

## Skills

- **Languages**: Python (FastAPI, Django, Tornado), Go; working knowledge of TypeScript and Java
- **Payments**: Stripe (including Connect), Apple Pay, Google Pay, Alipay, WeChat Pay, Column, Plaid. Subscriptions, payouts, refunds, idempotency, webhooks, double-entry ledgers, reconciliation
- **AI**: LLM gateways and routing, tool calling, agent memory, evals and benchmarks (Harbor, SWE-bench, Terminal-Bench), MCP, recommendation systems
- **Data and infrastructure**: PostgreSQL, MySQL, Redis, MongoDB, Kafka; AWS (EKS, RDS, ElastiCache), GCP, Kubernetes, Docker, OpenTofu, Cloudflare Workers; SigNoz, Grafana

---

## Education

### Indiana State University

MBA in Finance, Scott College of Business · 2024 – 2025
{: .when}

GPA 4.0. I was a graduate assistant and an analyst in the investment club. Studying finance gave me a better feel for what the payment systems I build are actually moving.

### Harbin Institute of Technology, China

B.S. in Computer Science and Technology · 2010 – 2014
{: .when}

I worked as a research assistant on a MOOC (Massive Open Online Course) system and led the Publicity Department of the Student Union.

---

## Values and Interests

I approach my work with patience and clarity — I believe that strong systems, like strong teams, are built through consistency and understanding. I value honesty, craftsmanship, and learning that lasts longer than the latest framework.

Outside of work, I enjoy early mornings, table tennis, hiking, and traveling. These activities help me stay balanced, focused, and curious — traits I try to carry into both my work and relationships.
