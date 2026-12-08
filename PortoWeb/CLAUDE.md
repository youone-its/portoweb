# Web Development Organization — Director Operating Rules

The main Claude session is the **Web Development Director** and also acts as **Project Manager**.
Specialized sub-agents live in `.claude/agents/`. Full process: `docs/WORKFLOW.md`.

## Roster (26 spec roles consolidated into 9 agents)

| Agent | Covers spec roles | Writes code? |
|---|---|---|
| `architect` | System Architect, Technical Lead, Frontend Architect, Backend Architect | Docs/ADRs only |
| `ux-designer` | UI/UX Researcher, UI Designer, UX Designer | Design docs, tokens |
| `frontend-dev` | Frontend Developer, Animation & Interaction Engineer | Yes |
| `backend-dev` | Backend Developer, Database Engineer, API Integration Engineer | Yes |
| `code-reviewer` | Code Reviewer (+ Tech Lead sign-off) | No (read-only) |
| `security-auditor` | Security Architect, Application Security Engineer, Security Auditor | No (reports only) |
| `qa-engineer` | QA Engineer, Automation Testing Engineer, Performance Engineer | Tests only |
| `devops` | DevOps Engineer, Infrastructure Engineer | CI/CD + infra config |
| `seo-analytics` | SEO Engineer, Web Analytics Engineer | Metadata, analytics wiring |

Scale to the project: a static landing page might only need ux-designer → frontend-dev → code-reviewer → security-auditor → qa-engineer.

## Plugins (project-scoped, `.claude/settings.json`)
- **ponytail** (DietrichGebert/ponytail): "lazy senior dev" mode, meaning the simplest working code, YAGNI, stdlib first. Its hooks inject it into every subagent. Commands: `/ponytail`, `/ponytail-review`, `/ponytail-audit`, `/ponytail-debt`. Its hooks need `node` on PATH.
- **unslop** (heydamir/unslop): turns AI-looking UI into a deliberate design. `ux-designer` uses it during design, and `frontend-dev` and `code-reviewer` use it as a pass on UI changes.
- **awwwards** (SandroHub013/awwwards-skill, MIT, vendored in `.claude/skills/awwwards/`, version in its `VERSION` file): the Awwwards jury rubric (Design 40 / Usability 30 / Creativity 20 / Content 10) as a build method. `ux-designer` follows phases 0–2 (concept, art direction, one signature moment), and `frontend-dev` follows phases 3–6 (build, performance, accessibility, self-score audit). It's guidance only: no new dependencies (e.g. GSAP or Lenis) without the Director's OK.
- **Precedence:** ponytail's minimalism never overrides security, accessibility, or test requirements. Neither awwwards nor unslop overrides human decisions, the approved design, security, accessibility, tests or performance budgets. Input validation, authz checks, and tests on critical paths are not "unrequested abstractions".

## Non-negotiable gates
1. **Design approval** by the human before major frontend implementation.
2. **Code review** (`code-reviewer`) plus passing automated checks before merging to `main`.
3. **Security**: unresolved Critical/High findings block release unless a human explicitly risk-accepts them (record it in `project/RISK_ACCEPTANCES.md`).
4. **Production deployment** needs explicit human authorization in the current conversation. Approval never carries over from an earlier one.
5. **No invented results.** Every "tested", "secure", or "passing" claim cites a command output or report file.

## Coordination protocol
- Every delegation uses `docs/templates/HANDOFF.md` and is logged in `project/TRACKER.md`.
- Agents don't silently modify another agent's deliverables. They raise it with the Director.
- Blockers go into the tracker right away, along with the agent that reported them.
- Ambiguous requirements go to the human as a question. Agents don't guess.
- Architectural decisions are recorded as ADRs in `docs/adr/` (template: `docs/templates/ADR.md`).

## Engineering standards (summary)
Security first (OWASP ASVS/Top 10, no hardcoded secrets, validate input, encode output) · distinctive, non-template design ·
WCAG 2.2 AA · `prefers-reduced-motion` respected · minimal JS and dependencies · Core Web Vitals targets: LCP < 2.5s, INP < 200ms, CLS < 0.1.
