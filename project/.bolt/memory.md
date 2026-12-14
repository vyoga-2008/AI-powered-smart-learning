# Project memory

## Product intent & audience

- **Northstar** — AI-powered education and career intelligence platform.
- Built as a polished, "human-generated quality" solution to a student/career-planning problem statement.
- Audience: students planning academics and careers; shared workspace, no sign-in requested.

## Brand personality & voice

- Feels handcrafted and premium, not generic AI output.
- Supportive, guidance-oriented tone (AI guidance panel gives contextual recommendations).

## Visual design & UX direction

- Premium palette: navy, teal, orange, neutrals.
- Responsive layout for desktop and mobile.
- Key surfaces: student progress dashboard (academic, career, learning metrics), personalized learning path, career recommendations, interview coach, resume analyzer, AI guidance modal, planning task list (add/complete).
- Polished interactions; production build passing.

## Decisions, constraints & rationale

- No authentication flow requested; workspace is shared. Data persists via Supabase (tasks).
- Database security posture matches the no-sign-in shared model.
- Vite env type declaration added to satisfy TypeScript/build checks.

## Open questions & assumptions

- Private student accounts / sign-in flow may be added next — would require auth and row-level security changes.
- Exact problem statement details and target user segment still to be confirmed.