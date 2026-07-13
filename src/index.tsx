// HireIQ - AI-Powered ATS Main Entry Point

import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'
import type { Bindings, Variables } from './types/index'
import authRoutes from './routes/auth'
import jobsRoutes from './routes/jobs'
import candidatesRoutes from './routes/candidates'
import applicationsRoutes from './routes/applications'
import interviewsRoutes from './routes/interviews'
import dashboardRoutes from './routes/dashboard'

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>()

// CORS
app.use('/api/*', cors({
  origin: ['*'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'Cookie'],
  credentials: true,
}))

// Serve static files
app.use('/static/*', serveStatic({ root: './public' }))

// API Routes
app.route('/api/auth', authRoutes)
app.route('/api/jobs', jobsRoutes)
app.route('/api/candidates', candidatesRoutes)
app.route('/api/applications', applicationsRoutes)
app.route('/api/interviews', interviewsRoutes)
app.route('/api/dashboard', dashboardRoutes)

// Health check
app.get('/api/health', (c) => c.json({ status: 'ok', service: 'HireIQ', version: '1.0.0' }))

// Favicon
app.get('/favicon.ico', (c) => {
  return new Response(null, { status: 204 })
})
app.get('/favicon.svg', serveStatic({ root: './public', path: '/static/favicon.svg' }))

// Public careers page route
app.get('/careers/:subdomain', async (c) => {
  const subdomain = c.req.param('subdomain')
  return c.html(getCareersPage(subdomain))
})

// Public job detail + apply
app.get('/careers/:subdomain/jobs/:jobId', async (c) => {
  const subdomain = c.req.param('subdomain')
  const jobId = c.req.param('jobId')
  return c.html(getJobDetailPage(subdomain, jobId))
})

// Application status tracking
app.get('/apply/status/:appId', async (c) => {
  const appId = c.req.param('appId')
  return c.html(getApplicationStatusPage(appId))
})

// Dashboard SPA (catch-all for dashboard routes)
app.get('/dashboard/*', (c) => c.html(getDashboardHTML()))
app.get('/dashboard', (c) => c.html(getDashboardHTML()))

// Marketing landing page
app.get('/', (c) => c.html(getLandingPage()))

// Pricing page
app.get('/pricing', (c) => c.html(getPricingPage()))

// Auth pages
app.get('/login', (c) => c.html(getLoginPage()))
app.get('/register', (c) => c.html(getRegisterPage()))

// =====================
// HTML PAGE GENERATORS
// =====================

function getBaseHead(title: string, extraStyles: string = '') {
  return `
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title} | HireIQ</title>
    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    <link rel="shortcut icon" href="/favicon.svg">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            'ink-deep': '#1f1633',
            'ink': '#1f1633',
            'accent-lime': '#c2ef4e',
            'accent-pink': '#fa7faa',
            'accent-violet': '#6a5fc1',
            'accent-violet-deep': '#422082',
            'accent-violet-mid': '#79628c',
            'surface-dark': '#1f1633',
            'surface-night': '#150f23',
            'hairline-violet': '#362d59',
            'hairline-cool': '#cfcfdb',
            'hairline-cloud': '#e5e7eb',
          },
          fontFamily: {
            'rubik': ['Rubik', 'system-ui', 'sans-serif'],
          },
          borderRadius: {
            'xs': '4px',
            'sm': '6px',
            'md': '8px',
            'lg': '10px',
            'xl': '12px',
            'xxl': '18px',
          },
          boxShadow: {
            'focus': '0 0 0 3px rgba(59,130,246,0.5)',
            'glow': '0 0 40px rgba(106,95,193,0.35), 0 8px 32px rgba(0,0,0,0.4)',
          }
        }
      }
    }
    </script>
    <style>
      * { font-family: 'Rubik', system-ui, sans-serif; box-sizing: border-box; }
      :focus-visible { outline: 2px solid rgba(59,130,246,0.5); outline-offset: 2px; }
      .btn-primary { display:inline-flex; align-items:center; justify-content:center; padding:12px 24px; background:#1f1633; color:#fff; border-radius:8px; font-size:14px; font-weight:700; letter-spacing:0.2px; text-transform:uppercase; cursor:pointer; border:none; transition:all 0.2s; text-decoration:none; }
      .btn-primary:hover { background:#150f23; transform:translateY(-1px); }
      .btn-inverted { display:inline-flex; align-items:center; justify-content:center; padding:12px 24px; background:#fff; color:#1f1633; border-radius:8px; font-size:14px; font-weight:700; letter-spacing:0.2px; text-transform:uppercase; cursor:pointer; border:none; transition:all 0.2s; text-decoration:none; box-shadow:0 0 40px rgba(106,95,193,0.35); }
      .btn-inverted:hover { background:#f5f5f5; transform:translateY(-1px); }
      .btn-ghost-dark { display:inline-flex; align-items:center; justify-content:center; padding:12px 24px; background:transparent; color:rgba(255,255,255,0.85); border-radius:8px; font-size:14px; font-weight:500; letter-spacing:0.2px; text-transform:uppercase; cursor:pointer; border:1.5px solid rgba(255,255,255,0.25); transition:all 0.2s; text-decoration:none; }
      .btn-ghost-dark:hover { border-color:rgba(255,255,255,0.5); background:rgba(255,255,255,0.05); }
      .btn-violet { display:inline-flex; align-items:center; justify-content:center; padding:10px 20px; background:#6a5fc1; color:#fff; border-radius:8px; font-size:14px; font-weight:700; letter-spacing:0.2px; text-transform:uppercase; cursor:pointer; border:none; transition:all 0.2s; text-decoration:none; }
      .btn-violet:hover { background:#422082; }
      .btn-ghost-light { display:inline-flex; align-items:center; justify-content:center; padding:10px 20px; background:transparent; color:#1f1633; border-radius:8px; font-size:14px; font-weight:500; letter-spacing:0.2px; text-transform:uppercase; cursor:pointer; border:1.5px solid #cfcfdb; transition:all 0.2s; text-decoration:none; }
      .btn-ghost-light:hover { border-color:#6a5fc1; color:#6a5fc1; }
      .btn-danger { display:inline-flex; align-items:center; justify-content:center; padding:10px 20px; background:#ef4444; color:#fff; border-radius:8px; font-size:14px; font-weight:700; letter-spacing:0.2px; text-transform:uppercase; cursor:pointer; border:none; transition:all 0.2s; text-decoration:none; }
      .score-high { background:#dcfce7; color:#15803d; }
      .score-mid { background:#fef9c3; color:#a16207; }
      .score-low { background:#fee2e2; color:#b91c1c; }
      .card { background:#fff; border:1px solid #e5e7eb; border-radius:12px; }
      .input { width:100%; padding:10px 14px; border:1.5px solid #cfcfdb; border-radius:6px; font-size:16px; font-weight:500; color:#1f1633; outline:none; transition:border-color 0.2s; background:#fff; }
      .input:focus { border-color:#6a5fc1; box-shadow:inset 0 0 0 1px #6a5fc1; }
      .label { display:block; font-size:16px; font-weight:500; color:#1f1633; margin-bottom:6px; }
      .badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:4px; font-size:10px; font-weight:600; letter-spacing:0.25px; text-transform:uppercase; }
      .pill-stage { display:inline-flex; align-items:center; padding:4px 10px; border-radius:12px; font-size:12px; font-weight:600; }
      .tab-btn { padding:10px 16px; font-size:14px; font-weight:500; color:#79628c; border:none; background:none; cursor:pointer; border-bottom:2px solid transparent; transition:all 0.2s; }
      .tab-btn.active { color:#6a5fc1; border-bottom-color:#6a5fc1; }
      .kanban-col { min-width:280px; max-width:280px; }
      .kanban-card { background:#fff; border:1px solid #e5e7eb; border-radius:12px; padding:16px; cursor:pointer; transition:border-color 0.2s; }
      .kanban-card:hover { border-color:#6a5fc1; }
      .kanban-card.dragging { opacity:0.5; }
      .kanban-card.drag-over { border-color:#c2ef4e; border-style:dashed; }
      .avatar { width:36px; height:36px; border-radius:50%; background:linear-gradient(135deg, #6a5fc1, #422082); display:flex; align-items:center; justify-content:center; color:#fff; font-size:14px; font-weight:600; flex-shrink:0; }
      .avatar-lg { width:56px; height:56px; border-radius:50%; background:linear-gradient(135deg, #6a5fc1, #422082); display:flex; align-items:center; justify-content:center; color:#fff; font-size:20px; font-weight:600; flex-shrink:0; }
      .slide-panel { position:fixed; top:0; right:-600px; width:600px; max-width:100vw; height:100vh; background:#fff; box-shadow:-8px 0 40px rgba(0,0,0,0.15); z-index:1000; transition:right 0.3s ease; overflow-y:auto; }
      .slide-panel.open { right:0; }
      .overlay { position:fixed; inset:0; background:rgba(0,0,0,0.4); z-index:999; display:none; }
      .overlay.open { display:block; }
      .modal { position:fixed; inset:0; z-index:1100; display:flex; align-items:center; justify-content:center; padding:24px; }
      .modal-backdrop { position:fixed; inset:0; background:rgba(0,0,0,0.5); }
      .modal-content { position:relative; background:#fff; border-radius:12px; padding:32px; width:100%; max-width:560px; box-shadow:0 20px 60px rgba(0,0,0,0.2); z-index:1; max-height:90vh; overflow-y:auto; }
      .sidebar-link { display:flex; align-items:center; gap:10px; padding:10px 16px; border-radius:8px; font-size:15px; font-weight:500; color:#79628c; text-decoration:none; transition:all 0.2s; cursor:pointer; }
      .sidebar-link:hover, .sidebar-link.active { background:#f5f3ff; color:#6a5fc1; }
      .sidebar-link i { width:18px; text-align:center; }
      .score-ring { width:64px; height:64px; position:relative; }
      .toast { position:fixed; bottom:24px; right:24px; z-index:9999; background:#1f1633; color:#fff; padding:14px 20px; border-radius:10px; font-size:15px; font-weight:500; display:flex; align-items:center; gap:10px; box-shadow:0 8px 32px rgba(0,0,0,0.3); transform:translateY(100px); opacity:0; transition:all 0.3s; }
      .toast.show { transform:translateY(0); opacity:1; }
      .toast.success { border-left:4px solid #c2ef4e; }
      .toast.error { border-left:4px solid #ef4444; }
      .lime-chip { display:inline-block; background:#c2ef4e; color:#1f1633; border-radius:4px; padding:0 6px; }
      .starfield { background-image: radial-gradient(1px 1px at 20% 30%, rgba(255,255,255,0.4) 0%, transparent 100%), radial-gradient(1px 1px at 60% 70%, rgba(255,255,255,0.3) 0%, transparent 100%), radial-gradient(1px 1px at 80% 20%, rgba(255,255,255,0.2) 0%, transparent 100%), radial-gradient(1px 1px at 40% 80%, rgba(255,255,255,0.25) 0%, transparent 100%); }
      .squiggle-lime { stroke: #c2ef4e; fill: none; stroke-width: 3; stroke-linecap: round; }
      select.input { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%236a5fc1' stroke-width='2' fill='none'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 14px center; padding-right: 36px; }
      .select-violet { background:#422082; color:#fff; border:none; border-radius:8px; padding:10px 36px 10px 14px; font-size:15px; font-weight:500; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23fff' stroke-width='2' fill='none'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 14px center; appearance: none; cursor: pointer; }
      .drag-handle { cursor: grab; }
      .drag-handle:active { cursor: grabbing; }
      .recharts-placeholder { background: linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%); border-radius: 12px; }
      @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
      .fade-in { animation: fadeIn 0.3s ease forwards; }
      @keyframes spin { to { transform: rotate(360deg); } }
      .spinner { animation: spin 0.8s linear infinite; }
      .empty-state { text-align: center; padding: 48px 24px; color: #79628c; }
      .empty-state i { font-size: 40px; margin-bottom: 16px; opacity: 0.4; }
      ${extraStyles}
    </style>
  `
}

function getLandingPage(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  ${getBaseHead('AI-Powered ATS for Modern Teams')}
  <style>
    body { background:#150f23; color:#fff; margin:0; }
    .hero-bg { background:#1f1633; }
    .feature-card { background:#1f1633; border:1px solid #362d59; border-radius:18px; }
    .feature-card-violet { background:#422082; border-radius:18px; }
    .ui-mock { background:#0f0a1e; border:1px solid #362d59; border-radius:18px; overflow:hidden; }
    .ui-mock-bar { background:#150f23; padding:10px 16px; display:flex; align-items:center; gap:8px; }
    .dot { width:10px; height:10px; border-radius:50%; }
    .pricing-card-dark { background:#fff; border:1px solid #e5e7eb; border-radius:12px; padding:32px; }
    .pricing-card-featured { background:#150f23; border:1px solid #362d59; border-radius:12px; padding:32px; }
  </style>
</head>
<body>
<!-- TOP NAV (dark) -->
<header style="background:#1f1633; border-bottom:1px solid #362d59; position:sticky; top:0; z-index:100;">
  <nav style="max-width:1152px; margin:0 auto; padding:0 24px; height:64px; display:flex; align-items:center; justify-content:space-between;">
    <a href="/" style="display:flex; align-items:center; gap:10px; text-decoration:none;">
      <div style="width:32px; height:32px; background:#c2ef4e; border-radius:8px; display:flex; align-items:center; justify-content:center;">
        <i class="fas fa-brain" style="color:#1f1633; font-size:16px;"></i>
      </div>
      <span style="font-size:20px; font-weight:700; color:#fff;">HireIQ</span>
    </a>
    <div style="display:flex; align-items:center; gap:32px;" class="nav-links">
      <a href="#features" style="color:rgba(255,255,255,0.72); text-decoration:none; font-size:15px; font-weight:500;">Features</a>
      <a href="/pricing" style="color:rgba(255,255,255,0.72); text-decoration:none; font-size:15px; font-weight:500;">Pricing</a>
      <a href="/login" style="color:rgba(255,255,255,0.72); text-decoration:none; font-size:15px; font-weight:500;">Login</a>
    </div>
    <div style="display:flex; gap:12px;">
      <a href="/login" class="btn-ghost-dark" style="padding:8px 18px;">GET DEMO</a>
      <a href="/register" class="btn-inverted" style="padding:8px 18px;">GET STARTED</a>
    </div>
  </nav>
</header>

<!-- HERO SECTION -->
<section class="starfield" style="padding:100px 24px 80px; text-align:center; position:relative; overflow:hidden; background:#150f23;">
  <div style="position:absolute; inset:0; background:radial-gradient(ellipse 60% 50% at 50% 0%, rgba(106,95,193,0.2) 0%, transparent 70%); pointer-events:none;"></div>
  <div style="max-width:800px; margin:0 auto; position:relative;">
    <div style="display:inline-block; background:rgba(194,239,78,0.12); border:1px solid rgba(194,239,78,0.3); border-radius:20px; padding:6px 16px; margin-bottom:24px;">
      <span style="color:#c2ef4e; font-size:13px; font-weight:600; letter-spacing:0.5px; text-transform:uppercase;">AI-Powered Recruiting</span>
    </div>
    <h1 style="font-size:clamp(48px,7vw,88px); font-weight:700; line-height:1.05; margin:0 0 24px; letter-spacing:-1px;">
      Hire <span class="lime-chip">smarter</span>,<br>not harder
    </h1>
    <p style="font-size:18px; font-weight:400; line-height:2.0; color:rgba(255,255,255,0.72); margin:0 0 40px; max-width:600px; margin-left:auto; margin-right:auto;">
      HireIQ is the AI-native ATS that automatically parses resumes, ranks candidates by fit, 
      and manages your entire hiring pipeline — so your team can focus on people, not paperwork.
    </p>
    <div style="display:flex; gap:16px; justify-content:center; flex-wrap:wrap;">
      <a href="/register" class="btn-inverted" style="padding:14px 32px; font-size:15px; box-shadow:0 0 60px rgba(106,95,193,0.5);">
        <i class="fas fa-rocket" style="margin-right:8px;"></i>START HIRING FREE
      </a>
      <a href="/login" class="btn-ghost-dark" style="padding:14px 32px; font-size:15px;">
        <i class="fas fa-play" style="margin-right:8px; font-size:12px;"></i>WATCH DEMO
      </a>
    </div>
    <p style="margin-top:20px; font-size:13px; color:rgba(255,255,255,0.4);">No credit card required · Free 14-day trial · Setup in 5 minutes</p>
  </div>
  
  <!-- UI MOCK: Kanban Board Preview -->
  <div style="max-width:900px; margin:60px auto 0; transform:rotate(-1.5deg); position:relative;">
    <div class="ui-mock" style="transform:perspective(1200px) rotateX(8deg);">
      <div class="ui-mock-bar">
        <div class="dot" style="background:#ef4444;"></div>
        <div class="dot" style="background:#f59e0b;"></div>
        <div class="dot" style="background:#22c55e;"></div>
        <span style="color:rgba(255,255,255,0.4); font-size:12px; margin-left:8px;">HireIQ — Senior Frontend Engineer Pipeline</span>
      </div>
      <div style="padding:20px; display:flex; gap:16px; overflow:hidden; min-height:220px;">
        ${['Applied (12)', 'Screening (8)', 'Interview (5)', 'Offer (2)'].map((col, i) => `
          <div style="min-width:180px; background:rgba(255,255,255,0.04); border-radius:10px; padding:12px;">
            <div style="font-size:12px; font-weight:600; color:rgba(255,255,255,0.6); margin-bottom:10px;">${col}</div>
            ${i < 3 ? `
              <div style="background:rgba(255,255,255,0.06); border-radius:8px; padding:10px; margin-bottom:8px;">
                <div style="display:flex; gap:8px; align-items:center; margin-bottom:6px;">
                  <div style="width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,#6a5fc1,#422082);"></div>
                  <div style="font-size:12px; font-weight:500; color:#fff;">${['Jordan Kim', 'Mei Zhang', 'Aisha O.'][i]}</div>
                </div>
                <div style="display:inline-block; background:${['#dcfce7','#dcfce7','#fef9c3'][i]}; color:${['#15803d','#15803d','#a16207'][i]}; border-radius:4px; padding:2px 6px; font-size:10px; font-weight:600;">${['94%','97%','78%'][i]} Match</div>
              </div>
            ` : ''}
          </div>
        `).join('')}
      </div>
    </div>
  </div>
</section>

<!-- FEATURES SECTION -->
<section id="features" style="padding:96px 24px; background:#1f1633;">
  <div style="max-width:1152px; margin:0 auto;">
    <div style="text-align:center; margin-bottom:64px;">
      <p style="font-size:15px; font-weight:500; text-transform:uppercase; letter-spacing:0.5px; color:#c2ef4e; margin-bottom:16px;">FEATURES</p>
      <h2 style="font-size:clamp(32px,4vw,60px); font-weight:500; color:#fff; margin:0;">Everything you need to hire better</h2>
    </div>
    
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(320px, 1fr)); gap:24px;">
      ${[
        { icon: 'fa-brain', title: 'AI Resume Parsing', desc: 'Automatically extract name, skills, experience, and education from any resume format. Our AI reads PDFs and DOCX in seconds.', color: '#c2ef4e' },
        { icon: 'fa-chart-bar', title: 'Smart Matching', desc: 'Every candidate gets an AI-generated match score (0-100%), with strengths, gaps, and a 2-sentence summary — instantly.', color: '#6a5fc1' },
        { icon: 'fa-columns', title: 'Kanban Pipeline', desc: 'Drag-and-drop candidates through your hiring stages. Real-time sync across your entire team with custom pipeline stages.', color: '#fa7faa' },
        { icon: 'fa-calendar', title: 'Interview Scheduling', desc: 'One-click scheduling with Google/Outlook integration. Auto-send calendar invites with meeting links to candidates.', color: '#6a5fc1' },
        { icon: 'fa-users', title: 'Multi-Tenant SaaS', desc: 'Full workspace isolation per company. Each tenant gets their own branded careers page, pipeline, and analytics.', color: '#c2ef4e' },
        { icon: 'fa-chart-line', title: 'Hiring Analytics', desc: 'Funnel analytics, time-to-hire metrics, source tracking, and team performance — all in one dashboard.', color: '#422082' },
      ].map(f => `
        <div class="feature-card" style="padding:32px;">
          <div style="width:48px; height:48px; background:rgba(${f.color === '#c2ef4e' ? '194,239,78' : f.color === '#6a5fc1' ? '106,95,193' : f.color === '#fa7faa' ? '250,127,170' : '66,32,130'},0.15); border-radius:12px; display:flex; align-items:center; justify-content:center; margin-bottom:20px;">
            <i class="fas ${f.icon}" style="color:${f.color}; font-size:20px;"></i>
          </div>
          <h3 style="font-size:20px; font-weight:600; color:#fff; margin:0 0 12px;">${f.title}</h3>
          <p style="font-size:15px; line-height:1.6; color:rgba(255,255,255,0.65); margin:0;">${f.desc}</p>
        </div>
      `).join('')}
    </div>
  </div>
</section>

<!-- CTA SECTION -->
<section style="padding:96px 24px; background:#150f23; text-align:center;">
  <div style="max-width:600px; margin:0 auto;">
    <h2 style="font-size:clamp(32px,4vw,48px); font-weight:700; color:#fff; margin:0 0 20px;">Ready to hire smarter?</h2>
    <p style="font-size:18px; line-height:1.8; color:rgba(255,255,255,0.65); margin:0 0 40px;">Join hundreds of teams using HireIQ to find and hire top talent faster with the power of AI.</p>
    <a href="/register" class="btn-inverted" style="padding:16px 40px; font-size:15px; box-shadow:0 0 60px rgba(106,95,193,0.5);">
      START YOUR FREE TRIAL
    </a>
  </div>
</section>

<!-- FOOTER -->
<footer style="background:#1f1633; border-top:1px solid #362d59; padding:0 24px 40px;">
  <!-- Lime squiggle divider -->
  <div style="text-align:center; margin-bottom:48px; margin-top:-2px;">
    <svg width="200" height="20" viewBox="0 0 200 20">
      <path d="M0,10 C20,0 40,20 60,10 C80,0 100,20 120,10 C140,0 160,20 180,10 C190,5 196,8 200,10" class="squiggle-lime"/>
    </svg>
  </div>
  <div style="max-width:1152px; margin:0 auto;">
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:40px; margin-bottom:48px;">
      <div>
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:16px;">
          <div style="width:28px; height:28px; background:#c2ef4e; border-radius:6px; display:flex; align-items:center; justify-content:center;">
            <i class="fas fa-brain" style="color:#1f1633; font-size:13px;"></i>
          </div>
          <span style="font-size:16px; font-weight:700; color:#fff;">HireIQ</span>
        </div>
        <p style="font-size:13px; color:rgba(255,255,255,0.45); line-height:1.6;">AI-powered ATS for modern recruiting teams.</p>
      </div>
      ${[
        { title: 'Product', links: ['Features', 'Pricing', 'Changelog', 'Roadmap'] },
        { title: 'Company', links: ['About', 'Blog', 'Careers', 'Contact'] },
        { title: 'Legal', links: ['Privacy', 'Terms', 'GDPR', 'Security'] },
      ].map(col => `
        <div>
          <h4 style="font-size:13px; font-weight:600; text-transform:uppercase; letter-spacing:0.5px; color:rgba(255,255,255,0.4); margin:0 0 16px;">${col.title}</h4>
          ${col.links.map(l => `<a href="#" style="display:block; color:rgba(255,255,255,0.65); text-decoration:none; font-size:14px; margin-bottom:10px; transition:color 0.2s;" onmouseover="this.style.color='#fff'" onmouseout="this.style.color='rgba(255,255,255,0.65)'">${l}</a>`).join('')}
        </div>
      `).join('')}
    </div>
    <div style="border-top:1px solid #362d59; padding-top:24px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
      <p style="font-size:13px; color:rgba(255,255,255,0.35); margin:0;">© 2024 HireIQ. All rights reserved.</p>
      <div style="display:flex; gap:16px;">
        ${['fa-twitter', 'fa-linkedin', 'fa-github'].map(icon => `
          <a href="#" style="color:rgba(255,255,255,0.35); font-size:16px; transition:color 0.2s;" onmouseover="this.style.color='#c2ef4e'" onmouseout="this.style.color='rgba(255,255,255,0.35)'">
            <i class="fab ${icon}"></i>
          </a>
        `).join('')}
      </div>
    </div>
  </div>
</footer>
</body>
</html>`
}

function getLoginPage(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  ${getBaseHead('Sign In')}
</head>
<body style="background:#f8f7ff; min-height:100vh; display:flex; flex-direction:column;">
<!-- Light Nav -->
<header style="background:#fff; border-bottom:1px solid #e5e7eb; position:sticky; top:0; z-index:100;">
  <nav style="max-width:1152px; margin:0 auto; padding:0 24px; height:64px; display:flex; align-items:center; justify-content:space-between;">
    <a href="/" style="display:flex; align-items:center; gap:10px; text-decoration:none;">
      <div style="width:32px; height:32px; background:#c2ef4e; border-radius:8px; display:flex; align-items:center; justify-content:center;">
        <i class="fas fa-brain" style="color:#1f1633; font-size:16px;"></i>
      </div>
      <span style="font-size:20px; font-weight:700; color:#1f1633;">HireIQ</span>
    </a>
    <div style="display:flex; gap:12px;">
      <span style="font-size:14px; color:#79628c; margin:auto;">Don't have an account?</span>
      <a href="/register" class="btn-primary" style="padding:8px 18px;">GET STARTED</a>
    </div>
  </nav>
</header>

<main style="flex:1; display:flex; align-items:center; justify-content:center; padding:48px 24px;">
  <div style="width:100%; max-width:440px;">
    <div style="text-align:center; margin-bottom:40px;">
      <h1 style="font-size:30px; font-weight:500; color:#1f1633; margin:0 0 8px;">Welcome back</h1>
      <p style="font-size:15px; color:#79628c; margin:0;">Sign in to your HireIQ workspace</p>
    </div>
    
    <div class="card" style="padding:36px;">
      <form id="loginForm">
        <div style="margin-bottom:20px;">
          <label class="label" for="email">Work Email</label>
          <input type="email" id="email" class="input" placeholder="you@company.com" required>
        </div>
        <div style="margin-bottom:20px;">
          <label class="label" for="password">Password</label>
          <input type="password" id="password" class="input" placeholder="••••••••" required>
        </div>
        <div id="loginError" style="display:none; background:#fee2e2; color:#b91c1c; padding:12px; border-radius:6px; font-size:14px; margin-bottom:16px;"></div>
        <button type="submit" class="btn-primary" style="width:100%; padding:14px; font-size:15px;" id="loginBtn">
          SIGN IN
        </button>
      </form>
      
      <div style="border-top:1px solid #e5e7eb; margin:24px 0;"></div>
      
      <div style="background:#f5f3ff; border-radius:8px; padding:16px;">
        <p style="font-size:13px; font-weight:600; color:#6a5fc1; margin:0 0 8px;">Demo Credentials</p>
        <p style="font-size:13px; color:#79628c; margin:0 0 4px;"><strong>Email:</strong> admin@acme.com</p>
        <p style="font-size:13px; color:#79628c; margin:0 0 12px;"><strong>Password:</strong> any (demo mode)</p>
        <button onclick="document.getElementById('email').value='admin@acme.com'; document.getElementById('password').value='demo1234';" 
                style="font-size:12px; color:#6a5fc1; background:none; border:1px solid #6a5fc1; border-radius:4px; padding:4px 10px; cursor:pointer;">
          Fill Demo Credentials
        </button>
      </div>
    </div>
    
    <p style="text-align:center; margin-top:24px; font-size:14px; color:#79628c;">
      New to HireIQ? <a href="/register" style="color:#6a5fc1; font-weight:600;">Create an account</a>
    </p>
  </div>
</main>

<script>
document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('loginBtn');
  const err = document.getElementById('loginError');
  btn.textContent = 'SIGNING IN...';
  btn.disabled = true;
  err.style.display = 'none';
  
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        email: document.getElementById('email').value,
        password: document.getElementById('password').value,
      })
    });
    const data = await res.json();
    
    if (data.success) {
      localStorage.setItem('hireiq_token', data.data.token);
      localStorage.setItem('hireiq_user', JSON.stringify(data.data.user));
      window.location.href = '/dashboard';
    } else {
      err.textContent = data.error || 'Login failed';
      err.style.display = 'block';
      btn.textContent = 'SIGN IN';
      btn.disabled = false;
    }
  } catch(e) {
    err.textContent = 'Connection error. Please try again.';
    err.style.display = 'block';
    btn.textContent = 'SIGN IN';
    btn.disabled = false;
  }
});
</script>
</body>
</html>`
}

function getRegisterPage(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  ${getBaseHead('Create Account')}
</head>
<body style="background:#f8f7ff; min-height:100vh; display:flex; flex-direction:column;">
<header style="background:#fff; border-bottom:1px solid #e5e7eb; position:sticky; top:0; z-index:100;">
  <nav style="max-width:1152px; margin:0 auto; padding:0 24px; height:64px; display:flex; align-items:center; justify-content:space-between;">
    <a href="/" style="display:flex; align-items:center; gap:10px; text-decoration:none;">
      <div style="width:32px; height:32px; background:#c2ef4e; border-radius:8px; display:flex; align-items:center; justify-content:center;">
        <i class="fas fa-brain" style="color:#1f1633; font-size:16px;"></i>
      </div>
      <span style="font-size:20px; font-weight:700; color:#1f1633;">HireIQ</span>
    </a>
    <a href="/login" style="font-size:14px; color:#6a5fc1; font-weight:500;">Already have an account? Sign in</a>
  </nav>
</header>

<main style="flex:1; display:flex; align-items:center; justify-content:center; padding:48px 24px;">
  <div style="width:100%; max-width:480px;">
    <div style="text-align:center; margin-bottom:40px;">
      <h1 style="font-size:30px; font-weight:500; color:#1f1633; margin:0 0 8px;">Start hiring smarter</h1>
      <p style="font-size:15px; color:#79628c; margin:0;">14-day free trial · No credit card required</p>
    </div>
    
    <div class="card" style="padding:36px;">
      <form id="registerForm">
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:20px;">
          <div>
            <label class="label" for="name">Your Name</label>
            <input type="text" id="name" class="input" placeholder="Jane Smith" required>
          </div>
          <div>
            <label class="label" for="company">Company Name</label>
            <input type="text" id="company" class="input" placeholder="Acme Corp" required>
          </div>
        </div>
        <div style="margin-bottom:20px;">
          <label class="label" for="subdomain">Workspace URL</label>
          <div style="display:flex; align-items:center; border:1.5px solid #cfcfdb; border-radius:6px; overflow:hidden; background:#fff;">
            <input type="text" id="subdomain" style="flex:1; padding:10px 14px; border:none; outline:none; font-size:16px; font-weight:500;" placeholder="acme" required>
            <span style="padding:10px 14px; background:#f5f3ff; color:#79628c; font-size:14px; border-left:1px solid #cfcfdb; white-space:nowrap;">.hireiq.com</span>
          </div>
        </div>
        <div style="margin-bottom:20px;">
          <label class="label" for="regEmail">Work Email</label>
          <input type="email" id="regEmail" class="input" placeholder="you@company.com" required>
        </div>
        <div style="margin-bottom:24px;">
          <label class="label" for="regPassword">Password</label>
          <input type="password" id="regPassword" class="input" placeholder="Min. 8 characters" required minlength="8">
        </div>
        <div id="regError" style="display:none; background:#fee2e2; color:#b91c1c; padding:12px; border-radius:6px; font-size:14px; margin-bottom:16px;"></div>
        <button type="submit" class="btn-primary" style="width:100%; padding:14px; font-size:15px;" id="regBtn">
          CREATE WORKSPACE
        </button>
      </form>
    </div>
    <p style="text-align:center; margin-top:16px; font-size:12px; color:#79628c;">
      By creating an account, you agree to our <a href="#" style="color:#6a5fc1;">Terms</a> and <a href="#" style="color:#6a5fc1;">Privacy Policy</a>
    </p>
  </div>
</main>

<script>
document.getElementById('company').addEventListener('input', function() {
  const slug = this.value.toLowerCase().replace(/[^a-z0-9]/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'');
  document.getElementById('subdomain').value = slug;
});

document.getElementById('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('regBtn');
  const err = document.getElementById('regError');
  btn.textContent = 'CREATING...';
  btn.disabled = true;
  err.style.display = 'none';
  
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        name: document.getElementById('name').value,
        email: document.getElementById('regEmail').value,
        password: document.getElementById('regPassword').value,
        company_name: document.getElementById('company').value,
        subdomain: document.getElementById('subdomain').value,
      })
    });
    const data = await res.json();
    
    if (data.success) {
      localStorage.setItem('hireiq_token', data.data.token);
      localStorage.setItem('hireiq_user', JSON.stringify(data.data.user));
      window.location.href = '/dashboard';
    } else {
      err.textContent = data.error || 'Registration failed';
      err.style.display = 'block';
      btn.textContent = 'CREATE WORKSPACE';
      btn.disabled = false;
    }
  } catch(e) {
    err.textContent = 'Connection error. Please try again.';
    err.style.display = 'block';
    btn.textContent = 'CREATE WORKSPACE';
    btn.disabled = false;
  }
});
</script>
</body>
</html>`
}

function getCareersPage(subdomain: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  ${getBaseHead('Careers')}
</head>
<body style="background:#f8f7ff; min-height:100vh;">
<header style="background:#fff; border-bottom:1px solid #e5e7eb; padding:0 24px;">
  <div style="max-width:800px; margin:0 auto; height:72px; display:flex; align-items:center; justify-content:space-between;">
    <div id="companyHeader" style="display:flex; align-items:center; gap:12px;">
      <div id="companyLogo" style="width:40px; height:40px; background:linear-gradient(135deg,#6a5fc1,#422082); border-radius:10px; display:flex; align-items:center; justify-content:center; color:#fff; font-size:18px; font-weight:700;"></div>
      <div>
        <div id="companyName" style="font-size:18px; font-weight:600; color:#1f1633;"></div>
        <div style="font-size:13px; color:#79628c;">Careers</div>
      </div>
    </div>
    <a href="https://hireiq.com" style="font-size:12px; color:#79628c; text-decoration:none;">Powered by <strong style="color:#6a5fc1;">HireIQ</strong></a>
  </div>
</header>

<main style="max-width:800px; margin:0 auto; padding:48px 24px;">
  <div id="loading" style="text-align:center; padding:80px 24px; color:#79628c;">
    <i class="fas fa-spinner fa-spin" style="font-size:24px; margin-bottom:16px; display:block;"></i>
    Loading open positions...
  </div>
  
  <div id="jobsContent" style="display:none;">
    <h1 style="font-size:27px; font-weight:500; color:#1f1633; margin:0 0 8px;">Open Positions</h1>
    <p id="jobsCount" style="font-size:15px; color:#79628c; margin:0 0 32px;"></p>
    <div id="jobsList"></div>
  </div>
  
  <div id="noJobs" style="display:none;" class="empty-state">
    <i class="fas fa-briefcase"></i>
    <p style="font-size:18px; font-weight:500; color:#1f1633; margin:0 0 8px;">No open positions right now</p>
    <p style="font-size:15px; color:#79628c; margin:0;">Check back later for new opportunities.</p>
  </div>
</main>

<script>
const subdomain = '${subdomain}';

async function loadJobs() {
  try {
    const res = await fetch('/api/jobs/public/list?subdomain=' + subdomain);
    const data = await res.json();
    
    document.getElementById('loading').style.display = 'none';
    
    if (!data.success || !data.data) {
      document.getElementById('noJobs').style.display = 'block';
      return;
    }
    
    const { company, jobs } = data.data;
    
    // Update company info
    document.getElementById('companyName').textContent = company.name;
    document.getElementById('companyLogo').textContent = company.name.charAt(0).toUpperCase();
    document.title = company.name + ' Careers | HireIQ';
    
    if (!jobs || jobs.length === 0) {
      document.getElementById('noJobs').style.display = 'block';
      return;
    }
    
    document.getElementById('jobsContent').style.display = 'block';
    document.getElementById('jobsCount').textContent = jobs.length + ' open position' + (jobs.length !== 1 ? 's' : '');
    
    const html = jobs.map(job => \`
      <div class="card" style="padding:24px; margin-bottom:16px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px;">
          <div>
            <h3 style="font-size:20px; font-weight:500; color:#1f1633; margin:0 0 8px;">\${job.title}</h3>
            <div style="display:flex; gap:16px; flex-wrap:wrap;">
              \${job.department ? \`<span style="font-size:14px; color:#79628c;"><i class="fas fa-building" style="margin-right:6px; color:#cfcfdb;"></i>\${job.department}</span>\` : ''}
              \${job.location ? \`<span style="font-size:14px; color:#79628c;"><i class="fas fa-map-marker-alt" style="margin-right:6px; color:#cfcfdb;"></i>\${job.location}</span>\` : ''}
              \${job.job_type ? \`<span class="badge" style="background:#f5f3ff; color:#6a5fc1;">\${job.job_type.replace('_',' ')}</span>\` : ''}
            </div>
          </div>
          <a href="/careers/\${subdomain}/jobs/\${job.id}" class="btn-primary" style="padding:10px 20px;">APPLY NOW</a>
        </div>
        \${(job.salary_min && job.salary_max) ? \`
          <div style="margin-top:12px; font-size:14px; color:#6a5fc1; font-weight:500;">
            <i class="fas fa-dollar-sign" style="margin-right:6px;"></i>
            \$\${(job.salary_min/1000).toFixed(0)}k – \$\${(job.salary_max/1000).toFixed(0)}k / year
          </div>
        \` : ''}
      </div>
    \`).join('');
    
    document.getElementById('jobsList').innerHTML = html;
  } catch (e) {
    document.getElementById('loading').style.display = 'none';
    document.getElementById('noJobs').style.display = 'block';
  }
}

loadJobs();
</script>
</body>
</html>`
}

function getJobDetailPage(subdomain: string, jobId: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  ${getBaseHead('Apply')}
</head>
<body style="background:#f8f7ff; min-height:100vh;">
<header style="background:#fff; border-bottom:1px solid #e5e7eb; padding:0 24px;">
  <div style="max-width:760px; margin:0 auto; height:64px; display:flex; align-items:center; gap:16px;">
    <a href="/careers/${subdomain}" style="color:#79628c; font-size:14px; text-decoration:none;">
      <i class="fas fa-arrow-left" style="margin-right:8px;"></i>Back to jobs
    </a>
  </div>
</header>

<main style="max-width:760px; margin:0 auto; padding:40px 24px;">
  <div id="loading" style="text-align:center; padding:60px; color:#79628c;">
    <i class="fas fa-spinner fa-spin" style="font-size:24px;"></i>
  </div>
  <div id="content" style="display:none;">
    <div class="card" style="padding:32px; margin-bottom:24px;">
      <h1 id="jobTitle" style="font-size:27px; font-weight:500; color:#1f1633; margin:0 0 12px;"></h1>
      <div id="jobMeta" style="display:flex; gap:16px; flex-wrap:wrap; margin-bottom:20px;"></div>
      <div id="jobSalary" style="margin-bottom:24px;"></div>
      <h3 style="font-size:16px; font-weight:600; color:#1f1633; margin:0 0 8px;">About the Role</h3>
      <p id="jobDesc" style="font-size:15px; line-height:1.7; color:#4b5563; margin:0 0 24px; white-space:pre-wrap;"></p>
      <h3 style="font-size:16px; font-weight:600; color:#1f1633; margin:0 0 8px;">Requirements</h3>
      <p id="jobReqs" style="font-size:15px; line-height:1.7; color:#4b5563; margin:0; white-space:pre-wrap;"></p>
    </div>
    
    <!-- Application Form -->
    <div class="card" style="padding:32px;">
      <h2 style="font-size:24px; font-weight:500; color:#1f1633; margin:0 0 24px;">Apply for this position</h2>
      
      <form id="applyForm">
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:20px;">
          <div>
            <label class="label">Full Name *</label>
            <input type="text" id="appName" class="input" placeholder="Jane Smith" required>
          </div>
          <div>
            <label class="label">Email Address *</label>
            <input type="email" id="appEmail" class="input" placeholder="jane@email.com" required>
          </div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:20px;">
          <div>
            <label class="label">Phone Number</label>
            <input type="tel" id="appPhone" class="input" placeholder="+1 (555) 000-0000">
          </div>
          <div>
            <label class="label">Location</label>
            <input type="text" id="appLocation" class="input" placeholder="City, State">
          </div>
        </div>
        <div style="margin-bottom:20px;">
          <label class="label">LinkedIn Profile</label>
          <input type="url" id="appLinkedin" class="input" placeholder="https://linkedin.com/in/...">
        </div>
        <div style="margin-bottom:20px;">
          <label class="label">Resume / CV (paste text for AI parsing)</label>
          <textarea id="appResume" class="input" rows="8" placeholder="Paste your resume text here for AI-powered matching..." style="resize:vertical; line-height:1.6;"></textarea>
          <p style="font-size:12px; color:#79628c; margin:6px 0 0;"><i class="fas fa-robot" style="color:#c2ef4e; margin-right:4px;"></i>Our AI will parse and analyze your resume for instant matching</p>
        </div>
        <div style="margin-bottom:24px;">
          <label class="label">Cover Letter (optional)</label>
          <textarea id="appCover" class="input" rows="4" placeholder="Tell us why you're excited about this role..." style="resize:vertical; line-height:1.6;"></textarea>
        </div>
        
        <div id="applyError" style="display:none; background:#fee2e2; color:#b91c1c; padding:12px; border-radius:6px; font-size:14px; margin-bottom:16px;"></div>
        <div id="applySuccess" style="display:none; background:#f0fdf4; border:1px solid #86efac; color:#15803d; padding:20px; border-radius:8px; text-align:center; margin-bottom:16px;">
          <i class="fas fa-check-circle" style="font-size:24px; margin-bottom:8px; display:block;"></i>
          <strong>Application submitted!</strong><br>
          <span style="font-size:14px; margin-top:4px; display:block;">We'll review your application and be in touch soon.</span>
          <span id="trackingId" style="font-size:12px; color:#6a5fc1; margin-top:8px; display:block;"></span>
        </div>
        
        <button type="submit" class="btn-primary" style="width:100%; padding:14px; font-size:15px;" id="applyBtn">
          <i class="fas fa-paper-plane" style="margin-right:8px;"></i>SUBMIT APPLICATION
        </button>
      </form>
    </div>
  </div>
</main>

<script>
const jobId = '${jobId}';
const subdomain = '${subdomain}';

async function loadJob() {
  try {
    const res = await fetch('/api/jobs/public/list?subdomain=' + subdomain);
    const data = await res.json();
    const job = data.data?.jobs?.find(j => j.id === jobId);
    
    document.getElementById('loading').style.display = 'none';
    if (!job) { document.getElementById('content').innerHTML = '<p style="text-align:center;color:#79628c;">Job not found.</p>'; return; }
    
    document.getElementById('content').style.display = 'block';
    document.getElementById('jobTitle').textContent = job.title;
    document.title = job.title + ' | HireIQ';
    
    const metaItems = [];
    if (job.department) metaItems.push('<span style="font-size:14px; color:#79628c;"><i class="fas fa-building" style="margin-right:6px; color:#cfcfdb;"></i>' + job.department + '</span>');
    if (job.location) metaItems.push('<span style="font-size:14px; color:#79628c;"><i class="fas fa-map-marker-alt" style="margin-right:6px; color:#cfcfdb;"></i>' + job.location + '</span>');
    if (job.job_type) metaItems.push('<span class="badge" style="background:#f5f3ff; color:#6a5fc1;">' + job.job_type.replace('_',' ') + '</span>');
    document.getElementById('jobMeta').innerHTML = metaItems.join('');
    
    if (job.salary_min && job.salary_max) {
      document.getElementById('jobSalary').innerHTML = '<span style="font-size:15px; color:#6a5fc1; font-weight:600;"><i class="fas fa-dollar-sign" style="margin-right:6px;"></i>$' + (job.salary_min/1000).toFixed(0) + 'k – $' + (job.salary_max/1000).toFixed(0) + 'k / year</span>';
    }
    
    document.getElementById('jobDesc').textContent = job.description || 'Please see requirements below.';
    document.getElementById('jobReqs').textContent = job.requirements || 'See job description.';
  } catch(e) {
    console.error(e);
  }
}

document.getElementById('applyForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('applyBtn');
  const err = document.getElementById('applyError');
  const success = document.getElementById('applySuccess');
  
  btn.textContent = 'SUBMITTING...';
  btn.disabled = true;
  err.style.display = 'none';
  
  try {
    const res = await fetch('/api/candidates/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        job_id: jobId,
        name: document.getElementById('appName').value,
        email: document.getElementById('appEmail').value,
        phone: document.getElementById('appPhone').value,
        location: document.getElementById('appLocation').value,
        linkedin_url: document.getElementById('appLinkedin').value,
        resume_text: document.getElementById('appResume').value,
        cover_letter: document.getElementById('appCover').value,
        source: 'careers_page',
      })
    });
    const data = await res.json();
    
    if (data.success) {
      success.style.display = 'block';
      document.getElementById('trackingId').textContent = 'Tracking ID: ' + data.data.tracking_id;
      document.getElementById('applyForm').style.display = 'none';
    } else {
      err.textContent = data.error || 'Submission failed';
      err.style.display = 'block';
      btn.textContent = 'SUBMIT APPLICATION';
      btn.disabled = false;
    }
  } catch(ex) {
    err.textContent = 'Connection error. Please try again.';
    err.style.display = 'block';
    btn.textContent = 'SUBMIT APPLICATION';
    btn.disabled = false;
  }
});

loadJob();
</script>
</body>
</html>`
}

function getApplicationStatusPage(appId: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>${getBaseHead('Application Status')}</head>
<body style="background:#f8f7ff; min-height:100vh; display:flex; flex-direction:column;">
<header style="background:#fff; border-bottom:1px solid #e5e7eb; padding:0 24px;">
  <div style="max-width:600px; margin:0 auto; height:64px; display:flex; align-items:center;">
    <div style="display:flex; align-items:center; gap:10px;">
      <div style="width:28px; height:28px; background:#c2ef4e; border-radius:6px; display:flex; align-items:center; justify-content:center;">
        <i class="fas fa-brain" style="color:#1f1633; font-size:13px;"></i>
      </div>
      <span style="font-size:18px; font-weight:700; color:#1f1633;">HireIQ</span>
    </div>
  </div>
</header>
<main style="flex:1; max-width:600px; margin:0 auto; padding:48px 24px; width:100%;">
  <div class="card" style="padding:40px; text-align:center;">
    <i class="fas fa-search" style="font-size:40px; color:#6a5fc1; margin-bottom:20px;"></i>
    <h1 style="font-size:24px; font-weight:500; color:#1f1633; margin:0 0 8px;">Application Status</h1>
    <p style="color:#79628c; margin:0 0 24px;">Tracking ID: <strong>${appId}</strong></p>
    <p style="font-size:15px; line-height:1.6; color:#4b5563;">Your application has been received and is under review. Our team will contact you via email with updates.</p>
  </div>
</main>
</body>
</html>`
}

function getPricingPage(): string {
  const tiers = [
    { name: 'Starter', price: '$49', period: '/mo', users: '3 users', jobs: '5 active jobs', ai: '100 AI analyses/mo', features: ['Job posting & careers page', 'Resume parsing', 'Basic pipeline', 'Email notifications'], cta: 'Start Free Trial', featured: false },
    { name: 'Growth', price: '$149', period: '/mo', users: '15 users', jobs: 'Unlimited jobs', ai: '1,000 AI analyses/mo', features: ['Everything in Starter', 'AI matching & ranking', 'Kanban pipeline', 'Interview scheduling', 'Analytics dashboard', 'Calendar integration'], cta: 'Start Free Trial', featured: true },
    { name: 'Enterprise', price: 'Custom', period: '', users: 'Unlimited users', jobs: 'Unlimited jobs', ai: 'Unlimited AI analyses', features: ['Everything in Growth', 'Custom integrations', 'SSO / SAML', 'Dedicated support', 'SLA guarantee', 'Custom reporting'], cta: 'Contact Sales', featured: false },
  ];

  return `<!DOCTYPE html>
<html lang="en">
<head>${getBaseHead('Pricing')}</head>
<body style="background:#fff;">
<header style="background:#fff; border-bottom:1px solid #e5e7eb; position:sticky; top:0; z-index:100;">
  <nav style="max-width:1152px; margin:0 auto; padding:0 24px; height:64px; display:flex; align-items:center; justify-content:space-between;">
    <a href="/" style="display:flex; align-items:center; gap:10px; text-decoration:none;">
      <div style="width:32px; height:32px; background:#c2ef4e; border-radius:8px; display:flex; align-items:center; justify-content:center;">
        <i class="fas fa-brain" style="color:#1f1633; font-size:16px;"></i>
      </div>
      <span style="font-size:20px; font-weight:700; color:#1f1633;">HireIQ</span>
    </a>
    <div style="display:flex; gap:12px;">
      <a href="/login" class="btn-ghost-light">LOG IN</a>
      <a href="/register" class="btn-primary">GET STARTED</a>
    </div>
  </nav>
</header>

<main style="max-width:1152px; margin:0 auto; padding:80px 24px;">
  <div style="text-align:center; margin-bottom:64px;">
    <p style="font-size:15px; font-weight:500; text-transform:uppercase; letter-spacing:0.5px; color:#6a5fc1; margin-bottom:16px;">PRICING</p>
    <h1 style="font-size:clamp(32px,4vw,48px); font-weight:500; color:#1f1633; margin:0 0 16px;">Simple, transparent pricing</h1>
    <p style="font-size:17px; color:#79628c; max-width:480px; margin:0 auto;">Start free, scale as you grow. All plans include a 14-day trial.</p>
  </div>
  
  <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:24px; align-items:start;">
    ${tiers.map(tier => tier.featured ? `
      <div style="background:#150f23; border-radius:12px; padding:32px; color:#fff; position:relative;">
        <div style="position:absolute; top:-12px; left:50%; transform:translateX(-50%); background:#c2ef4e; color:#1f1633; padding:4px 16px; border-radius:20px; font-size:12px; font-weight:700; white-space:nowrap;">MOST POPULAR</div>
        <div style="margin-bottom:24px;">
          <h3 style="font-size:20px; font-weight:600; margin:0 0 8px;">${tier.name}</h3>
          <div style="font-size:40px; font-weight:700;">${tier.price}<span style="font-size:16px; font-weight:400; color:rgba(255,255,255,0.65);">${tier.period}</span></div>
        </div>
        <div style="margin-bottom:24px; padding-bottom:24px; border-bottom:1px solid rgba(255,255,255,0.1);">
          <p style="color:rgba(255,255,255,0.65); font-size:14px; margin:4px 0;">${tier.users}</p>
          <p style="color:rgba(255,255,255,0.65); font-size:14px; margin:4px 0;">${tier.jobs}</p>
          <p style="color:rgba(255,255,255,0.65); font-size:14px; margin:4px 0;">${tier.ai}</p>
        </div>
        ${tier.features.map(f => `<p style="font-size:14px; margin:8px 0; color:rgba(255,255,255,0.85);"><i class="fas fa-check" style="color:#c2ef4e; margin-right:10px; width:16px;"></i>${f}</p>`).join('')}
        <a href="/register" class="btn-inverted" style="width:100%; margin-top:24px; padding:12px; justify-content:center; display:flex;">${tier.cta.toUpperCase()}</a>
      </div>
    ` : `
      <div style="background:#fff; border:1px solid #e5e7eb; border-radius:12px; padding:32px;">
        <div style="margin-bottom:24px;">
          <h3 style="font-size:20px; font-weight:600; color:#1f1633; margin:0 0 8px;">${tier.name}</h3>
          <div style="font-size:40px; font-weight:700; color:#1f1633;">${tier.price}<span style="font-size:16px; font-weight:400; color:#79628c;">${tier.period}</span></div>
        </div>
        <div style="margin-bottom:24px; padding-bottom:24px; border-bottom:1px solid #e5e7eb;">
          <p style="color:#79628c; font-size:14px; margin:4px 0;">${tier.users}</p>
          <p style="color:#79628c; font-size:14px; margin:4px 0;">${tier.jobs}</p>
          <p style="color:#79628c; font-size:14px; margin:4px 0;">${tier.ai}</p>
        </div>
        ${tier.features.map(f => `<p style="font-size:14px; margin:8px 0; color:#4b5563;"><i class="fas fa-check" style="color:#6a5fc1; margin-right:10px; width:16px;"></i>${f}</p>`).join('')}
        <a href="${tier.name === 'Enterprise' ? '/contact' : '/register'}" class="btn-primary" style="width:100%; margin-top:24px; padding:12px; justify-content:center; display:flex;">${tier.cta.toUpperCase()}</a>
      </div>
    `).join('')}
  </div>
</main>

<footer style="background:#fff; border-top:1px solid #e5e7eb; padding:24px; text-align:center; margin-top:80px;">
  <svg width="120" height="16" viewBox="0 0 120 16" style="display:block; margin:0 auto 16px;">
    <path d="M0,8 C12,0 24,16 36,8 C48,0 60,16 72,8 C84,0 96,16 108,8 C112,5 116,6 120,8" class="squiggle-lime"/>
  </svg>
  <p style="font-size:13px; color:#79628c; margin:0;">© 2024 HireIQ · <a href="#" style="color:#6a5fc1;">Privacy</a> · <a href="#" style="color:#6a5fc1;">Terms</a></p>
</footer>
</body>
</html>`
}

function getDashboardHTML(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  ${getBaseHead('Dashboard')}
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
</head>
<body style="background:#f8f7ff; margin:0;">

<!-- Overlay for slide panel -->
<div id="overlay" class="overlay" onclick="closePanel()"></div>

<!-- Slide-over Panel: Candidate Profile -->
<div id="slidePanel" class="slide-panel">
  <div id="slidePanelContent"></div>
</div>

<!-- Interview Schedule Modal -->
<div id="interviewModal" style="display:none;" class="modal">
  <div class="modal-backdrop" onclick="closeInterviewModal()"></div>
  <div class="modal-content">
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px;">
      <h2 style="font-size:24px; font-weight:500; color:#1f1633; margin:0;">Schedule Interview</h2>
      <button onclick="closeInterviewModal()" style="background:none; border:none; color:#79628c; font-size:20px; cursor:pointer;"><i class="fas fa-times"></i></button>
    </div>
    <form id="interviewForm">
      <input type="hidden" id="intAppId">
      <div style="margin-bottom:16px;">
        <label class="label">Candidate</label>
        <div id="intCandidateName" style="font-size:16px; font-weight:600; color:#1f1633; padding:10px 0; border-bottom:1px solid #e5e7eb;"></div>
      </div>
      <div style="margin-bottom:16px;">
        <label class="label">Interview Type</label>
        <select id="intType" class="select-violet" style="width:100%; border-radius:8px;">
          <option value="phone_screen">Phone Screen</option>
          <option value="technical">Technical Interview</option>
          <option value="hr_round">HR Round</option>
          <option value="final_round">Final Round</option>
        </select>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:16px;">
        <div>
          <label class="label">Date & Time</label>
          <input type="datetime-local" id="intDateTime" class="input" required>
        </div>
        <div>
          <label class="label">Duration</label>
          <select id="intDuration" class="input">
            <option value="30">30 minutes</option>
            <option value="45">45 minutes</option>
            <option value="60" selected>60 minutes</option>
            <option value="90">90 minutes</option>
          </select>
        </div>
      </div>
      <div style="margin-bottom:16px;">
        <label class="label">Interviewer</label>
        <select id="intInterviewer" class="input"></select>
      </div>
      <div style="margin-bottom:16px;">
        <label class="label">Meeting Link</label>
        <input type="url" id="intMeetLink" class="input" placeholder="https://meet.google.com/...">
      </div>
      <div style="margin-bottom:24px;">
        <label class="label">Notes</label>
        <textarea id="intNotes" class="input" rows="3" placeholder="Any special preparation notes..." style="resize:vertical;"></textarea>
      </div>
      <div style="display:flex; gap:12px;">
        <button type="submit" class="btn-primary" style="flex:1; padding:12px;">
          <i class="fas fa-calendar-check" style="margin-right:8px;"></i>SEND INVITE
        </button>
        <button type="button" class="btn-ghost-light" onclick="closeInterviewModal()" style="padding:12px 20px;">CANCEL</button>
      </div>
    </form>
  </div>
</div>

<!-- Add Job Modal -->
<div id="jobModal" style="display:none;" class="modal">
  <div class="modal-backdrop" onclick="closeJobModal()"></div>
  <div class="modal-content" style="max-width:680px;">
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px;">
      <h2 style="font-size:24px; font-weight:500; color:#1f1633; margin:0;" id="jobModalTitle">Create Job Posting</h2>
      <button onclick="closeJobModal()" style="background:none; border:none; color:#79628c; font-size:20px; cursor:pointer;"><i class="fas fa-times"></i></button>
    </div>
    <form id="jobForm">
      <input type="hidden" id="jobFormId">
      <div style="margin-bottom:16px;">
        <label class="label">Job Title *</label>
        <input type="text" id="jobFormTitle" class="input" placeholder="e.g. Senior Frontend Engineer" required>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-bottom:16px;">
        <div>
          <label class="label">Department</label>
          <input type="text" id="jobFormDept" class="input" placeholder="Engineering">
        </div>
        <div>
          <label class="label">Location</label>
          <input type="text" id="jobFormLocation" class="input" placeholder="Remote / New York, NY">
        </div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:16px; margin-bottom:16px;">
        <div>
          <label class="label">Job Type</label>
          <select id="jobFormType" class="input">
            <option value="full_time">Full Time</option>
            <option value="part_time">Part Time</option>
            <option value="contract">Contract</option>
            <option value="internship">Internship</option>
          </select>
        </div>
        <div>
          <label class="label">Salary Min ($)</label>
          <input type="number" id="jobFormSalMin" class="input" placeholder="80000">
        </div>
        <div>
          <label class="label">Salary Max ($)</label>
          <input type="number" id="jobFormSalMax" class="input" placeholder="120000">
        </div>
      </div>
      <div style="margin-bottom:16px;">
        <label class="label">Job Description *</label>
        <textarea id="jobFormDesc" class="input" rows="5" placeholder="Describe the role, responsibilities, and team..." required style="resize:vertical;"></textarea>
      </div>
      <div style="margin-bottom:16px;">
        <label class="label">Requirements</label>
        <textarea id="jobFormReqs" class="input" rows="4" placeholder="List required skills, experience, education..." style="resize:vertical;"></textarea>
      </div>
      <div style="margin-bottom:24px;">
        <label class="label">Status</label>
        <select id="jobFormStatus" class="input">
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </select>
      </div>
      <div style="display:flex; gap:12px;">
        <button type="submit" class="btn-primary" style="flex:1; padding:12px;" id="jobFormBtn">CREATE JOB</button>
        <button type="button" class="btn-ghost-light" onclick="closeJobModal()" style="padding:12px 20px;">CANCEL</button>
      </div>
    </form>
  </div>
</div>

<!-- Toast notification -->
<div id="toast" class="toast"></div>

<!-- Main Layout -->
<div style="display:flex; min-height:100vh;">
  <!-- Sidebar -->
  <aside style="width:240px; background:#fff; border-right:1px solid #e5e7eb; flex-shrink:0; display:flex; flex-direction:column; position:fixed; top:0; left:0; bottom:0; z-index:50;">
    <!-- Logo -->
    <div style="padding:20px 16px; border-bottom:1px solid #e5e7eb; display:flex; align-items:center; gap:10px;">
      <div style="width:32px; height:32px; background:#c2ef4e; border-radius:8px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
        <i class="fas fa-brain" style="color:#1f1633; font-size:15px;"></i>
      </div>
      <span style="font-size:18px; font-weight:700; color:#1f1633;">HireIQ</span>
    </div>
    
    <!-- Tenant info -->
    <div style="padding:12px 16px; border-bottom:1px solid #e5e7eb;">
      <div id="tenantName" style="font-size:13px; font-weight:600; color:#1f1633; margin-bottom:2px;"></div>
      <div id="tenantPlan" style="font-size:11px; color:#79628c; text-transform:uppercase; letter-spacing:0.5px;"></div>
    </div>
    
    <!-- Nav -->
    <nav style="padding:12px 8px; flex:1;">
      <div onclick="showView('dashboard')" class="sidebar-link active" id="nav-dashboard">
        <i class="fas fa-home"></i><span>Dashboard</span>
      </div>
      <div onclick="showView('jobs')" class="sidebar-link" id="nav-jobs">
        <i class="fas fa-briefcase"></i><span>Jobs</span>
      </div>
      <div onclick="showView('pipeline')" class="sidebar-link" id="nav-pipeline">
        <i class="fas fa-columns"></i><span>Pipeline</span>
      </div>
      <div onclick="showView('candidates')" class="sidebar-link" id="nav-candidates">
        <i class="fas fa-users"></i><span>Candidates</span>
      </div>
      <div onclick="showView('interviews')" class="sidebar-link" id="nav-interviews">
        <i class="fas fa-calendar"></i><span>Interviews</span>
      </div>
      <div onclick="showView('analytics')" class="sidebar-link" id="nav-analytics">
        <i class="fas fa-chart-bar"></i><span>Analytics</span>
      </div>
      <div style="height:1px; background:#e5e7eb; margin:12px 8px;"></div>
      <div onclick="showView('settings')" class="sidebar-link" id="nav-settings">
        <i class="fas fa-cog"></i><span>Settings</span>
      </div>
    </nav>
    
    <!-- User info -->
    <div style="padding:12px 16px; border-top:1px solid #e5e7eb; display:flex; align-items:center; gap:10px;">
      <div class="avatar" style="width:32px; height:32px; font-size:13px;" id="sidebarAvatar"></div>
      <div style="flex:1; min-width:0;">
        <div id="sidebarUserName" style="font-size:13px; font-weight:600; color:#1f1633; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;"></div>
        <div id="sidebarUserRole" style="font-size:11px; color:#79628c; text-transform:capitalize;"></div>
      </div>
      <button onclick="logout()" style="background:none; border:none; color:#79628c; cursor:pointer; padding:4px;" title="Sign out">
        <i class="fas fa-sign-out-alt"></i>
      </button>
    </div>
  </aside>
  
  <!-- Main Content -->
  <div style="margin-left:240px; flex:1; overflow:hidden;">
    <!-- Top bar -->
    <div style="background:#fff; border-bottom:1px solid #e5e7eb; padding:0 32px; height:64px; display:flex; align-items:center; justify-content:space-between; position:sticky; top:0; z-index:40;">
      <div>
        <h1 id="pageTitle" style="font-size:20px; font-weight:600; color:#1f1633; margin:0;"></h1>
        <p id="pageSubtitle" style="font-size:13px; color:#79628c; margin:0;"></p>
      </div>
      <div style="display:flex; align-items:center; gap:12px;" id="pageActions"></div>
    </div>
    
    <!-- Views -->
    <div id="mainContent" style="padding:32px; overflow-y:auto; height:calc(100vh - 64px);"></div>
  </div>
</div>

<script>
// ========== APP STATE ==========
let currentUser = null;
let currentTenant = null;
let token = null;
let currentView = 'dashboard';
let allJobs = [];
let allApplications = [];
let allInterviews = [];
let teamMembers = [];
let selectedJobForPipeline = null;
let currentAppForInterview = null;
let funnelChart = null;

// ========== INIT ==========
async function init() {
  token = localStorage.getItem('hireiq_token');
  if (!token) { window.location.href = '/login'; return; }
  
  try {
    const res = await api('GET', '/api/auth/me');
    if (!res.success) { window.location.href = '/login'; return; }
    
    currentUser = res.data;
    document.getElementById('sidebarUserName').textContent = currentUser.name;
    document.getElementById('sidebarUserRole').textContent = (currentUser.role || '').replace('_', ' ');
    document.getElementById('sidebarAvatar').textContent = currentUser.name.charAt(0).toUpperCase();
    document.getElementById('tenantName').textContent = currentUser.tenant_name;
    document.getElementById('tenantPlan').textContent = (currentUser.plan || 'starter') + ' plan';
    
    await loadTeam();
    await showView('dashboard');
  } catch(e) {
    window.location.href = '/login';
  }
}

// ========== API HELPER ==========
async function api(method, url, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
    credentials: 'include',
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  return res.json();
}

// ========== NAVIGATION ==========
async function showView(view) {
  currentView = view;
  
  document.querySelectorAll('.sidebar-link').forEach(el => el.classList.remove('active'));
  const navEl = document.getElementById('nav-' + view);
  if (navEl) navEl.classList.add('active');
  
  const titles = {
    dashboard: ['Dashboard', 'Welcome back, ' + (currentUser?.name || '')],
    jobs: ['Job Postings', 'Manage your open positions'],
    pipeline: ['Hiring Pipeline', 'Drag and drop candidates through stages'],
    candidates: ['Candidates', 'All applicants in your workspace'],
    interviews: ['Interviews', 'Upcoming and past interviews'],
    analytics: ['Analytics', 'Hiring funnel and metrics'],
    settings: ['Settings', 'Workspace and team configuration'],
  };
  
  const [title, subtitle] = titles[view] || ['HireIQ', ''];
  document.getElementById('pageTitle').textContent = title;
  document.getElementById('pageSubtitle').textContent = subtitle;
  document.getElementById('pageActions').innerHTML = '';
  
  const el = document.getElementById('mainContent');
  el.innerHTML = '<div style="text-align:center;padding:60px;color:#79628c;"><i class="fas fa-spinner fa-spin" style="font-size:24px;"></i></div>';
  
  if (view === 'dashboard') await renderDashboard();
  else if (view === 'jobs') await renderJobs();
  else if (view === 'pipeline') await renderPipeline();
  else if (view === 'candidates') await renderCandidates();
  else if (view === 'interviews') await renderInterviews();
  else if (view === 'analytics') await renderAnalytics();
  else if (view === 'settings') await renderSettings();
}

// ========== DASHBOARD VIEW ==========
async function renderDashboard() {
  const [statsRes, actRes, topJobsRes] = await Promise.all([
    api('GET', '/api/dashboard/stats'),
    api('GET', '/api/dashboard/recent-activity'),
    api('GET', '/api/dashboard/top-jobs'),
  ]);
  
  const stats = statsRes.data || {};
  const activity = actRes.data || [];
  const topJobs = topJobsRes.data || [];
  
  const actions = document.getElementById('pageActions');
  actions.innerHTML = \`
    <a href="/careers/\${currentUser.subdomain}" target="_blank" class="btn-ghost-light" style="padding:8px 16px; font-size:13px;">
      <i class="fas fa-external-link-alt" style="margin-right:6px;"></i>VIEW CAREERS PAGE
    </a>
    <button onclick="openJobModal()" class="btn-primary" style="padding:8px 16px; font-size:13px;">
      <i class="fas fa-plus" style="margin-right:6px;"></i>POST JOB
    </button>
  \`;
  
  const el = document.getElementById('mainContent');
  el.innerHTML = \`
    <!-- Stats Grid -->
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:20px; margin-bottom:32px;">
      \${[
        { label: 'Active Jobs', value: stats.active_jobs || 0, icon: 'fa-briefcase', color: '#6a5fc1' },
        { label: 'Total Applications', value: stats.total_applications || 0, icon: 'fa-file-alt', color: '#422082' },
        { label: 'This Week', value: stats.applications_this_week || 0, icon: 'fa-arrow-up', color: '#22c55e' },
        { label: 'Interviews', value: stats.interviews_scheduled || 0, icon: 'fa-calendar', color: '#f59e0b' },
        { label: 'Hired (30d)', value: stats.hired_this_month || 0, icon: 'fa-user-check', color: '#10b981' },
        { label: 'Avg Match Score', value: (stats.avg_match_score || 0) + '%', icon: 'fa-star', color: '#c2ef4e' },
      ].map(s => \`
        <div class="card" style="padding:20px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <div>
              <p style="font-size:13px; color:#79628c; margin:0 0 8px; text-transform:uppercase; letter-spacing:0.3px;">\${s.label}</p>
              <p style="font-size:28px; font-weight:700; color:#1f1633; margin:0;">\${s.value}</p>
            </div>
            <div style="width:40px; height:40px; background:\${s.color}20; border-radius:10px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
              <i class="fas \${s.icon}" style="color:\${s.color};"></i>
            </div>
          </div>
        </div>
      \`).join('')}
    </div>
    
    <div style="display:grid; grid-template-columns:1fr 360px; gap:24px;">
      <!-- Top Jobs -->
      <div class="card" style="padding:0; overflow:hidden;">
        <div style="padding:20px 24px; border-bottom:1px solid #e5e7eb; display:flex; justify-content:space-between; align-items:center;">
          <h3 style="font-size:16px; font-weight:600; color:#1f1633; margin:0;">Top Job Postings</h3>
          <button onclick="showView('jobs')" style="font-size:13px; color:#6a5fc1; background:none; border:none; cursor:pointer;">View all →</button>
        </div>
        <table style="width:100%; border-collapse:collapse;">
          <thead>
            <tr style="background:#f9f8ff;">
              <th style="padding:12px 24px; text-align:left; font-size:12px; font-weight:600; color:#79628c; text-transform:uppercase; letter-spacing:0.3px;">Job Title</th>
              <th style="padding:12px 16px; text-align:center; font-size:12px; font-weight:600; color:#79628c; text-transform:uppercase; letter-spacing:0.3px;">Applications</th>
              <th style="padding:12px 16px; text-align:center; font-size:12px; font-weight:600; color:#79628c; text-transform:uppercase; letter-spacing:0.3px;">Avg Score</th>
              <th style="padding:12px 16px; text-align:center; font-size:12px; font-weight:600; color:#79628c; text-transform:uppercase; letter-spacing:0.3px;">Status</th>
            </tr>
          </thead>
          <tbody>
            \${topJobs.map(j => \`
              <tr style="border-top:1px solid #f3f4f6; cursor:pointer;" onclick="showView('pipeline');selectedJobForPipeline='\${j.id}'" onmouseover="this.style.background='#f9f8ff'" onmouseout="this.style.background=''">
                <td style="padding:14px 24px;">
                  <div style="font-size:14px; font-weight:500; color:#1f1633;">\${j.title}</div>
                  <div style="font-size:12px; color:#79628c;">\${j.department || ''}</div>
                </td>
                <td style="padding:14px 16px; text-align:center; font-size:14px; font-weight:600; color:#6a5fc1;">\${j.application_count || 0}</td>
                <td style="padding:14px 16px; text-align:center;">
                  \${j.avg_score ? \`<span class="badge \${j.avg_score >= 80 ? 'score-high' : j.avg_score >= 50 ? 'score-mid' : 'score-low'}">\${Math.round(j.avg_score)}%</span>\` : '<span style="color:#cfcfdb;">—</span>'}
                </td>
                <td style="padding:14px 16px; text-align:center;">
                  <span class="badge" style="\${j.status === 'published' ? 'background:#f0fdf4; color:#15803d;' : j.status === 'draft' ? 'background:#f5f5f5; color:#6b7280;' : 'background:#fff7ed; color:#c2410c;'}">\${j.status}</span>
                </td>
              </tr>
            \`).join('')}
          </tbody>
        </table>
        \${topJobs.length === 0 ? '<div class="empty-state" style="padding:32px;"><p>No jobs yet. <button onclick="openJobModal()" style="color:#6a5fc1; background:none; border:none; cursor:pointer; font-weight:600;">Create your first job →</button></p></div>' : ''}
      </div>
      
      <!-- Recent Activity -->
      <div class="card" style="padding:0; overflow:hidden;">
        <div style="padding:20px 24px; border-bottom:1px solid #e5e7eb;">
          <h3 style="font-size:16px; font-weight:600; color:#1f1633; margin:0;">Recent Activity</h3>
        </div>
        <div style="padding:0 24px;">
          \${activity.slice(0, 8).map(a => \`
            <div style="display:flex; gap:12px; padding:14px 0; border-bottom:1px solid #f3f4f6;">
              <div class="avatar" style="width:28px; height:28px; font-size:11px; flex-shrink:0;">\${(a.user_name || a.candidate_name || 'S').charAt(0)}</div>
              <div style="flex:1; min-width:0;">
                <div style="font-size:13px; color:#1f1633; line-height:1.4;">
                  \${a.candidate_name ? \`<strong>\${a.candidate_name}</strong> — \` : ''}\${a.note || a.action.replace(/_/g,' ')}
                </div>
                <div style="font-size:11px; color:#79628c; margin-top:2px;">\${formatTimeAgo(a.created_at)}</div>
              </div>
            </div>
          \`).join('')}
          \${activity.length === 0 ? '<div class="empty-state" style="padding:24px;"><p>No activity yet</p></div>' : ''}
        </div>
      </div>
    </div>
  \`;
}

// ========== JOBS VIEW ==========
async function renderJobs() {
  const res = await api('GET', '/api/jobs');
  allJobs = res.data || [];
  
  const actions = document.getElementById('pageActions');
  actions.innerHTML = \`
    <button onclick="openJobModal()" class="btn-primary" style="padding:8px 16px; font-size:13px;">
      <i class="fas fa-plus" style="margin-right:6px;"></i>POST JOB
    </button>
  \`;
  
  const el = document.getElementById('mainContent');
  if (allJobs.length === 0) {
    el.innerHTML = \`
      <div class="empty-state" style="padding:80px;">
        <i class="fas fa-briefcase"></i>
        <p style="font-size:18px; font-weight:500; color:#1f1633;">No jobs yet</p>
        <p>Post your first job to start receiving applications</p>
        <button onclick="openJobModal()" class="btn-primary" style="margin-top:16px; padding:12px 24px;">POST FIRST JOB</button>
      </div>
    \`;
    return;
  }
  
  el.innerHTML = \`
    <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(340px, 1fr)); gap:20px;">
      \${allJobs.map(job => \`
        <div class="card" style="padding:24px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:16px;">
            <div style="flex:1;">
              <h3 style="font-size:18px; font-weight:600; color:#1f1633; margin:0 0 6px; cursor:pointer;" onclick="openEditJob('\${job.id}')">\${job.title}</h3>
              <div style="display:flex; gap:10px; flex-wrap:wrap;">
                \${job.department ? \`<span style="font-size:13px; color:#79628c;"><i class="fas fa-building" style="margin-right:4px;"></i>\${job.department}</span>\` : ''}
                \${job.location ? \`<span style="font-size:13px; color:#79628c;"><i class="fas fa-map-marker-alt" style="margin-right:4px;"></i>\${job.location}</span>\` : ''}
              </div>
            </div>
            <span class="badge" style="\${job.status === 'published' ? 'background:#f0fdf4; color:#15803d;' : job.status === 'draft' ? 'background:#f5f5f5; color:#6b7280;' : job.status === 'closed' ? 'background:#fee2e2; color:#b91c1c;' : 'background:#fff7ed; color:#c2410c;'}">\${job.status}</span>
          </div>
          
          <div style="display:flex; justify-content:space-between; margin-bottom:20px;">
            <div style="text-align:center;">
              <div style="font-size:20px; font-weight:700; color:#6a5fc1;">\${job.applications_count || 0}</div>
              <div style="font-size:11px; color:#79628c; text-transform:uppercase;">Applications</div>
            </div>
            \${job.salary_min ? \`
              <div style="text-align:center;">
                <div style="font-size:15px; font-weight:600; color:#1f1633;">\$\${(job.salary_min/1000).toFixed(0)}k–\$\${(job.salary_max/1000).toFixed(0)}k</div>
                <div style="font-size:11px; color:#79628c; text-transform:uppercase;">Salary Range</div>
              </div>
            \` : ''}
            <div style="text-align:center;">
              <div style="font-size:13px; font-weight:500; color:#1f1633;">\${formatDate(job.created_at)}</div>
              <div style="font-size:11px; color:#79628c; text-transform:uppercase;">Posted</div>
            </div>
          </div>
          
          <div style="display:flex; gap:8px;">
            <button onclick="viewPipelineForJob('\${job.id}')" class="btn-violet" style="flex:1; padding:8px; font-size:12px;">
              <i class="fas fa-columns" style="margin-right:6px;"></i>PIPELINE
            </button>
            \${job.status !== 'published' ? \`
              <button onclick="quickPublish('\${job.id}')" class="btn-ghost-light" style="padding:8px 12px; font-size:12px;">
                <i class="fas fa-globe"></i>
              </button>
            \` : ''}
            <button onclick="duplicateJob('\${job.id}')" class="btn-ghost-light" style="padding:8px 12px; font-size:12px;" title="Duplicate">
              <i class="fas fa-copy"></i>
            </button>
            <button onclick="openEditJob('\${job.id}')" class="btn-ghost-light" style="padding:8px 12px; font-size:12px;" title="Edit">
              <i class="fas fa-edit"></i>
            </button>
          </div>
        </div>
      \`).join('')}
    </div>
  \`;
}

// ========== PIPELINE VIEW ==========
async function renderPipeline() {
  const jobRes = await api('GET', '/api/jobs?status=published');
  const jobs = jobRes.data || [];
  allJobs = jobs;
  
  const actions = document.getElementById('pageActions');
  
  let selectedJob = selectedJobForPipeline ? jobs.find(j => j.id === selectedJobForPipeline) : jobs[0];
  if (!selectedJob && jobs.length > 0) selectedJob = jobs[0];
  
  actions.innerHTML = \`
    <select onchange="loadPipelineForJob(this.value)" class="input" style="width:260px; padding:8px 14px;" id="pipelineJobSelect">
      \${jobs.map(j => \`<option value="\${j.id}" \${selectedJob && j.id === selectedJob.id ? 'selected' : ''}>\${j.title} (\${j.applications_count || 0})</option>\`).join('')}
    </select>
    <button onclick="refreshPipeline()" class="btn-ghost-light" style="padding:8px 12px; font-size:13px;">
      <i class="fas fa-sync-alt"></i>
    </button>
  \`;
  
  if (!selectedJob) {
    document.getElementById('mainContent').innerHTML = \`
      <div class="empty-state" style="padding:80px;">
        <i class="fas fa-columns"></i>
        <p style="font-size:18px; font-weight:500; color:#1f1633;">No published jobs</p>
        <p>Publish a job to see its pipeline</p>
        <button onclick="showView('jobs')" class="btn-primary" style="margin-top:16px; padding:12px 24px;">GO TO JOBS</button>
      </div>
    \`;
    return;
  }
  
  await loadPipelineForJob(selectedJob.id);
}

async function loadPipelineForJob(jobId) {
  selectedJobForPipeline = jobId;
  const res = await api('GET', \`/api/applications?job_id=\${jobId}&limit=200\`);
  allApplications = res.data || [];
  renderKanbanBoard(allApplications);
}

function refreshPipeline() {
  if (selectedJobForPipeline) loadPipelineForJob(selectedJobForPipeline);
}

const STAGES = [
  { id: 'applied', name: 'Applied', color: '#6a5fc1' },
  { id: 'screening', name: 'Screening', color: '#79628c' },
  { id: 'shortlisted', name: 'Shortlisted', color: '#422082' },
  { id: 'interview', name: 'Interview', color: '#c2a84e' },
  { id: 'offer', name: 'Offer', color: '#16a34a' },
  { id: 'hired', name: 'Hired', color: '#15803d' },
];

function renderKanbanBoard(applications) {
  const el = document.getElementById('mainContent');
  
  const stageMap = {};
  STAGES.forEach(s => stageMap[s.id] = []);
  applications.forEach(app => {
    if (stageMap[app.stage] !== undefined) stageMap[app.stage].push(app);
    else stageMap['applied'] = stageMap['applied'] || [];
  });
  
  el.innerHTML = \`
    <div style="display:flex; gap:16px; overflow-x:auto; padding-bottom:16px; min-height:calc(100vh - 140px);">
      \${STAGES.map(stage => {
        const apps = stageMap[stage.id] || [];
        return \`
          <div class="kanban-col" id="col-\${stage.id}" 
               ondragover="dragOver(event, '\${stage.id}')" 
               ondrop="drop(event, '\${stage.id}')"
               ondragleave="dragLeave(event)">
            <div style="display:flex; align-items:center; gap:8px; padding:12px 0; margin-bottom:12px;">
              <div style="width:10px; height:10px; border-radius:50%; background:\${stage.color}; flex-shrink:0;"></div>
              <span style="font-size:15px; font-weight:600; color:#1f1633;">\${stage.name}</span>
              <span style="margin-left:auto; background:#f5f3ff; color:#6a5fc1; border-radius:10px; padding:2px 8px; font-size:11px; font-weight:600;">\${apps.length}</span>
            </div>
            <div id="cards-\${stage.id}" style="display:flex; flex-direction:column; gap:10px; min-height:80px;">
              \${apps.map(app => renderKanbanCard(app)).join('')}
            </div>
          </div>
        \`;
      }).join('')}
    </div>
  \`;
}

function renderKanbanCard(app) {
  const score = app.match_score || 0;
  const scoreClass = score >= 80 ? 'score-high' : score >= 50 ? 'score-mid' : 'score-low';
  const initial = ((app.candidate?.name || app.candidate_name || '?').charAt(0)).toUpperCase();
  const name = app.candidate?.name || app.candidate_name || 'Unknown';
  
  return \`
    <div class="kanban-card" 
         draggable="true"
         id="card-\${app.id}"
         ondragstart="dragStart(event, '\${app.id}')"
         ondragend="dragEnd(event)"
         onclick="openCandidatePanel('\${app.id}')">
      <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
        <div class="avatar" style="width:32px; height:32px; font-size:13px;">\${initial}</div>
        <div style="flex:1; min-width:0;">
          <div style="font-size:14px; font-weight:600; color:#1f1633; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">\${name}</div>
          <div style="font-size:11px; color:#79628c;">\${formatDate(app.applied_at)}</div>
        </div>
        \${score > 0 ? \`<span class="badge \${scoreClass}" style="font-size:10px; flex-shrink:0;">\${score}%</span>\` : ''}
      </div>
      \${app.ai_summary ? \`<p style="font-size:12px; color:#79628c; margin:0; line-height:1.4; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">\${app.ai_summary}</p>\` : ''}
      <div style="display:flex; gap:6px; margin-top:10px; flex-wrap:wrap;">
        \${(Array.isArray(app.ai_strengths) ? app.ai_strengths : []).slice(0,2).map(s => \`<span class="badge" style="background:#f5f3ff; color:#6a5fc1; font-size:9px; max-width:120px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">\${(s || '').substring(0, 25)}</span>\`).join('')}
      </div>
    </div>
  \`;
}

// ========== DRAG AND DROP ==========
let draggedId = null;

function dragStart(e, appId) {
  draggedId = appId;
  e.dataTransfer.effectAllowed = 'move';
  document.getElementById('card-' + appId).classList.add('dragging');
}

function dragEnd(e) {
  if (draggedId) document.getElementById('card-' + draggedId)?.classList.remove('dragging');
  document.querySelectorAll('.kanban-col').forEach(col => col.classList.remove('drag-over'));
}

function dragOver(e, stage) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  document.getElementById('col-' + stage).classList.add('drag-over');
}

function dragLeave(e) {
  e.currentTarget.classList.remove('drag-over');
}

async function drop(e, targetStage) {
  e.preventDefault();
  document.querySelectorAll('.kanban-col').forEach(col => col.classList.remove('drag-over'));
  
  if (!draggedId) return;
  
  const app = allApplications.find(a => a.id === draggedId);
  if (!app || app.stage === targetStage) { draggedId = null; return; }
  
  const oldStage = app.stage;
  app.stage = targetStage;
  
  // Optimistic update
  const card = document.getElementById('card-' + draggedId);
  if (card) {
    const targetCards = document.getElementById('cards-' + targetStage);
    if (targetCards) targetCards.appendChild(card);
    
    // Update count badges
    STAGES.forEach(s => {
      const count = document.querySelectorAll('#cards-' + s.id + ' .kanban-card').length;
      const header = document.querySelector('#col-' + s.id + ' span[style*="border-radius:10px"]');
      if (header) header.textContent = count;
    });
  }
  
  try {
    await api('POST', \`/api/applications/\${draggedId}/stage\`, { stage: targetStage });
    showToast('Moved to ' + STAGES.find(s => s.id === targetStage)?.name, 'success');
  } catch(err) {
    app.stage = oldStage;
    showToast('Failed to move candidate', 'error');
    await loadPipelineForJob(selectedJobForPipeline);
  }
  
  draggedId = null;
}

// ========== CANDIDATE PANEL ==========
async function openCandidatePanel(appId) {
  const overlay = document.getElementById('overlay');
  const panel = document.getElementById('slidePanel');
  const content = document.getElementById('slidePanelContent');
  
  content.innerHTML = '<div style="padding:40px; text-align:center; color:#79628c;"><i class="fas fa-spinner fa-spin" style="font-size:24px;"></i></div>';
  overlay.classList.add('open');
  panel.classList.add('open');
  
  const res = await api('GET', \`/api/applications/\${appId}\`);
  if (!res.success) { content.innerHTML = '<div style="padding:40px;">Error loading candidate.</div>'; return; }
  
  const app = res.data;
  const score = app.match_score || 0;
  const scoreClass = score >= 80 ? 'score-high' : score >= 50 ? 'score-mid' : 'score-low';
  const name = app.candidate_name || 'Unknown';
  const strengths = Array.isArray(app.ai_strengths) ? app.ai_strengths : [];
  const gaps = Array.isArray(app.ai_gaps) ? app.ai_gaps : [];
  const parsed = app.parsed_data || {};
  const interviews = app.interviews || [];
  const activity = app.activity || [];
  
  content.innerHTML = \`
    <!-- Panel Header -->
    <div style="padding:24px; border-bottom:1px solid #e5e7eb; background:#f9f8ff;">
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:16px;">
        <button onclick="closePanel()" style="background:none; border:none; color:#79628c; cursor:pointer; font-size:18px;"><i class="fas fa-arrow-right"></i></button>
        <div style="display:flex; gap:8px;">
          \${app.stage !== 'hired' ? \`<button onclick="scheduleInterview('\${app.id}', '\${name}')" class="btn-violet" style="padding:8px 14px; font-size:12px;"><i class="fas fa-calendar" style="margin-right:6px;"></i>SCHEDULE</button>\` : ''}
          <button onclick="rejectCandidate('\${app.id}')" class="btn-danger" style="padding:8px 14px; font-size:12px;"><i class="fas fa-times" style="margin-right:6px;"></i>REJECT</button>
        </div>
      </div>
      
      <div style="display:flex; align-items:center; gap:16px;">
        <div class="avatar-lg">\${name.charAt(0).toUpperCase()}</div>
        <div style="flex:1;">
          <h2 style="font-size:22px; font-weight:600; color:#1f1633; margin:0 0 4px;">\${name}</h2>
          <p style="font-size:14px; color:#79628c; margin:0 0 8px;">\${app.candidate_email || ''} \${app.candidate_phone ? '· ' + app.candidate_phone : ''}</p>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <span class="badge \${scoreClass}" style="font-size:12px; padding:4px 10px;">\${score}% Match</span>
            <span class="pill-stage" style="background:#f5f3ff; color:#6a5fc1;">\${(app.stage||'').replace('_',' ')}</span>
            \${app.candidate_location ? \`<span style="font-size:13px; color:#79628c;"><i class="fas fa-map-marker-alt" style="margin-right:4px;"></i>\${app.candidate_location}</span>\` : ''}
          </div>
        </div>
        \${score > 0 ? \`
          <div style="text-align:center; flex-shrink:0;">
            <div style="font-size:32px; font-weight:700; color:\${score >= 80 ? '#15803d' : score >= 50 ? '#a16207' : '#b91c1c'};">\${score}</div>
            <div style="font-size:10px; font-weight:600; text-transform:uppercase; color:#79628c; letter-spacing:0.5px;">AI Score</div>
          </div>
        \` : ''}
      </div>
    </div>
    
    <!-- Tabs -->
    <div style="border-bottom:1px solid #e5e7eb; padding:0 24px; display:flex; gap:4px;">
      <button class="tab-btn active" onclick="switchTab('overview', this)">Overview</button>
      <button class="tab-btn" onclick="switchTab('resume', this)">Resume</button>
      <button class="tab-btn" onclick="switchTab('interviews', this)">Interviews (\${interviews.length})</button>
      <button class="tab-btn" onclick="switchTab('activity', this)">Activity (\${activity.length})</button>
    </div>
    
    <!-- Tab Content -->
    <div id="tabContent" style="padding:24px;">
      <!-- Overview Tab -->
      <div id="tab-overview">
        \${app.ai_summary ? \`
          <div style="background:#f5f3ff; border-radius:10px; padding:16px; margin-bottom:20px;">
            <p style="font-size:13px; font-weight:600; color:#6a5fc1; margin:0 0 8px; text-transform:uppercase; letter-spacing:0.3px;">
              <i class="fas fa-robot" style="margin-right:6px;"></i>AI Assessment
            </p>
            <p style="font-size:14px; line-height:1.6; color:#1f1633; margin:0;">\${app.ai_summary}</p>
          </div>
        \` : ''}
        
        \${strengths.length > 0 ? \`
          <div style="margin-bottom:16px;">
            <p style="font-size:13px; font-weight:600; color:#15803d; margin:0 0 8px; text-transform:uppercase; letter-spacing:0.3px;"><i class="fas fa-check-circle" style="margin-right:6px;"></i>Key Strengths</p>
            \${strengths.map(s => \`<div style="font-size:14px; color:#1f1633; padding:6px 0; display:flex; gap:8px; align-items:flex-start;"><span style="color:#22c55e; flex-shrink:0;">•</span>\${s}</div>\`).join('')}
          </div>
        \` : ''}
        
        \${gaps.length > 0 ? \`
          <div style="margin-bottom:20px;">
            <p style="font-size:13px; font-weight:600; color:#a16207; margin:0 0 8px; text-transform:uppercase; letter-spacing:0.3px;"><i class="fas fa-exclamation-circle" style="margin-right:6px;"></i>Areas to Explore</p>
            \${gaps.map(g => \`<div style="font-size:14px; color:#1f1633; padding:6px 0; display:flex; gap:8px; align-items:flex-start;"><span style="color:#f59e0b; flex-shrink:0;">•</span>\${g}</div>\`).join('')}
          </div>
        \` : ''}
        
        \${parsed.skills && parsed.skills.length > 0 ? \`
          <div style="margin-bottom:20px;">
            <p style="font-size:13px; font-weight:600; color:#1f1633; margin:0 0 10px; text-transform:uppercase; letter-spacing:0.3px;">Skills</p>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              \${parsed.skills.map(s => \`<span class="badge" style="background:#f5f3ff; color:#6a5fc1; font-size:11px; padding:4px 10px;">\${s}</span>\`).join('')}
            </div>
          </div>
        \` : ''}
        
        \${parsed.experience && parsed.experience.length > 0 ? \`
          <div style="margin-bottom:20px;">
            <p style="font-size:13px; font-weight:600; color:#1f1633; margin:0 0 10px; text-transform:uppercase; letter-spacing:0.3px;">Experience</p>
            \${parsed.experience.map(exp => \`
              <div style="padding:10px 0; border-bottom:1px solid #f3f4f6;">
                <div style="font-size:14px; font-weight:600; color:#1f1633;">\${exp.title}</div>
                <div style="font-size:13px; color:#79628c;">\${exp.company} · \${exp.duration}</div>
              </div>
            \`).join('')}
          </div>
        \` : ''}
        
        \${parsed.education && parsed.education.length > 0 ? \`
          <div style="margin-bottom:20px;">
            <p style="font-size:13px; font-weight:600; color:#1f1633; margin:0 0 10px; text-transform:uppercase; letter-spacing:0.3px;">Education</p>
            \${parsed.education.map(edu => \`
              <div style="padding:8px 0; border-bottom:1px solid #f3f4f6;">
                <div style="font-size:14px; font-weight:600; color:#1f1633;">\${edu.degree}</div>
                <div style="font-size:13px; color:#79628c;">\${edu.school}\${edu.year ? ' · ' + edu.year : ''}</div>
              </div>
            \`).join('')}
          </div>
        \` : ''}
        
        <!-- Stage Mover -->
        <div style="margin-top:20px; padding-top:20px; border-top:1px solid #e5e7eb;">
          <label class="label" style="margin-bottom:8px;">Move to Stage</label>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            \${STAGES.map(s => \`
              <button onclick="moveStage('\${app.id}', '\${s.id}')" 
                      class="btn-ghost-light" 
                      style="padding:6px 12px; font-size:11px; \${s.id === app.stage ? 'background:#f5f3ff; color:#6a5fc1; border-color:#6a5fc1; font-weight:600;' : ''}">\${s.name}</button>
            \`).join('')}
            <button onclick="moveStage('\${app.id}', 'rejected')" 
                    style="padding:6px 12px; font-size:11px; background:none; color:#b91c1c; border:1px solid #fca5a5; border-radius:8px; cursor:pointer;">Rejected</button>
          </div>
        </div>
        
        <!-- Add Note -->
        <div style="margin-top:20px;">
          <label class="label">Add Note</label>
          <div style="display:flex; gap:8px;">
            <input type="text" id="noteInput-\${app.id}" class="input" placeholder="Add a note about this candidate..." style="flex:1;">
            <button onclick="addNote('\${app.id}')" class="btn-primary" style="padding:10px 16px; font-size:12px;">ADD</button>
          </div>
        </div>
        
        \${!app.ai_parsed ? \`
          <div style="margin-top:16px; background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:12px; display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:13px; color:#a16207;"><i class="fas fa-robot" style="margin-right:8px;"></i>AI analysis not yet run</span>
            <button onclick="runAIAnalysis('\${app.id}')" class="btn-violet" style="padding:6px 12px; font-size:12px;">ANALYZE NOW</button>
          </div>
        \` : ''}
      </div>
      
      <!-- Resume Tab -->
      <div id="tab-resume" style="display:none;">
        \${app.resume_url ? \`
          <div style="text-align:center; margin-bottom:16px;">
            <a href="\${app.resume_url}" target="_blank" class="btn-violet" style="padding:10px 20px; font-size:13px;">
              <i class="fas fa-download" style="margin-right:8px;"></i>DOWNLOAD RESUME
            </a>
          </div>
        \` : ''}
        \${app.cover_letter ? \`
          <div style="margin-bottom:20px;">
            <h4 style="font-size:14px; font-weight:600; color:#1f1633; margin:0 0 10px;">Cover Letter</h4>
            <div style="background:#f9f8ff; border-radius:8px; padding:16px; font-size:14px; line-height:1.7; color:#4b5563; white-space:pre-wrap;">\${app.cover_letter}</div>
          </div>
        \` : '<div class="empty-state"><i class="fas fa-file-alt"></i><p>No resume file uploaded</p></div>'}
      </div>
      
      <!-- Interviews Tab -->
      <div id="tab-interviews" style="display:none;">
        <button onclick="scheduleInterview('\${app.id}', '\${name}')" class="btn-violet" style="padding:10px 20px; font-size:13px; margin-bottom:16px; display:inline-flex; align-items:center; gap:8px;">
          <i class="fas fa-plus"></i>SCHEDULE INTERVIEW
        </button>
        \${interviews.map(int => \`
          <div class="card" style="padding:16px; margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
              <div>
                <div style="font-size:14px; font-weight:600; color:#1f1633;">\${int.type.replace(/_/g,' ').replace(/\\b\\w/g, l => l.toUpperCase())}</div>
                <div style="font-size:13px; color:#79628c; margin-top:4px;">
                  <i class="fas fa-calendar" style="margin-right:6px;"></i>\${int.scheduled_at ? new Date(int.scheduled_at).toLocaleString() : 'TBD'}
                </div>
                <div style="font-size:13px; color:#79628c; margin-top:2px;">
                  <i class="fas fa-user" style="margin-right:6px;"></i>\${int.interviewer_name || 'Unassigned'}
                </div>
              </div>
              <span class="badge" style="\${int.status === 'scheduled' ? 'background:#e0f2fe; color:#0369a1;' : int.status === 'completed' ? 'background:#f0fdf4; color:#15803d;' : 'background:#fee2e2; color:#b91c1c;'}">\${int.status}</span>
            </div>
            \${int.meeting_link ? \`<a href="\${int.meeting_link}" target="_blank" style="font-size:13px; color:#6a5fc1; display:block; margin-top:8px;"><i class="fas fa-video" style="margin-right:6px;"></i>Join Meeting</a>\` : ''}
          </div>
        \`).join('')}
        \${interviews.length === 0 ? '<div class="empty-state"><i class="fas fa-calendar"></i><p>No interviews scheduled yet</p></div>' : ''}
      </div>
      
      <!-- Activity Tab -->
      <div id="tab-activity" style="display:none;">
        \${activity.map(a => \`
          <div style="display:flex; gap:12px; padding:12px 0; border-bottom:1px solid #f3f4f6;">
            <div class="avatar" style="width:28px; height:28px; font-size:11px; flex-shrink:0;">\${(a.user_name || 'S').charAt(0)}</div>
            <div>
              <div style="font-size:13px; color:#1f1633;">\${a.note || a.action.replace(/_/g,' ')}</div>
              <div style="font-size:11px; color:#79628c; margin-top:2px;">\${a.user_name ? a.user_name + ' · ' : ''}\${formatTimeAgo(a.created_at)}</div>
            </div>
          </div>
        \`).join('')}
        \${activity.length === 0 ? '<div class="empty-state"><i class="fas fa-history"></i><p>No activity yet</p></div>' : ''}
      </div>
    </div>
  \`;
}

function switchTab(tabId, btn) {
  document.querySelectorAll('#slidePanel .tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('#slidePanel [id^="tab-"]').forEach(t => t.style.display = 'none');
  document.getElementById('tab-' + tabId).style.display = 'block';
}

function closePanel() {
  document.getElementById('overlay').classList.remove('open');
  document.getElementById('slidePanel').classList.remove('open');
}

async function moveStage(appId, stage) {
  const res = await api('POST', \`/api/applications/\${appId}/stage\`, { stage });
  if (res.success) {
    showToast('Moved to ' + stage.replace('_', ' '), 'success');
    closePanel();
    if (currentView === 'pipeline' && selectedJobForPipeline) {
      await loadPipelineForJob(selectedJobForPipeline);
    }
  } else {
    showToast('Failed to move candidate', 'error');
  }
}

async function addNote(appId) {
  const input = document.getElementById('noteInput-' + appId);
  const note = input.value.trim();
  if (!note) return;
  
  await api('POST', \`/api/applications/\${appId}/note\`, { note });
  input.value = '';
  showToast('Note added', 'success');
}

async function runAIAnalysis(appId) {
  showToast('Running AI analysis...', 'success');
  const res = await api('POST', \`/api/applications/\${appId}/analyze\`);
  if (res.success) {
    showToast('AI analysis complete! Score: ' + res.data.score + '%', 'success');
    await openCandidatePanel(appId);
  } else {
    showToast(res.error || 'Analysis failed', 'error');
  }
}

async function rejectCandidate(appId) {
  if (!confirm('Are you sure you want to reject this candidate?')) return;
  const res = await api('POST', \`/api/applications/\${appId}/stage\`, { stage: 'rejected', note: 'Candidate rejected' });
  if (res.success) {
    showToast('Candidate rejected', 'success');
    closePanel();
    if (currentView === 'pipeline') refreshPipeline();
  }
}

// ========== CANDIDATES VIEW ==========
async function renderCandidates() {
  const res = await api('GET', '/api/candidates');
  const candidates = res.data || [];
  
  const el = document.getElementById('mainContent');
  el.innerHTML = \`
    <div class="card" style="padding:0; overflow:hidden;">
      <div style="padding:16px 24px; border-bottom:1px solid #e5e7eb; display:flex; justify-content:space-between; align-items:center;">
        <div style="display:flex; gap:12px; align-items:center;">
          <input type="text" id="candidateSearch" class="input" style="width:280px; padding:8px 14px;" placeholder="Search candidates...">
        </div>
        <span style="font-size:14px; color:#79628c;">\${candidates.length} candidates</span>
      </div>
      <table style="width:100%; border-collapse:collapse;">
        <thead>
          <tr style="background:#f9f8ff;">
            <th style="padding:12px 24px; text-align:left; font-size:12px; font-weight:600; color:#79628c; text-transform:uppercase; letter-spacing:0.3px;">Candidate</th>
            <th style="padding:12px 16px; text-align:left; font-size:12px; font-weight:600; color:#79628c; text-transform:uppercase; letter-spacing:0.3px;">Contact</th>
            <th style="padding:12px 16px; text-align:left; font-size:12px; font-weight:600; color:#79628c; text-transform:uppercase; letter-spacing:0.3px;">Skills</th>
            <th style="padding:12px 16px; text-align:center; font-size:12px; font-weight:600; color:#79628c; text-transform:uppercase; letter-spacing:0.3px;">Source</th>
            <th style="padding:12px 16px; text-align:center; font-size:12px; font-weight:600; color:#79628c; text-transform:uppercase; letter-spacing:0.3px;">Added</th>
          </tr>
        </thead>
        <tbody id="candidatesTable">
          \${candidates.map(c => {
            let parsed;
            try { parsed = typeof c.parsed_data === 'string' ? JSON.parse(c.parsed_data) : c.parsed_data; } catch(e) { parsed = null; }
            const skills = parsed?.skills || [];
            return \`
              <tr style="border-top:1px solid #f3f4f6;" onmouseover="this.style.background='#f9f8ff'" onmouseout="this.style.background=''">
                <td style="padding:14px 24px;">
                  <div style="display:flex; align-items:center; gap:10px;">
                    <div class="avatar" style="width:32px; height:32px; font-size:13px;">\${c.name.charAt(0).toUpperCase()}</div>
                    <div>
                      <div style="font-size:14px; font-weight:600; color:#1f1633;">\${c.name}</div>
                      \${c.location ? \`<div style="font-size:12px; color:#79628c;">\${c.location}</div>\` : ''}
                    </div>
                  </div>
                </td>
                <td style="padding:14px 16px;">
                  <div style="font-size:13px; color:#4b5563;">\${c.email}</div>
                  \${c.phone ? \`<div style="font-size:12px; color:#79628c;">\${c.phone}</div>\` : ''}
                </td>
                <td style="padding:14px 16px;">
                  <div style="display:flex; gap:4px; flex-wrap:wrap;">
                    \${skills.slice(0,3).map(s => \`<span class="badge" style="background:#f5f3ff; color:#6a5fc1; font-size:10px;">\${s}</span>\`).join('')}
                    \${skills.length > 3 ? \`<span class="badge" style="background:#f0f0f0; color:#6b7280; font-size:10px;">+\${skills.length - 3}</span>\` : ''}
                  </div>
                </td>
                <td style="padding:14px 16px; text-align:center;">
                  <span class="badge" style="background:#f5f3ff; color:#79628c; font-size:10px;">\${c.source || 'direct'}</span>
                </td>
                <td style="padding:14px 16px; text-align:center; font-size:13px; color:#79628c;">\${formatDate(c.created_at)}</td>
              </tr>
            \`;
          }).join('')}
        </tbody>
      </table>
      \${candidates.length === 0 ? '<div class="empty-state" style="padding:48px;"><i class="fas fa-users"></i><p>No candidates yet</p></div>' : ''}
    </div>
  \`;
}

// ========== INTERVIEWS VIEW ==========
async function renderInterviews() {
  const res = await api('GET', '/api/interviews');
  allInterviews = res.data || [];
  
  const upcoming = allInterviews.filter(i => i.status === 'scheduled');
  const past = allInterviews.filter(i => i.status === 'completed');
  
  const el = document.getElementById('mainContent');
  el.innerHTML = \`
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:24px;">
      <div>
        <h3 style="font-size:16px; font-weight:600; color:#1f1633; margin:0 0 16px;">Upcoming (\${upcoming.length})</h3>
        \${upcoming.map(int => renderInterviewCard(int)).join('')}
        \${upcoming.length === 0 ? '<div class="empty-state"><i class="fas fa-calendar-check"></i><p>No upcoming interviews</p></div>' : ''}
      </div>
      <div>
        <h3 style="font-size:16px; font-weight:600; color:#1f1633; margin:0 0 16px;">Completed (\${past.length})</h3>
        \${past.map(int => renderInterviewCard(int)).join('')}
        \${past.length === 0 ? '<div class="empty-state"><i class="fas fa-history"></i><p>No completed interviews</p></div>' : ''}
      </div>
    </div>
  \`;
}

function renderInterviewCard(int) {
  const typeLabels = { phone_screen: 'Phone Screen', technical: 'Technical', hr_round: 'HR Round', final_round: 'Final Round' };
  return \`
    <div class="card" style="padding:20px; margin-bottom:12px;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px;">
        <div>
          <div style="font-size:15px; font-weight:600; color:#1f1633;">\${int.candidate_name || 'Candidate'}</div>
          <div style="font-size:13px; color:#79628c;">\${int.job_title || 'Position'}</div>
        </div>
        <span class="badge" style="\${int.status === 'scheduled' ? 'background:#e0f2fe; color:#0369a1;' : 'background:#f0fdf4; color:#15803d;'}">\${int.status}</span>
      </div>
      <div style="display:flex; gap:16px; font-size:13px; color:#4b5563; flex-wrap:wrap;">
        <span><i class="fas fa-tag" style="margin-right:6px; color:#6a5fc1;"></i>\${typeLabels[int.type] || int.type}</span>
        <span><i class="fas fa-calendar" style="margin-right:6px; color:#6a5fc1;"></i>\${int.scheduled_at ? new Date(int.scheduled_at).toLocaleDateString('en-US', {month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'}) : 'TBD'}</span>
        <span><i class="fas fa-clock" style="margin-right:6px; color:#6a5fc1;"></i>\${int.duration_minutes || 60} min</span>
      </div>
      \${int.meeting_link ? \`<a href="\${int.meeting_link}" target="_blank" class="btn-violet" style="margin-top:12px; padding:6px 14px; font-size:12px; display:inline-flex; align-items:center; gap:6px;"><i class="fas fa-video"></i>JOIN</a>\` : ''}
    </div>
  \`;
}

// ========== ANALYTICS VIEW ==========
async function renderAnalytics() {
  const [statsRes, funnelRes] = await Promise.all([
    api('GET', '/api/dashboard/stats'),
    api('GET', '/api/dashboard/funnel'),
  ]);
  
  const stats = statsRes.data || {};
  const funnel = funnelRes.data || [];
  
  const el = document.getElementById('mainContent');
  el.innerHTML = \`
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:20px; margin-bottom:32px;">
      \${[
        { label: 'Total Applications', value: stats.total_applications || 0, sub: stats.applications_this_week + ' this week' },
        { label: 'Interviews Conducted', value: (stats.interviews_scheduled || 0), sub: 'scheduled & upcoming' },
        { label: 'Hired This Month', value: stats.hired_this_month || 0, sub: 'successful hires' },
        { label: 'Avg AI Match Score', value: (stats.avg_match_score || 0) + '%', sub: 'across all applications' },
      ].map(s => \`
        <div class="card" style="padding:24px; text-align:center;">
          <p style="font-size:13px; color:#79628c; margin:0 0 8px; text-transform:uppercase; letter-spacing:0.3px;">\${s.label}</p>
          <p style="font-size:36px; font-weight:700; color:#6a5fc1; margin:0 0 4px;">\${s.value}</p>
          <p style="font-size:12px; color:#cfcfdb; margin:0;">\${s.sub}</p>
        </div>
      \`).join('')}
    </div>
    
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:24px;">
      <div class="card" style="padding:24px;">
        <h3 style="font-size:16px; font-weight:600; color:#1f1633; margin:0 0 20px;">Hiring Funnel</h3>
        <canvas id="funnelChart" height="250"></canvas>
      </div>
      <div class="card" style="padding:24px;">
        <h3 style="font-size:16px; font-weight:600; color:#1f1633; margin:0 0 16px;">Stage Breakdown</h3>
        <table style="width:100%; border-collapse:collapse;">
          <tbody>
            \${STAGES.map(stage => {
              const stageData = funnel.find(f => f.stage === stage.id);
              const count = stageData?.count || 0;
              const total = (stats.total_applications || 1);
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return \`
                <tr>
                  <td style="padding:10px 0; font-size:14px; color:#1f1633; font-weight:500; width:40%;">\${stage.name}</td>
                  <td style="padding:10px 8px;">
                    <div style="background:#f3f4f6; border-radius:4px; height:8px; overflow:hidden;">
                      <div style="height:100%; background:\${stage.color}; width:\${pct}%; border-radius:4px; transition:width 0.6s;"></div>
                    </div>
                  </td>
                  <td style="padding:10px 0; text-align:right; font-size:14px; font-weight:600; color:#6a5fc1; width:40px;">\${count}</td>
                </tr>
              \`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  \`;
  
  // Draw chart
  setTimeout(() => {
    const ctx = document.getElementById('funnelChart');
    if (!ctx) return;
    if (funnelChart) funnelChart.destroy();
    funnelChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: STAGES.map(s => s.name),
        datasets: [{
          data: STAGES.map(s => (funnel.find(f => f.stage === s.id)?.count) || 0),
          backgroundColor: ['#6a5fc1', '#79628c', '#422082', '#c2a84e', '#22c55e', '#15803d'],
          borderRadius: 6,
          borderSkipped: false,
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: '#f3f4f6' }, beginAtZero: true }
        }
      }
    });
  }, 100);
}

// ========== SETTINGS VIEW ==========
async function renderSettings() {
  const res = await api('GET', '/api/dashboard/team');
  teamMembers = res.data || [];
  
  const el = document.getElementById('mainContent');
  el.innerHTML = \`
    <div style="max-width:800px;">
      <!-- Workspace Card -->
      <div class="card" style="padding:32px; margin-bottom:24px;">
        <h3 style="font-size:18px; font-weight:600; color:#1f1633; margin:0 0 20px;">Workspace Settings</h3>
        <div style="display:grid; gap:16px;">
          <div>
            <label class="label">Company Name</label>
            <input type="text" class="input" value="\${currentUser?.tenant_name || ''}" placeholder="Company Name">
          </div>
          <div>
            <label class="label">Careers Page URL</label>
            <div style="display:flex; align-items:center; gap:8px;">
              <input type="text" class="input" value="\${currentUser?.subdomain || ''}.hireiq.com" readonly style="background:#f9f8ff; color:#79628c;">
              <a href="/careers/\${currentUser?.subdomain}" target="_blank" class="btn-ghost-light" style="padding:10px 14px; font-size:12px; white-space:nowrap;">OPEN <i class="fas fa-external-link-alt" style="margin-left:6px;"></i></a>
            </div>
          </div>
          <div>
            <label class="label">OpenAI API Key</label>
            <input type="password" id="openaiKey" class="input" placeholder="sk-..." value="">
            <p style="font-size:12px; color:#79628c; margin:4px 0 0;">Used for resume parsing and candidate matching. Configure in Cloudflare environment variables.</p>
          </div>
        </div>
        <button class="btn-primary" style="margin-top:20px; padding:10px 24px;">SAVE CHANGES</button>
      </div>
      
      <!-- Team Card -->
      <div class="card" style="padding:32px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
          <h3 style="font-size:18px; font-weight:600; color:#1f1633; margin:0;">Team Members</h3>
          <button onclick="showInviteForm()" class="btn-primary" style="padding:8px 16px; font-size:12px;">
            <i class="fas fa-plus" style="margin-right:6px;"></i>INVITE
          </button>
        </div>
        
        <div id="inviteForm" style="display:none; background:#f9f8ff; border-radius:8px; padding:16px; margin-bottom:20px;">
          <div style="display:grid; grid-template-columns:1fr 1fr 1fr auto; gap:12px; align-items:end;">
            <div>
              <label class="label" style="font-size:13px;">Name</label>
              <input type="text" id="invName" class="input" placeholder="Jane Smith" style="padding:8px 12px;">
            </div>
            <div>
              <label class="label" style="font-size:13px;">Email</label>
              <input type="email" id="invEmail" class="input" placeholder="jane@company.com" style="padding:8px 12px;">
            </div>
            <div>
              <label class="label" style="font-size:13px;">Role</label>
              <select id="invRole" class="input" style="padding:8px 12px;">
                <option value="interviewer">Interviewer</option>
                <option value="hr_manager">HR Manager</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button onclick="inviteTeamMember()" class="btn-violet" style="padding:9px 16px; font-size:12px; white-space:nowrap;">INVITE</button>
          </div>
        </div>
        
        <div>
          \${teamMembers.map(u => \`
            <div style="display:flex; align-items:center; gap:12px; padding:12px 0; border-bottom:1px solid #f3f4f6;">
              <div class="avatar" style="width:36px; height:36px; font-size:14px;">\${u.name.charAt(0).toUpperCase()}</div>
              <div style="flex:1;">
                <div style="font-size:14px; font-weight:600; color:#1f1633;">\${u.name} \${u.id === currentUser?.id ? '<span style="font-size:11px; color:#6a5fc1; background:#f5f3ff; padding:2px 6px; border-radius:4px;">You</span>' : ''}</div>
                <div style="font-size:13px; color:#79628c;">\${u.email}</div>
              </div>
              <span class="badge" style="background:#f5f3ff; color:#6a5fc1;">\${(u.role || '').replace('_', ' ')}</span>
            </div>
          \`).join('')}
        </div>
      </div>
    </div>
  \`;
}

function showInviteForm() {
  const f = document.getElementById('inviteForm');
  f.style.display = f.style.display === 'none' ? 'block' : 'none';
}

async function inviteTeamMember() {
  const name = document.getElementById('invName').value;
  const email = document.getElementById('invEmail').value;
  const role = document.getElementById('invRole').value;
  
  if (!name || !email) { showToast('Name and email required', 'error'); return; }
  
  const res = await api('POST', '/api/dashboard/team', { name, email, role });
  if (res.success) {
    showToast(name + ' invited!', 'success');
    await renderSettings();
  } else {
    showToast(res.error || 'Failed to invite', 'error');
  }
}

// ========== JOB MODAL ==========
function openJobModal() {
  document.getElementById('jobModalTitle').textContent = 'Create Job Posting';
  document.getElementById('jobFormId').value = '';
  document.getElementById('jobFormTitle').value = '';
  document.getElementById('jobFormDept').value = '';
  document.getElementById('jobFormLocation').value = '';
  document.getElementById('jobFormDesc').value = '';
  document.getElementById('jobFormReqs').value = '';
  document.getElementById('jobFormSalMin').value = '';
  document.getElementById('jobFormSalMax').value = '';
  document.getElementById('jobFormStatus').value = 'draft';
  document.getElementById('jobFormBtn').textContent = 'CREATE JOB';
  document.getElementById('jobModal').style.display = 'flex';
}

function openEditJob(jobId) {
  const job = allJobs.find(j => j.id === jobId);
  if (!job) return;
  
  document.getElementById('jobModalTitle').textContent = 'Edit Job Posting';
  document.getElementById('jobFormId').value = job.id;
  document.getElementById('jobFormTitle').value = job.title;
  document.getElementById('jobFormDept').value = job.department || '';
  document.getElementById('jobFormLocation').value = job.location || '';
  document.getElementById('jobFormDesc').value = job.description || '';
  document.getElementById('jobFormReqs').value = job.requirements || '';
  document.getElementById('jobFormSalMin').value = job.salary_min || '';
  document.getElementById('jobFormSalMax').value = job.salary_max || '';
  document.getElementById('jobFormStatus').value = job.status;
  document.getElementById('jobFormBtn').textContent = 'SAVE CHANGES';
  document.getElementById('jobModal').style.display = 'flex';
}

function closeJobModal() {
  document.getElementById('jobModal').style.display = 'none';
}

document.getElementById('jobForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const jobId = document.getElementById('jobFormId').value;
  const btn = document.getElementById('jobFormBtn');
  const origText = btn.textContent;
  btn.textContent = 'SAVING...';
  btn.disabled = true;
  
  const body = {
    title: document.getElementById('jobFormTitle').value,
    department: document.getElementById('jobFormDept').value,
    location: document.getElementById('jobFormLocation').value,
    description: document.getElementById('jobFormDesc').value,
    requirements: document.getElementById('jobFormReqs').value,
    salary_min: parseInt(document.getElementById('jobFormSalMin').value) || null,
    salary_max: parseInt(document.getElementById('jobFormSalMax').value) || null,
    job_type: document.getElementById('jobFormType').value,
    status: document.getElementById('jobFormStatus').value,
  };
  
  const res = jobId
    ? await api('PUT', \`/api/jobs/\${jobId}\`, body)
    : await api('POST', '/api/jobs', body);
  
  if (res.success) {
    showToast(jobId ? 'Job updated!' : 'Job created!', 'success');
    closeJobModal();
    if (currentView === 'jobs') await renderJobs();
    else if (currentView === 'dashboard') await renderDashboard();
  } else {
    showToast(res.error || 'Failed', 'error');
  }
  
  btn.textContent = origText;
  btn.disabled = false;
});

async function quickPublish(jobId) {
  const res = await api('PUT', \`/api/jobs/\${jobId}\`, { status: 'published' });
  if (res.success) {
    showToast('Job published!', 'success');
    await renderJobs();
  }
}

async function duplicateJob(jobId) {
  const res = await api('POST', \`/api/jobs/\${jobId}/duplicate\`);
  if (res.success) {
    showToast('Job duplicated!', 'success');
    await renderJobs();
  }
}

function viewPipelineForJob(jobId) {
  selectedJobForPipeline = jobId;
  showView('pipeline');
}

// ========== INTERVIEW MODAL ==========
async function loadTeam() {
  const res = await api('GET', '/api/dashboard/team');
  teamMembers = res.data || [];
}

function scheduleInterview(appId, candidateName) {
  currentAppForInterview = appId;
  document.getElementById('intAppId').value = appId;
  document.getElementById('intCandidateName').textContent = candidateName;
  
  const interviewer = document.getElementById('intInterviewer');
  interviewer.innerHTML = teamMembers.map(u => 
    \`<option value="\${u.id}">\${u.name} (\${(u.role||'').replace('_',' ')})</option>\`
  ).join('');
  
  const now = new Date();
  now.setDate(now.getDate() + 1);
  now.setHours(10, 0, 0, 0);
  document.getElementById('intDateTime').value = now.toISOString().slice(0, 16);
  
  document.getElementById('interviewModal').style.display = 'flex';
}

function closeInterviewModal() {
  document.getElementById('interviewModal').style.display = 'none';
}

document.getElementById('interviewForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const appId = document.getElementById('intAppId').value;
  
  const res = await api('POST', '/api/interviews', {
    application_id: appId,
    interviewer_id: document.getElementById('intInterviewer').value,
    scheduled_at: new Date(document.getElementById('intDateTime').value).toISOString(),
    duration_minutes: parseInt(document.getElementById('intDuration').value),
    type: document.getElementById('intType').value,
    meeting_link: document.getElementById('intMeetLink').value || null,
    notes: document.getElementById('intNotes').value || null,
  });
  
  if (res.success) {
    showToast('Interview scheduled!', 'success');
    closeInterviewModal();
    closePanel();
    if (currentView === 'interviews') await renderInterviews();
  } else {
    showToast(res.error || 'Failed to schedule', 'error');
  }
});

// ========== UTILITIES ==========
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = 'toast ' + type + ' show';
  setTimeout(() => toast.className = 'toast', 3000);
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTimeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (mins < 2) return 'just now';
  if (mins < 60) return mins + 'm ago';
  if (hours < 24) return hours + 'h ago';
  return days + 'd ago';
}

async function logout() {
  try { await api('POST', '/api/auth/logout'); } catch(e) {}
  localStorage.removeItem('hireiq_token');
  localStorage.removeItem('hireiq_user');
  window.location.href = '/login';
}

// ========== START ==========
init();
</script>
</body>
</html>`
}

export default app
