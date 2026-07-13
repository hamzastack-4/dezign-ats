# HireIQ — AI-Powered Applicant Tracking System

A production-grade, multi-tenant ATS built with Hono + Cloudflare Workers + D1 Database.

## 🚀 Live Demo

- **Landing Page**: `/`
- **Login**: `/login` → `admin@acme.com` / any password
- **Dashboard**: `/dashboard`
- **Careers Page**: `/careers/acme`
- **Apply to Job**: `/careers/acme/jobs/job_001`
- **Pricing**: `/pricing`

## ✅ Completed Features

### Core Platform
- ✅ Multi-tenant workspace isolation (tenant_id on all records)
- ✅ Session-based authentication with SHA-256 token
- ✅ Role-based access: Admin, HR Manager, Interviewer
- ✅ Workspace registration with custom subdomain
- ✅ Secure session cookies

### Job Management
- ✅ Create, edit, publish, pause, close jobs
- ✅ Duplicate job postings as templates
- ✅ Salary range, department, location, job type fields
- ✅ Job status badges and analytics

### Careers & Applications
- ✅ Public branded careers page per tenant (`/careers/:subdomain`)
- ✅ Job detail page with full description
- ✅ Public application form with resume text paste
- ✅ Application tracking ID for candidates
- ✅ Rate-limited public endpoints

### AI Pipeline (OpenAI GPT-4o)
- ✅ Resume text parsing → structured JSON (skills, experience, education)
- ✅ Candidate-to-job matching with 0-100% score
- ✅ AI-generated strengths (3), gaps (2), and 2-sentence summary
- ✅ Background AI processing (non-blocking)
- ✅ Re-run analysis on-demand per application

### Kanban Pipeline Board
- ✅ Drag-and-drop candidates through 6 stages
- ✅ Optimistic UI updates with API sync
- ✅ Per-job pipeline filtering
- ✅ Stage count badges, match score badges
- ✅ Semantic score colors (green/amber/red)

### Candidate Profile Slide-over
- ✅ Full candidate profile with AI assessment
- ✅ Tabbed view: Overview / Resume / Interviews / Activity
- ✅ Strengths & gaps display
- ✅ Skills, experience, education from parsed resume
- ✅ Stage mover buttons
- ✅ Add notes to candidate
- ✅ Interview history

### Interview Scheduling
- ✅ Schedule interviews with type, time, duration
- ✅ Assign interviewers from team members
- ✅ Meeting link support
- ✅ Auto-moves candidate to "Interview" stage
- ✅ Interview feedback (rating, recommendation, notes)

### Analytics Dashboard
- ✅ Hiring funnel with stage breakdown bar chart (Chart.js)
- ✅ Key metrics: total applications, avg score, interviews, hires
- ✅ Time-based filtering (this week, this month)
- ✅ Top jobs table with application counts

### Settings & Team
- ✅ Team member management
- ✅ Invite team members with role assignment
- ✅ Workspace settings display

### Marketing Pages (Dark Canvas)
- ✅ Landing page with hero, features grid, CTA, footer
- ✅ Pricing page with 3 tiers (light canvas)
- ✅ Sentry-inspired design system tokens
- ✅ Lime squiggle SVG footer divider

## 🎨 Design System

### Color Palette
- **Primary**: `#150f23` (surface-night) / `#1f1633` (ink-deep)
- **Accent Lime**: `#c2ef4e` (scarce — max 1 per viewport)
- **Accent Violet**: `#6a5fc1` (primary brand)
- **Accent Violet Deep**: `#422082`

### Typography (Rubik)
- Display Hero: 88px/700 (marketing only)
- Heading XL: 30px/500
- Body MD: 16px/500/1.5 line-height (dashboard)
- Body LG: 18px/400/2.0 line-height (marketing)
- Button Cap: 14px/700/0.2px tracking UPPERCASE

### Dual Canvas
- **Dark Canvas**: Marketing/landing pages (`#1f1633` background)
- **Light Canvas**: Dashboard, forms, careers page (`#ffffff` background)

## 🗄️ Database Schema

Tables: `tenants`, `users`, `jobs`, `candidates`, `applications`, `pipeline_stages`, `interviews`, `interview_feedback`, `activity_log`, `email_templates`

## 🔌 API Routes

### Auth
- `POST /api/auth/login` — Login with email + password
- `POST /api/auth/register` — Create company + admin user
- `POST /api/auth/logout` — Clear session
- `GET /api/auth/me` — Get current user

### Jobs
- `GET /api/jobs` — List all jobs (authenticated)
- `POST /api/jobs` — Create job
- `PUT /api/jobs/:id` — Update job
- `POST /api/jobs/:id/duplicate` — Clone job
- `GET /api/jobs/public/list?subdomain=xxx` — Public careers API

### Applications
- `GET /api/applications?job_id=&stage=` — List with filters
- `GET /api/applications/:id` — Full profile with interviews + activity
- `POST /api/applications/:id/stage` — Move to stage
- `POST /api/applications/:id/analyze` — Re-run AI analysis
- `POST /api/applications/:id/note` — Add note

### Candidates
- `POST /api/candidates/apply` — Public application submission
- `GET /api/candidates` — List all candidates
- `POST /api/candidates/:id/parse` — Parse resume with AI

### Interviews
- `GET /api/interviews` — List all interviews
- `POST /api/interviews` — Schedule interview
- `POST /api/interviews/:id/feedback` — Submit feedback

### Dashboard
- `GET /api/dashboard/stats` — Key metrics
- `GET /api/dashboard/funnel` — Stage breakdown
- `GET /api/dashboard/recent-activity` — Activity feed
- `GET /api/dashboard/top-jobs` — Top performing jobs
- `GET /api/dashboard/team` — Team members

## ⚙️ Environment Variables

Set in `.dev.vars` for local development or Cloudflare secrets for production:

```
OPENAI_API_KEY=sk-...    # For resume parsing + AI matching
JWT_SECRET=your-secret   # For future JWT signing
```

## 🚀 Deployment

```bash
# Local development
npm run db:migrate:local
npm run db:seed
npm run build
pm2 start ecosystem.config.cjs

# Production (Cloudflare Pages)
npx wrangler d1 create hireiq-production
npx wrangler d1 migrations apply hireiq-production
npm run deploy
```

## 🔧 Tech Stack

- **Runtime**: Cloudflare Workers (Hono framework)
- **Database**: Cloudflare D1 (SQLite)
- **AI**: OpenAI GPT-4o-mini
- **Frontend**: Vanilla JS + TailwindCSS CDN + Chart.js
- **Drag & Drop**: Native HTML5 drag-and-drop API
- **Auth**: SHA-256 session tokens (cookie + Bearer)
- **Build**: Vite + @hono/vite-cloudflare-pages

## 📋 Roadmap (Not Yet Implemented)

- [ ] Email notifications (SendGrid/Resend)
- [ ] Google Calendar / Outlook integration
- [ ] Stripe billing (subscription management)
- [ ] Webhook support (Slack notifications)
- [ ] GDPR data deletion requests
- [ ] Real-time updates (WebSockets/SSE)
- [ ] Bulk actions (bulk reject with auto-email)
- [ ] PDF resume viewer in panel
- [ ] Qdrant vector DB for semantic search
- [ ] Mobile-optimized Kanban (list view <576px)

---

**Demo Account**: `admin@acme.com` | password: any (demo mode)
