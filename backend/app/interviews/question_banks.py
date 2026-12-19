"""Preset question banks for 15 companies, organized by company and role."""

import random
from typing import TypedDict


class BankQuestion(TypedDict):
    question: str
    focus: str
    strong_answer: list[str]


class CompanyBank(TypedDict):
    company: str
    roles: dict[str, list[BankQuestion]]
    behavioural: list[BankQuestion]


def _q(question: str, focus: str, strong_answer: list[str]) -> BankQuestion:
    return {"question": question, "focus": focus, "strong_answer": strong_answer}


QUESTION_BANKS: dict[str, CompanyBank] = {
    "google": {
        "company": "Google",
        "roles": {
            "Software Engineer": [
                _q(
                    "How would you design a rate limiter for an API serving millions of requests per second?",
                    "Distributed systems and trade-offs",
                    ["Token bucket or sliding window algorithm", "Shared store or local-plus-sync trade-off", "Handling burst traffic and failure modes"],
                ),
                _q(
                    "Explain how you would find the top K most frequent queries from a massive search log.",
                    "Algorithms and scalability",
                    ["Hash map plus min-heap for single machine", "MapReduce or sharding across nodes", "Approximate options like Count-Min Sketch"],
                ),
                _q(
                    "What happens if a hash table gets too many collisions, and how do you prevent it?",
                    "Data structures",
                    ["Load factor and resizing strategy", "Chaining vs open addressing", "Good hash function distribution"],
                ),
            ],
            "Frontend Engineer": [
                _q(
                    "How would you render and scroll smoothly through a list of one hundred thousand items?",
                    "Rendering performance",
                    ["DOM virtualization / windowing", "Recycling nodes and fixed/measured heights", "Avoiding layout thrash"],
                ),
                _q(
                    "Walk through how you would debug a web page that feels sluggish on mobile.",
                    "Performance profiling",
                    ["Measure with DevTools / Core Web Vitals", "Long tasks, main-thread blocking, bundle size", "Prioritize highest-impact fix and re-measure"],
                ),
                _q(
                    "How do you prevent stale responses from overwriting newer UI state during fast typing?",
                    "Async state management",
                    ["AbortController for cancelling requests", "Request ID / latest-only guard", "Debouncing input"],
                ),
            ],
            "Data Scientist": [
                _q(
                    "How would you measure whether a new search ranking change actually improved user satisfaction?",
                    "Experimentation and metrics",
                    ["Primary metric plus guardrail metrics", "A/B testing and randomization unit", "Long-term vs novelty effects"],
                ),
                _q(
                    "Your model has high training accuracy but poor validation accuracy. How do you fix it?",
                    "Overfitting and generalization",
                    ["Regularization or simpler model", "More diverse data or feature pruning", "Cross-validation and checking leakage"],
                ),
                _q(
                    "Explain the difference between correlation and causation using a product example.",
                    "Statistical reasoning",
                    ["Confounding variables", "Why observational data can mislead", "Randomized experiment or causal method"],
                ),
            ],
        },
        "behavioural": [
            _q(
                "Tell me about a time you solved an ambiguous problem with very little direction.",
                "Handling ambiguity",
                ["How you clarified goals and constraints", "Concrete steps and trade-offs", "Measurable outcome"],
            ),
            _q(
                "Describe a disagreement with a teammate over a technical choice and how you resolved it.",
                "Collaboration",
                ["Both viewpoints fairly", "Data or prototype used to decide", "Final decision and relationship after"],
            ),
        ],
    },
    "microsoft": {
        "company": "Microsoft",
        "roles": {
            "Software Engineer": [
                _q(
                    "How would you design a collaborative document editor where two people type at the same time?",
                    "Concurrency and sync",
                    ["OT or CRDT concept", "Conflict resolution and ordering", "Offline sync and latency"],
                ),
                _q(
                    "Explain the difference between a process and a thread, and when you would use each.",
                    "OS fundamentals",
                    ["Memory isolation vs shared memory", "Context-switching overhead", "Crash containment and IPC"],
                ),
                _q(
                    "How would you detect and recover from a memory leak in a long-running service?",
                    "Debugging and reliability",
                    ["Heap snapshots and trend monitoring", "Common causes like lingering references or caches", "Fix and regression guard"],
                ),
            ],
            "Backend Engineer": [
                _q(
                    "How do database indexes speed up reads, and what cost do they add to writes?",
                    "Databases",
                    ["B-tree lookup vs full table scan", "Write amplification on inserts/updates", "Choosing composite index order"],
                ),
                _q(
                    "How would you design a retry mechanism that avoids overwhelming a struggling downstream service?",
                    "Resilience",
                    ["Exponential backoff with jitter", "Circuit breaker and retry budget", "Only retry idempotent operations"],
                ),
                _q(
                    "Walk through how you would migrate a live table with zero downtime.",
                    "Database operations",
                    ["Expand-and-contract pattern", "Dual writes and backfill", "Cutover and cleanup"],
                ),
            ],
            "Product Manager": [
                _q(
                    "How would you prioritize features when enterprise customers and individual users want opposite things?",
                    "Prioritization",
                    ["Define product goals and impact", "Segment users and quantify trade-offs", "Communicate decisions transparently"],
                ),
                _q(
                    "A key feature's weekly usage dropped by twenty percent after a redesign. What do you do first?",
                    "Product diagnostics",
                    ["Verify tracking and data quality", "Slice by platform, cohort, and funnel step", "Form hypotheses and test fixes"],
                ),
            ],
        },
        "behavioural": [
            _q(
                "Tell me about a time you learned something completely new to unblock your team.",
                "Growth mindset",
                ["What gap existed", "How you learned quickly", "Impact on the team"],
            ),
            _q(
                "Share a mistake you made that affected others and how you handled it.",
                "Accountability",
                ["Taking ownership quickly", "Fixing the immediate impact", "Preventing a repeat"],
            ),
        ],
    },
    "amazon": {
        "company": "Amazon",
        "roles": {
            "Software Development Engineer": [
                _q(
                    "How would you design an order processing pipeline that never charges a customer twice?",
                    "Reliability and idempotency",
                    ["Idempotency keys", "Transactional outbox or saga", "Handling retries and dead-letter queues"],
                ),
                _q(
                    "When would you pick a NoSQL database over a relational database for an e-commerce catalog?",
                    "Data modeling",
                    ["Access patterns and schema flexibility", "Consistency vs scale trade-offs", "Transactional requirements"],
                ),
                _q(
                    "How do you design a system to handle a sudden ten-times traffic spike during a big sale?",
                    "Scalability",
                    ["Caching and CDN", "Async queues and load shedding", "Autoscaling and pre-warming"],
                ),
            ],
            "Cloud Engineer": [
                _q(
                    "How would you isolate production and development environments securely in the cloud?",
                    "Cloud security",
                    ["Separate accounts/VPCs", "Least-privilege IAM roles", "Automated policy guardrails"],
                ),
                _q(
                    "Walk through how you would troubleshoot intermittent timeouts between two microservices.",
                    "Observability",
                    ["Check traces, latency percentiles, and logs", "Network, DNS, connection pool limits", "Downstream saturation vs retries"],
                ),
            ],
            "Data Engineer": [
                _q(
                    "How would you handle late-arriving events in a daily analytics pipeline?",
                    "Data pipelines",
                    ["Watermarks or lookback windows", "Idempotent upserts / partitions", "Reconciliation and backfill"],
                ),
                _q(
                    "What checks would you add to catch bad data before it reaches business dashboards?",
                    "Data quality",
                    ["Schema and null checks", "Freshness and volume anomaly alerts", "Quarantine instead of silent drop"],
                ),
            ],
        },
        "behavioural": [
            _q(
                "Tell me about a time you disagreed with a decision, voiced your view, and still committed to the outcome.",
                "Disagree and commit",
                ["Clear evidence behind your view", "How you escalated respectfully", "Full commitment after decision"],
            ),
            _q(
                "Give an example of when you went beyond your task to solve a real problem for a customer.",
                "Customer obsession",
                ["What the customer actually struggled with", "Action you took", "Result for the customer"],
            ),
        ],
    },
    "meta": {
        "company": "Meta",
        "roles": {
            "Software Engineer": [
                _q(
                    "How would you design a news feed that stays fast for users who follow thousands of accounts?",
                    "System design",
                    ["Fan-out on write vs fan-out on read", "Hybrid approach for celebrities", "Caching and pagination"],
                ),
                _q(
                    "How would you build a typeahead search box with low latency?",
                    "Search and caching",
                    ["Trie or prefix index", "Caching popular prefixes", "Ranking and debouncing"],
                ),
                _q(
                    "What trade-offs come with caching aggressively in a social app?",
                    "Caching",
                    ["Stale data vs read latency", "Cache invalidation strategy", "Thundering herd protection"],
                ),
            ],
            "Frontend Engineer": [
                _q(
                    "How would you implement optimistic updates for a like button and handle failures cleanly?",
                    "UI state and UX",
                    ["Update UI immediately", "Rollback cleanly on error", "Guard against race conditions"],
                ),
                _q(
                    "How do you structure React state so a large feed doesn't re-render unnecessarily?",
                    "React performance",
                    ["Normalized state and narrow selectors", "Memoization where measured", "Component boundaries"],
                ),
            ],
            "ML Engineer": [
                _q(
                    "How would you handle severe class imbalance when predicting spam accounts?",
                    "ML modeling",
                    ["Precision/recall or PR-AUC over accuracy", "Class weights or resampling", "Threshold tuning for business cost"],
                ),
                _q(
                    "How do you detect when a production recommendation model starts degrading?",
                    "ML monitoring",
                    ["Input feature drift alerts", "Online proxy metrics vs offline eval", "Shadow/canary rollout and rollback"],
                ),
            ],
        },
        "behavioural": [
            _q(
                "Tell me about a time you shipped quickly and had to iterate based on real feedback.",
                "Move fast and learn",
                ["Scope cut to ship early", "Feedback or metrics gathered", "Concrete improvement made next"],
            ),
            _q(
                "Describe a project where your impact was larger than just writing code.",
                "Impact and ownership",
                ["Cross-team coordination or unblocking", "Clear measurable result", "What you'd repeat"],
            ),
        ],
    },
    "apple": {
        "company": "Apple",
        "roles": {
            "iOS Engineer": [
                _q(
                    "How do you keep a scrolling UI at a steady sixty frames per second on an older phone?",
                    "Mobile performance",
                    ["Offload image decoding and layout from main thread", "Cell reuse and caching", "Profile with Instruments"],
                ),
                _q(
                    "Explain retain cycles in ARC and how you prevent them in closures.",
                    "Memory management",
                    ["Strong reference cycle definition", "weak vs unowned capture lists", "How to spot leaks in the memory graph"],
                ),
            ],
            "Software Engineer": [
                _q(
                    "How would you design a feature that works reliably offline and syncs cleanly later?",
                    "Offline-first design",
                    ["Local persistence as source of truth", "Queueing mutations and conflict rules", "Battery and network efficiency"],
                ),
                _q(
                    "What steps do you take to protect user privacy when collecting diagnostic data?",
                    "Privacy by design",
                    ["Minimize collected fields", "On-device processing or anonymization", "Clear consent and retention limits"],
                ),
            ],
            "Systems Engineer": [
                _q(
                    "How would you diagnose high battery drain caused by a background daemon?",
                    "Systems debugging",
                    ["Wakeups, CPU spikes, and radio usage", "Profiling tools and logs", "Batching and backoff strategy"],
                ),
                _q(
                    "Explain the trade-off between throughput and tail latency in a scheduler.",
                    "Systems trade-offs",
                    ["Batching improves throughput but raises latency", "Priority queues and starvation", "Measuring p95/p99"],
                ),
            ],
        },
        "behavioural": [
            _q(
                "Tell me about a detail you refused to compromise on because it mattered to the user experience.",
                "Craft and quality",
                ["Why the detail mattered", "Trade-off you navigated", "How users benefited"],
            ),
            _q(
                "Describe a time you simplified a complicated design.",
                "Simplicity",
                ["Original complexity and pain", "What you removed", "Resulting reliability or clarity"],
            ),
        ],
    },
    "netflix": {
        "company": "Netflix",
        "roles": {
            "Senior Software Engineer": [
                _q(
                    "How would you keep video playback starting quickly if a recommendation service goes down?",
                    "Graceful degradation",
                    ["Timeouts and circuit breakers", "Fallback to cached or popular picks", "Bulkheads to isolate failures"],
                ),
                _q(
                    "How do you safely roll out a breaking change to an internal API used by dozens of teams?",
                    "API evolution",
                    ["Versioning and backward compatibility", "Canary rollout and telemetry", "Clear deprecation timeline"],
                ),
            ],
            "Backend Engineer": [
                _q(
                    "What causes a thundering herd on a cache, and how do you stop it?",
                    "Caching and resilience",
                    ["Request coalescing / singleflight", "Jittered TTLs", "Stale-while-revalidate"],
                ),
                _q(
                    "How would you design a global watch-history service with low read latency?",
                    "Distributed data",
                    ["Partitioning by user ID", "Multi-region replication trade-offs", "Eventual consistency handling"],
                ),
            ],
            "Data Engineer": [
                _q(
                    "How would you partition a huge viewing-events table for fast weekly reports?",
                    "Data architecture",
                    ["Partition by date and cluster by key", "Avoiding small-file problem", "Query cost trade-offs"],
                ),
                _q(
                    "How do you design backfills so they don't slow down live production queries?",
                    "Pipeline reliability",
                    ["Separate compute queues", "Chunked backfill windows", "Idempotent writes"],
                ),
            ],
        },
        "behavioural": [
            _q(
                "Tell me about a time you gave candid, difficult feedback and what happened next.",
                "Candor",
                ["Specific and kind framing", "Focused on behavior not person", "Constructive outcome"],
            ),
            _q(
                "Describe a high-impact decision you made without waiting for approval.",
                "Freedom and responsibility",
                ["Context and risk assessment", "How you informed stakeholders", "Result and lesson"],
            ),
        ],
    },
    "stripe": {
        "company": "Stripe",
        "roles": {
            "Backend Engineer": [
                _q(
                    "How would you make a payment creation endpoint safe to retry on network timeouts?",
                    "Idempotency",
                    ["Client-provided idempotency key", "Atomic lock/store in DB", "Returning same response on replay"],
                ),
                _q(
                    "How would you deliver webhooks reliably to merchants whose servers sometimes fail?",
                    "Async delivery",
                    ["Retry with exponential backoff", "Signed payloads for verification", "Event logs and manual replay"],
                ),
            ],
            "API Engineer": [
                _q(
                    "What makes a public API easy for developers to integrate correctly on the first try?",
                    "API design",
                    ["Consistent naming and errors", "Clear docs and safe defaults", "Predictable versioning"],
                ),
                _q(
                    "How do you rate limit a multi-tenant API fairly without hurting smaller customers?",
                    "Multi-tenancy",
                    ["Per-key quotas and bursts", "Clear 429 headers and Retry-After", "Isolating noisy neighbors"],
                ),
            ],
            "Full Stack Engineer": [
                _q(
                    "How would you design a dashboard table that lets finance teams filter millions of transactions?",
                    "Full stack design",
                    ["Server-side cursor pagination", "Indexed filters and async exports", "Clear loading/error states"],
                ),
                _q(
                    "How would you prevent double submission when a user clicks a pay button twice?",
                    "UX and safety",
                    ["Disable button immediately", "Backend idempotency key", "Clear pending state"],
                ),
            ],
        },
        "behavioural": [
            _q(
                "Tell me about a time you caught a subtle bug before it reached users.",
                "Rigor and attention to detail",
                ["What made you look closer", "How you verified the fix", "Long-term safeguard added"],
            ),
            _q(
                "Describe a time you improved documentation or tooling that helped your whole team.",
                "Raising the bar",
                ["Friction you noticed", "What you built", "Adoption and time saved"],
            ),
        ],
    },
    "uber": {
        "company": "Uber",
        "roles": {
            "Backend Engineer": [
                _q(
                    "How would you match nearby drivers to a rider request in under a second?",
                    "Geospatial indexing",
                    ["Grid/geohash/H3 indexing", "Filtering by availability and ETA", "Handling concurrent matches"],
                ),
                _q(
                    "How do you prevent two riders from being assigned the same driver at the same moment?",
                    "Concurrency",
                    ["Atomic conditional update or lock", "Short TTL reservation", "Graceful fallback if contention occurs"],
                ),
            ],
            "Distributed Systems Engineer": [
                _q(
                    "How would you handle clock skew across servers when ordering trip events?",
                    "Distributed systems",
                    ["Sequence numbers or logical clocks", "Server-assigned timestamps", "Idempotent state transitions"],
                ),
                _q(
                    "What happens during a network partition between two regions handling live trips?",
                    "CAP and resilience",
                    ["Availability vs consistency choice", "Conflict reconciliation after heal", "Local failover"],
                ),
            ],
            "Data Scientist": [
                _q(
                    "Why can a standard A/B test give misleading results in a two-sided marketplace?",
                    "Marketplace experimentation",
                    ["Interference / spillover between riders and drivers", "Switchback or geo-based tests", "Network effects"],
                ),
                _q(
                    "How would you evaluate an ETA prediction model beyond average error?",
                    "Evaluation metrics",
                    ["Asymmetric cost of late vs early", "Tail percentiles and city slices", "Calibration over time"],
                ),
            ],
        },
        "behavioural": [
            _q(
                "Tell me about an incident you helped debug under time pressure.",
                "Incident response",
                ["Mitigate first, root cause second", "Clear communication", "Post-mortem action item"],
            ),
            _q(
                "Describe a time you balanced speed with long-term code quality.",
                "Pragmatism",
                ["Constraints faced", "What shortcuts were safe vs unsafe", "Follow-up cleanup"],
            ),
        ],
    },
    "airbnb": {
        "company": "Airbnb",
        "roles": {
            "Full Stack Engineer": [
                _q(
                    "How would you prevent double-booking when two guests try to reserve the same dates?",
                    "Transactions and locking",
                    ["Database constraint or row-level lock", "Date-range overlap check", "Clear UI error and refresh"],
                ),
                _q(
                    "How would you speed up a listing search page with lots of images and filters?",
                    "Web performance",
                    ["Lazy-load and size images", "Cache filter queries and paginate", "Measure LCP and INP"],
                ),
            ],
            "Frontend Engineer": [
                _q(
                    "How do you make a complex booking form accessible for keyboard and screen-reader users?",
                    "Accessibility",
                    ["Semantic labels and focus management", "Clear inline error announcements", "Keyboard navigation in date pickers"],
                ),
                _q(
                    "How would you sync search filters with the URL without breaking browser back navigation?",
                    "Routing and state",
                    ["URL as source of truth", "Push vs replace history wisely", "Validate parsed query params"],
                ),
            ],
            "Data Scientist": [
                _q(
                    "How would you tell if a drop in bookings is caused by seasonality or a site bug?",
                    "Diagnostics",
                    ["Year-over-year comparison", "Break down by funnel step and device", "Check release timeline"],
                ),
                _q(
                    "What metric would you optimize to help new hosts get their first booking faster?",
                    "Metric design",
                    ["Time-to-first-booking or conversion rate", "Guardrail on cancellations/quality", "Actionable levers"],
                ),
            ],
        },
        "behavioural": [
            _q(
                "Tell me about a time you partnered closely with design or product to improve a user flow.",
                "Cross-functional work",
                ["User problem you shared", "Back-and-forth trade-offs", "Outcome after launch"],
            ),
            _q(
                "Share a time you received feedback that changed how you approach your work.",
                "Coachability",
                ["Feedback received", "Concrete behavior change", "Result since then"],
            ),
        ],
    },
    "atlassian": {
        "company": "Atlassian",
        "roles": {
            "Software Engineer": [
                _q(
                    "How would you design a permission system for projects, boards, and individual issues?",
                    "Authorization",
                    ["RBAC or hierarchical ACL", "Deny-by-default and inheritance rules", "Caching without stale access leaks"],
                ),
                _q(
                    "How would you design real-time updates on a Kanban board when ten teammates move cards?",
                    "Real-time sync",
                    ["WebSockets or SSE", "Optimistic drag-and-drop with rollback", "Ordering/version checks"],
                ),
            ],
            "Backend Engineer": [
                _q(
                    "How do you keep a multi-tenant database query safe so one company never sees another's data?",
                    "Tenant isolation",
                    ["Mandatory tenant_id scoping / RLS", "Automated tests for cross-tenant access", "Centralized data layer"],
                ),
                _q(
                    "When would you use a message queue instead of a direct HTTP call between services?",
                    "Architecture",
                    ["Decoupling and burst absorption", "Latency vs reliability trade-off", "Dead-letter handling"],
                ),
            ],
            "Product Manager": [
                _q(
                    "How would you decide whether to build a custom request from one large customer?",
                    "Product judgment",
                    ["Generalizability vs one-off debt", "Revenue vs roadmap opportunity cost", "Alternative workaround or config"],
                ),
                _q(
                    "How do you measure if an internal developer tool is actually saving time?",
                    "Product metrics",
                    ["Lead time / adoption / satisfaction", "Baseline before rollout", "Qualitative feedback"],
                ),
            ],
        },
        "behavioural": [
            _q(
                "Tell me about a time you helped a struggling teammate move a project forward.",
                "Teamwork",
                ["How you offered help respectfully", "What you did together", "Project outcome"],
            ),
            _q(
                "Describe a time you had to push back on an unrealistic deadline.",
                "Communication and planning",
                ["Evidence and scope options", "Transparent trade-off discussion", "What you delivered"],
            ),
        ],
    },
    "razorpay": {
        "company": "Razorpay",
        "roles": {
            "Backend Engineer": [
                _q(
                    "How would you design a ledger service where account balances can never drift out of sync?",
                    "Financial systems",
                    ["Double-entry immutable ledger", "Atomic transactions", "Periodic reconciliation jobs"],
                ),
                _q(
                    "A bank gateway is slow and timing out intermittently. How do you protect checkout success rate?",
                    "Reliability",
                    ["Smart routing / fallback gateway", "Timeouts and async status polling", "Reconciling pending payments"],
                ),
            ],
            "Frontend Engineer": [
                _q(
                    "How do you make a payment checkout modal fast and reliable on flaky mobile networks?",
                    "Performance and resilience",
                    ["Small bundle and fast initial paint", "Clear pending/retry states", "Preventing duplicate submissions"],
                ),
                _q(
                    "How would you safely handle sensitive card inputs in a frontend checkout form?",
                    "Security",
                    ["Tokenization / hosted iframes", "Never log sensitive fields", "Strict validation and CSP"],
                ),
            ],
            "SDE Intern": [
                _q(
                    "Explain the difference between a SQL join and indexing, and when each matters.",
                    "Database basics",
                    ["Combining related tables", "Speeding up lookups with indexes", "Avoiding N+1 queries"],
                ),
                _q(
                    "How would you structure a REST API for creating and checking the status of a payment?",
                    "API basics",
                    ["POST to create, GET to check status", "Proper HTTP status codes", "Input validation and idempotency"],
                ),
            ],
        },
        "behavioural": [
            _q(
                "Tell me about a project where you had to debug a tricky problem that took more than a day.",
                "Persistence and debugging",
                ["Systematic narrowing down", "Tools or logs used", "Root cause and fix"],
            ),
            _q(
                "Describe a time you took ownership of something outside your assigned task.",
                "Ownership",
                ["Gap you spotted", "Action taken", "Impact on the team"],
            ),
        ],
    },
    "flipkart": {
        "company": "Flipkart",
        "roles": {
            "SDE": [
                _q(
                    "How would you manage inventory counts during a flash sale so you never oversell?",
                    "Concurrency and scale",
                    ["Atomic decrement or reservation with TTL", "Queueing hot SKUs", "Handling abandoned carts"],
                ),
                _q(
                    "How would you design a caching layer for product prices and stock status?",
                    "Caching",
                    ["Separate volatile stock from static details", "Short TTL or event invalidation", "Fallback on miss"],
                ),
            ],
            "Backend Engineer": [
                _q(
                    "Explain how you would debug a sudden jump in API p99 latency after a deployment.",
                    "Performance debugging",
                    ["Compare metrics pre/post deploy", "Check DB slow queries, GC, downstream calls", "Rollback if impact is severe"],
                ),
                _q(
                    "How do you handle partial failures when placing an order touches inventory, payments, and shipping?",
                    "Distributed transactions",
                    ["Saga / compensating actions", "State machine for order status", "Outbox pattern and retries"],
                ),
            ],
            "Data Analyst": [
                _q(
                    "Cart abandonment spiked last weekend. Walk through how you would investigate it.",
                    "Root cause analysis",
                    ["Check tracking first", "Segment by payment method, device, region", "Quantify top driver"],
                ),
                _q(
                    "How would you explain a drop in conversion rate to a non-technical stakeholder?",
                    "Communication",
                    ["Lead with the takeaway", "Use plain numbers and one clear visual", "Recommend next action"],
                ),
            ],
        },
        "behavioural": [
            _q(
                "Tell me about a time you delivered under a tight deadline with changing requirements.",
                "Execution",
                ["How you prioritized", "How you communicated changes", "Final result"],
            ),
            _q(
                "Share a time you used data to convince someone to change their plan.",
                "Influence",
                ["Initial disagreement", "Data you gathered", "Decision reached"],
            ),
        ],
    },
    "swiggy": {
        "company": "Swiggy",
        "roles": {
            "Backend Engineer": [
                _q(
                    "How would you design a delivery-partner assignment system that balances speed and fairness?",
                    "Real-time optimization",
                    ["Proximity and prep-time estimation", "Batching nearby orders", "Handling partner rejections"],
                ),
                _q(
                    "How would you handle live order-status updates for thousands of active deliveries?",
                    "Real-time systems",
                    ["Push via SSE/WebSocket or adaptive polling", "TTL for location pings", "Graceful fallback on poor network"],
                ),
            ],
            "Full Stack Engineer": [
                _q(
                    "How would you show an accurate live ETA on the order tracking page without spamming the backend?",
                    "Frontend and backend coordination",
                    ["Interpolate countdown client-side", "Periodic or pushed server updates", "Show stale/delayed state honestly"],
                ),
                _q(
                    "How would you design a restaurant menu page with many modifiers and add-ons?",
                    "State modeling",
                    ["Normalized option groups and validation", "Server-side price recalculation", "Fast interaction"],
                ),
            ],
            "Data Scientist": [
                _q(
                    "How would you predict food preparation time for a restaurant on a rainy Friday night?",
                    "Feature engineering",
                    ["Historical prep time + current kitchen load", "Weather and time-of-day features", "Handling cold-start restaurants"],
                ),
                _q(
                    "Which error metric would you care about most for delivery ETA predictions?",
                    "Metrics",
                    ["Under-predicting hurts trust more than over-predicting", "Quantile/asymmetric loss", "Percentage of late orders"],
                ),
            ],
        },
        "behavioural": [
            _q(
                "Tell me about a time you prioritized ruthlessly because you couldn't finish everything.",
                "Prioritization",
                ["Criteria used to cut scope", "Stakeholder alignment", "What shipped and worked"],
            ),
            _q(
                "Describe a time a quick fix created a bigger issue later and what you learned.",
                "Learning from mistakes",
                ["What happened honestly", "How you fixed the root cause", "Habit you changed"],
            ),
        ],
    },
    "zomato": {
        "company": "Zomato",
        "roles": {
            "Software Engineer": [
                _q(
                    "How would you design a restaurant search and filter API that stays fast during dinner peak?",
                    "Search and performance",
                    ["Search index with geo-filtering", "Caching popular queries", "Pagination and timeouts"],
                ),
                _q(
                    "How would you prevent fake reviews or spam ratings from skewing restaurant scores?",
                    "Trust and safety",
                    ["Verified-order gating", "Velocity/anomaly checks", "Weighted or recency-aware scoring"],
                ),
            ],
            "Backend Engineer": [
                _q(
                    "How do you handle a sudden spike in coupon redemptions so a budget isn't exceeded?",
                    "Concurrency and limits",
                    ["Atomic counters or conditional DB updates", "Per-user limits", "Reconciliation after traffic spike"],
                ),
                _q(
                    "Explain when you would use read replicas and what consistency issue they introduce.",
                    "Database scaling",
                    ["Offloading heavy reads", "Replication lag", "Read-your-own-writes routing"],
                ),
            ],
            "Product Analyst": [
                _q(
                    "A new loyalty discount increased orders, but profit dropped. How would you evaluate if it's worth keeping?",
                    "Business analytics",
                    ["Incremental orders vs cannibalization", "Repeat-rate cohort lift", "Contribution margin impact"],
                ),
                _q(
                    "How would you design a funnel to find where new users drop off before their first order?",
                    "Funnel analysis",
                    ["Clear step definitions", "Slice by city and acquisition source", "Prioritize largest drop-off"],
                ),
            ],
        },
        "behavioural": [
            _q(
                "Tell me about a time you turned around a project that was going off track.",
                "Ownership and recovery",
                ["Warning signs spotted", "Reset plan", "Final outcome"],
            ),
            _q(
                "Describe a time you worked well with someone whose working style was very different from yours.",
                "Collaboration",
                ["Difference in style", "How you adapted", "Result achieved together"],
            ),
        ],
    },
    "nvidia": {
        "company": "Nvidia",
        "roles": {
            "Systems Engineer": [
                _q(
                    "Explain the difference between latency and throughput when optimizing a compute workload.",
                    "Performance fundamentals",
                    ["Single-task time vs work per second", "Batching and pipelining trade-offs", "Bottleneck profiling"],
                ),
                _q(
                    "Why does memory bandwidth often become the bottleneck before raw compute?",
                    "Computer architecture",
                    ["Arithmetic intensity", "Cache locality and coalesced access", "Reducing data movement"],
                ),
            ],
            "ML Engineer": [
                _q(
                    "How would you speed up inference for a large neural network without a big drop in accuracy?",
                    "Model optimization",
                    ["Quantization (FP16/INT8)", "Batching and KV-cache optimization", "Pruning or distillation"],
                ),
                _q(
                    "How do you diagnose whether training is bottlenecked by the GPU or by data loading?",
                    "Training performance",
                    ["GPU utilization and step profiling", "Prefetching and parallel workers", "Pin memory and larger batches"],
                ),
            ],
            "Software Engineer": [
                _q(
                    "How would you design a safe multi-threaded job queue in C++ or Python?",
                    "Concurrency",
                    ["Locks/condition variables or lock-free trade-off", "Avoiding deadlocks and busy waiting", "Clean shutdown"],
                ),
                _q(
                    "How do you track down a subtle race condition that only happens once in a thousand runs?",
                    "Debugging",
                    ["Sanitizers or stress tests", "Minimize shared mutable state", "Deterministic logging/replay"],
                ),
            ],
        },
        "behavioural": [
            _q(
                "Tell me about a performance bottleneck you found and fixed with measurable numbers.",
                "Impact and rigor",
                ["Baseline measurement", "Root cause and optimization", "Before/after numbers"],
            ),
            _q(
                "Describe a time you had to explain a deeply technical constraint to someone outside your field.",
                "Communication",
                ["Plain analogies and trade-offs", "No unnecessary jargon", "Shared decision reached"],
            ),
        ],
    },
}


def list_presets() -> list[dict[str, object]]:
    return [
        {
            "id": key,
            "company": bank["company"],
            "roles": list(bank["roles"].keys()),
        }
        for key, bank in QUESTION_BANKS.items()
    ]


def pick_preset_questions(
    company_id: str,
    role: str,
    count: int,
    kind: str,
    include_behavioural: bool,
) -> tuple[str, list[BankQuestion]]:
    """Select preset questions for a company/role. Raises KeyError if unknown."""
    bank = QUESTION_BANKS[company_id]
    role_questions = list(bank["roles"][role])
    behavioural_questions = list(bank["behavioural"])
    random.shuffle(role_questions)
    random.shuffle(behavioural_questions)

    if kind == "behavioural":
        pool = behavioural_questions + role_questions
    elif include_behavioural or kind == "mixed":
        b_count = 1 if count >= 2 and behavioural_questions else 0
        tech_count = count - b_count
        pool = role_questions[:tech_count] + behavioural_questions[:b_count]
        # Top up if one pool was shorter than requested.
        if len(pool) < count:
            leftover = [q for q in role_questions + behavioural_questions if q not in pool]
            pool.extend(leftover[: count - len(pool)])
    else:
        pool = role_questions + behavioural_questions

    return f"{bank['company']} — {role}", pool[:count]
