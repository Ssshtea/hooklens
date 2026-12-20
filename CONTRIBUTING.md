# Contributing to HookLens

Thank you for contributing to **HookLens**! We welcome bug reports, UI refinements, backend improvements, and new webhook payload templates.

## Local Development Setup

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/ravigodhani/hooklens.git
   cd hooklens
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run both backend and frontend:
   ```bash
   npm run dev
   ```
4. Before opening a PR, verify TypeScript builds cleanly:
   ```bash
   npm run build
   ```

## Adding a Webhook Template (Beginner-Friendly!)

You can add support for a new provider without touching application code:

1. Create a new lowercase JSON file in `/templates`, e.g. `templates/slack.json` or `templates/linear.json`.
2. Follow this structure:
   ```json
   {
     "name": "Provider Event Name",
     "provider": "Provider",
     "event": "event.name",
     "description": "One-line description of what this webhook simulates.",
     "method": "POST",
     "headers": {
       "Content-Type": "application/json",
       "X-Provider-Event": "event.name"
     },
     "body": {
       "id": "evt_example_123"
     }
   }
   ```
3. Make sure your payload uses **synthetic/mock data only** — never real secrets, API keys, emails, or production signatures.
4. Test it in HookLens by clicking **Send Test Webhook** in the top bar and confirming it captures and renders cleanly.

## Pull Request Guidelines

- Keep PRs focused on a single feature, fix, or template.
- Follow existing TypeScript strict mode and Tailwind styling conventions.
- Run `npm run typecheck && npm run build` before pushing.
- Include a short description (and screenshot for UI changes) in your PR.
