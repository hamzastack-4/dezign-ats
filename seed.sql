-- HireIQ Seed Data for Development

-- Demo Tenant
INSERT OR IGNORE INTO tenants (id, name, subdomain, plan, billing_email) VALUES 
  ('tenant_demo', 'Acme Corp', 'acme', 'growth', 'admin@acme.com'),
  ('tenant_beta', 'TechStartup Inc', 'techstartup', 'starter', 'hr@techstartup.io');

-- Demo Users (password: demo1234 - hash is bcrypt placeholder)
INSERT OR IGNORE INTO users (id, tenant_id, email, name, role) VALUES 
  ('user_admin1', 'tenant_demo', 'admin@acme.com', 'Sarah Chen', 'admin'),
  ('user_hr1', 'tenant_demo', 'hr@acme.com', 'Marcus Johnson', 'hr_manager'),
  ('user_int1', 'tenant_demo', 'eng@acme.com', 'Priya Patel', 'interviewer'),
  ('user_admin2', 'tenant_beta', 'admin@techstartup.io', 'Alex Rivera', 'admin');

-- Demo Jobs
INSERT OR IGNORE INTO jobs (id, tenant_id, title, description, requirements, department, location, job_type, salary_min, salary_max, status, created_by) VALUES 
  ('job_001', 'tenant_demo', 'Senior Frontend Engineer', 
   'We are looking for a Senior Frontend Engineer to join our growing product team. You will be responsible for building and maintaining high-quality web applications using React and TypeScript.',
   'React, TypeScript, CSS-in-JS, 5+ years experience, REST APIs, GraphQL preferred',
   'Engineering', 'San Francisco, CA (Hybrid)', 'full_time', 130000, 180000, 'published', 'user_admin1'),
  
  ('job_002', 'tenant_demo', 'Product Manager - Platform', 
   'Lead the product strategy and roadmap for our core platform product. Work closely with engineering, design, and business stakeholders.',
   'Product management experience 3+ years, B2B SaaS, Agile methodologies, data-driven mindset',
   'Product', 'New York, NY (Remote OK)', 'full_time', 120000, 160000, 'published', 'user_hr1'),
  
  ('job_003', 'tenant_demo', 'DevOps Engineer', 
   'Join our infrastructure team to build and maintain our cloud platform. Experience with Kubernetes and AWS required.',
   'AWS, Kubernetes, Terraform, CI/CD, Docker, 3+ years experience',
   'Engineering', 'Remote', 'full_time', 100000, 140000, 'draft', 'user_admin1'),
  
  ('job_004', 'tenant_beta', 'Full Stack Developer', 
   'Early-stage startup looking for a versatile full-stack developer to help build our MVP.',
   'Node.js, React, PostgreSQL, 2+ years experience',
   'Engineering', 'Remote', 'full_time', 90000, 130000, 'published', 'user_admin2');

-- Default Pipeline Stages for tenant_demo
INSERT OR IGNORE INTO pipeline_stages (id, tenant_id, name, order_position, color, is_default) VALUES 
  ('stage_applied', 'tenant_demo', 'Applied', 1, '#6a5fc1', 1),
  ('stage_screening', 'tenant_demo', 'Screening', 2, '#79628c', 1),
  ('stage_shortlisted', 'tenant_demo', 'Shortlisted', 3, '#422082', 1),
  ('stage_interview', 'tenant_demo', 'Interview', 4, '#c2ef4e', 1),
  ('stage_offer', 'tenant_demo', 'Offer', 5, '#22c55e', 1),
  ('stage_hired', 'tenant_demo', 'Hired', 6, '#16a34a', 1);

-- Demo Candidates
INSERT OR IGNORE INTO candidates (id, tenant_id, name, email, phone, location, parsed_data, source) VALUES 
  ('cand_001', 'tenant_demo', 'Jordan Kim', 'jordan.kim@email.com', '+1-555-0101', 'San Francisco, CA',
   '{"skills":["React","TypeScript","Node.js","GraphQL","AWS"],"years_experience":6,"education":[{"degree":"BS Computer Science","school":"UC Berkeley","year":2018}],"experience":[{"company":"Google","title":"Software Engineer","duration":"2020-2024"},{"company":"Stripe","title":"Frontend Engineer","duration":"2018-2020"}]}',
   'linkedin'),
  
  ('cand_002', 'tenant_demo', 'Aisha Okonkwo', 'aisha.o@gmail.com', '+1-555-0102', 'New York, NY',
   '{"skills":["React","Vue.js","TypeScript","CSS","Figma"],"years_experience":4,"education":[{"degree":"BS Information Systems","school":"NYU","year":2020}],"experience":[{"company":"Meta","title":"Frontend Developer","duration":"2022-2024"},{"company":"Freelance","title":"Web Developer","duration":"2020-2022"}]}',
   'direct'),
  
  ('cand_003', 'tenant_demo', 'Carlos Mendez', 'c.mendez@proton.me', '+1-555-0103', 'Austin, TX',
   '{"skills":["React","JavaScript","Python","REST APIs","PostgreSQL"],"years_experience":3,"education":[{"degree":"BS Computer Science","school":"UT Austin","year":2021}],"experience":[{"company":"Dell Technologies","title":"Junior Developer","duration":"2021-2024"}]}',
   'direct'),
  
  ('cand_004', 'tenant_demo', 'Mei Zhang', 'mei.zhang@outlook.com', '+1-555-0104', 'Seattle, WA',
   '{"skills":["TypeScript","React","Next.js","Docker","Kubernetes"],"years_experience":7,"education":[{"degree":"MS Computer Science","school":"University of Washington","year":2017}],"experience":[{"company":"Amazon","title":"Senior SDE","duration":"2019-2024"},{"company":"Microsoft","title":"SDE II","duration":"2017-2019"}]}',
   'referral'),
  
  ('cand_005', 'tenant_demo', 'Devon O''Sullivan', 'devon.os@email.com', '+1-555-0105', 'Chicago, IL',
   '{"skills":["Angular","JavaScript","Java","Spring Boot"],"years_experience":5,"education":[{"degree":"BS Software Engineering","school":"UIUC","year":2019}],"experience":[{"company":"Accenture","title":"Software Engineer","duration":"2021-2024"},{"company":"Deloitte","title":"Junior Developer","duration":"2019-2021"}]}',
   'job_board');

-- Demo Applications
INSERT OR IGNORE INTO applications (id, job_id, candidate_id, tenant_id, stage, match_score, ai_summary, ai_strengths, ai_gaps, ai_parsed) VALUES 
  ('app_001', 'job_001', 'cand_001', 'tenant_demo', 'interview', 94, 
   'Jordan is an exceptional candidate with 6 years of production React/TypeScript experience at top-tier companies. Their GraphQL and AWS expertise aligns perfectly with our technical stack.',
   '["React + TypeScript mastery (6 yrs)", "GraphQL experience at scale", "AWS cloud infrastructure"]',
   '["No CSS-in-JS specific mention", "Missing design system experience"]',
   1),
  
  ('app_002', 'job_001', 'cand_002', 'tenant_demo', 'screening', 78, 
   'Aisha brings strong frontend skills with React and TypeScript, complemented by design sensibility from Figma experience. Slightly less experience than ideal but high growth trajectory.',
   '["Strong React/TypeScript fundamentals", "Design-to-code experience", "Meta scale background"]',
   '["Below 5yr experience threshold", "No GraphQL mentioned", "No cloud infrastructure"]',
   1),
  
  ('app_003', 'job_001', 'cand_003', 'tenant_demo', 'applied', 52, 
   'Carlos has solid React fundamentals but falls short on experience level required. Python background is a plus but does not align with core requirements.',
   '["React proficiency", "Full-stack capability", "REST API experience"]',
   '["Only 3 years experience (5+ required)", "No TypeScript listed", "No CSS-in-JS or GraphQL"]',
   1),
  
  ('app_004', 'job_001', 'cand_004', 'tenant_demo', 'shortlisted', 97, 
   'Mei is an outstanding match with 7 years of TypeScript and React experience at Amazon and Microsoft. Next.js, Docker, and Kubernetes expertise exceeds requirements significantly.',
   '["7 yrs TypeScript/React at top companies", "Next.js + Kubernetes = platform thinking", "MS/PhD technical depth"]',
   '["May be overqualified — risk of churn", "Seattle-based for SF hybrid role"]',
   1),
  
  ('app_005', 'job_001', 'cand_005', 'tenant_demo', 'applied', 41, 
   'Devon has frontend development experience but primarily with Angular and Java/Spring Boot, which diverges significantly from our React/TypeScript stack.',
   '["5 years professional experience", "Enterprise software background", "Consulting versatility"]',
   '["Primary framework is Angular, not React", "Java/Spring focus misaligns", "No TypeScript or GraphQL"]',
   1);

-- Demo Interviews
INSERT OR IGNORE INTO interviews (id, application_id, tenant_id, interviewer_id, scheduled_at, duration_minutes, type, status, meeting_link) VALUES 
  ('int_001', 'app_001', 'tenant_demo', 'user_int1', '2024-12-20 14:00:00', 60, 'technical', 'scheduled', 'https://meet.google.com/abc-defg-hij'),
  ('int_002', 'app_004', 'tenant_demo', 'user_hr1', '2024-12-21 10:00:00', 45, 'hr_round', 'scheduled', 'https://zoom.us/j/123456789');

-- Activity Log
INSERT OR IGNORE INTO activity_log (id, application_id, tenant_id, user_id, action, note) VALUES 
  ('act_001', 'app_001', 'tenant_demo', 'user_hr1', 'stage_change', 'Moved to Interview stage - excellent profile'),
  ('act_002', 'app_001', 'tenant_demo', 'user_int1', 'note_added', 'Strong GitHub portfolio, clean code'),
  ('act_003', 'app_004', 'tenant_demo', 'user_admin1', 'stage_change', 'Fast-tracked to Shortlisted - exceptional match'),
  ('act_004', 'app_003', 'tenant_demo', 'user_hr1', 'note_added', 'Good candidate but experience gap is a concern');
