# Versify-Diff

API response diff viewer and comparison tool. Compare API responses across environments with side-by-side Monaco Editor diffs.

## Features

- **Diff Editors** — Tabbed Monaco diff viewers for manually comparing JSON/text with sort keys, folding, and fullscreen
- **Config-Driven Testing** — Paste a JSON config to auto-generate test cases with matrix expansion
- **API Proxy** — Backend proxies requests to avoid CORS issues
- **Grouping & Ordering** — Group test cases by matrix dimensions, order by endpoint or variable
- **Batch Execution** — Run all tests in a group or individually
- **Response Metadata** — Status codes, headers, query params, and error details

## Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React 19, Vite, Tailwind CSS v4     |
| Editor   | Monaco Editor (@monaco-editor/react)|
| Backend  | Express, Node.js                    |

## Quick Start

```bash
# Install dependencies
npm install

# Start dev server (frontend on :5173, backend on :3000)
npm run dev        # Vite dev server
node server.js     # Express proxy (separate terminal)

# Production build
npm run build
npm run server     # Serves built app on :3000
```

## Config Format

```json
{
  "name": "my-service",
  "referenceURL": "https://api-v1.example.com",
  "compareURL": "https://api-v2.example.com",
  "globals": {
    "version": "v1"
  },
  "scenarios": [
    {
      "name": "Scenario 1",
      "matrix": {
        "platform": ["web", "mobile"],
        "id": ["100", "200"]
      }
    }
  ],
  "endpoints": {
    "users": {
      "template": "/{platform}/api/{version}/users/{id}",
      "headers": {
        "X-Platform": "{platform}"
      },
      "reference": { "version": "v1" },
      "compare": { "version": "v2" }
    }
  }
}
```

**Config fields:**
- `referenceURL` / `compareURL` — Base URLs for each environment
- `globals` — Shared variables available to all templates
- `scenarios[].matrix` — Variables expanded as cartesian product (all combinations)
- `endpoints.{name}.template` — URL path with `{variable}` placeholders
- `endpoints.{name}.reference` / `compare` — Per-side variable overrides

## Project Structure

```
├── server.js                # Express proxy server
├── vite.config.js           # Vite + React + Tailwind config
├── index.html               # Entry HTML
├── src/
│   ├── main.jsx             # React entry
│   ├── App.jsx              # Main layout
│   ├── index.css            # Tailwind + design tokens
│   ├── context/
│   │   └── ConfigContext.jsx # Config state + test case generation
│   └── components/
│       ├── DiffEditors.jsx   # Tabbed manual diff viewers
│       ├── DiffViewer.jsx    # Monaco diff editor wrapper
│       ├── ConfigInput.jsx   # JSON config input
│       ├── TestRunner.jsx    # Test list + grouping/ordering
│       ├── TestCaseCard.jsx  # Individual test card
│       └── ResponsePanel.jsx # API response metadata
```

## License

MIT
