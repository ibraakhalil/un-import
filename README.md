# Un-Import

A developer tool to identify and safely remove unused files in React/Next.js projects.

![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![License](https://img.shields.io/badge/License-MIT-green)

## Features

- 🔍 **Smart Scanning** - Analyzes imports across all `.ts`, `.tsx`, `.js`, `.jsx` files
- 🛡️ **Safe Deletion** - Files moved to bin with 30-day retention (not permanently deleted)
- ♻️ **Easy Restore** - One-click restore to original location
- ⚡ **Entry Point Aware** - Never marks Next.js files (`page.tsx`, `layout.tsx`, etc.) as unused

## Quick Start

```bash
# Install dependencies
bun install

# Start development server
bun run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Usage

1. Enter your project path (e.g., `C:\Projects\my-app`)
2. Click **Scan Project**
3. Review detected unused files
4. Select files and click **Move to Bin**
5. Use the **Bin** tab to restore or permanently delete

## How It Works

The scanner analyzes your project by:

1. Collecting all source files (excluding `node_modules`, `.next`, etc.)
2. Parsing import statements (ES6, dynamic imports, CommonJS)
3. Building a dependency graph
4. Identifying files not imported anywhere

### Protected Files

These are never marked as unused:
- `page.tsx/jsx/ts/js`
- `layout.tsx/jsx/ts/js`
- `route.tsx/jsx/ts/js`
- `*.config.*` files
- `index.*` (barrel exports)

## Tech Stack

- **Framework**: Next.js 16
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4
- **Runtime**: Bun

## Project Structure

```
app/
├── api/
│   ├── scan/route.ts      # Scan endpoint
│   ├── bin/route.ts       # Bin operations
│   └── restore/route.ts   # Restore endpoint
├── components/
│   ├── Scanner.tsx        # Path input UI
│   ├── FileList.tsx       # Unused files list
│   ├── BinView.tsx        # Bin management
│   └── ConfirmModal.tsx   # Confirmation dialogs
├── lib/
│   ├── scanner.ts         # Import analysis logic
│   └── bin.ts             # Bin operations
├── page.tsx               # Main UI
└── globals.css            # Styles
```

## Bin Location

Deleted files are stored in:
```
~/.un-import-bin/
```

Each file includes metadata (original path, deletion time, expiry).

## License

MIT
