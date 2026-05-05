# Real-Time FTP File System Monitoring Dashboard

A comprehensive web dashboard that monitors a remote FTP server, detects file system changes via periodic polling, and broadcasts these changes in real-time to all connected clients using WebSockets.

## Features

* 🔄 Real-time FTP file system monitoring
* 📁 Hierarchical file tree visualization
* 📊 Live activity feed with file changes
* 👁️ File preview functionality
* 🔌 WebSocket-based real-time updates
* ⚙️ Configurable polling interval at runtime
* 🐳 Docker Compose setup for one-command deployment
* ✅ Comprehensive unit tests for core diffing logic

## Architecture Overview

The application consists of four main layers:

1. **FTP Client Manager** – Manages FTP connections and file operations (list, download) using `basic-ftp`.
2. **Polling & Diffing Service** – Periodically scans the FTP server, builds a recursive file snapshot, and compares it to the previous state using the pure `diffSnapshots()` function.
3. **WebSocket Server** – Integrated into a custom Next.js server, it emits `fs:snapshot` (initial state) and `fs:diff` (incremental changes) events to all connected clients via Socket.IO.
4. **React Dashboard** – A responsive UI built with Next.js, TypeScript, and Tailwind CSS. It displays a file tree, live activity feed, and file preview panel.

### Data Flow

1. The backend polls the FTP server every `POLLING_INTERVAL_MS` milliseconds.
2. A recursive directory listing produces a snapshot array of file metadata (path, name, type, size, modification time).
3. `diffSnapshots(prevSnapshot, currSnapshot)` compares the two snapshots and returns an object containing `added`, `modified`, and `deleted` file arrays.
4. If changes exist, the server broadcasts an `fs:diff` event to all connected WebSocket clients.
5. When a new client connects, the server immediately sends an `fs:snapshot` event with the full current state.
6. The React frontend receives these events and updates the file tree, activity feed, and preview panel without page reloads.

## Prerequisites

* **Docker** and **Docker Compose** (for containerised deployment)
* **Node.js 18+** and **npm** (for local development)

## Quick Start

### Using Docker (recommended)

1. Clone the repository:

   ```bash
   git clone https://github.com/NandinipriyaM/ftp-dashboard.git
   cd ftp-dashboard
   ```

2. Create the environment file:

   ```bash
   cp .env.example .env
   ```

3. Build and start the entire stack:

   ```bash
   docker-compose up -d --build
   ```

4. Open your browser and go to **http://localhost:3000**.

### Local Development

If you prefer to run the app outside Docker (while keeping the FTP server containerised):

1. Start only the FTP server:

   ```bash
   docker-compose up -d ftp
   ```

2. Install dependencies and start the development server:

   ```bash
   npm install
   npm run dev
   ```

3. Open **http://localhost:3000**.

4. Run unit tests:

   ```bash
   npm test
   ```

## API Endpoints

| Method | Endpoint                 | Description                                                              |
| ------ | ------------------------ | ------------------------------------------------------------------------ |
| GET    | `/api/health`            | Returns `{ status: "ok", ftpConnection: "connected" \| "disconnected" }` |
| GET    | `/api/config`            | Retrieve current polling interval (e.g., `{ pollingIntervalMs: 5000 }`)  |
| POST   | `/api/config`            | Set a new polling interval (body: `{ pollingIntervalMs: 10000 }`)        |
| GET    | `/api/ftp/list?path=/`   | Recursively list files and folders on the FTP server                     |
| GET    | `/api/ftp/preview?path=` | Fetch and stream the content of a specific file                          |

## WebSocket Events (Socket.IO)

**Server → Client**

| Event         | Payload                                                         | Description                               |
| ------------- | --------------------------------------------------------------- | ----------------------------------------- |
| `fs:snapshot` | `{ snapshot: FtpFile[] }`                                       | Full file system state sent on connection |
| `fs:diff`     | `{ added: FtpFile[], modified: FtpFile[], deleted: FtpFile[] }` | Incremental changes detected after a poll |

*FtpFile structure:*

```typescript
{
  path: string;
  name: string;
  type: "file" | "directory";
  size: number;
  modifiedAt: string;
}
```

## Environment Variables

| Variable              | Description                        | Default               |
| --------------------- | ---------------------------------- | --------------------- |
| `FTP_HOST`            | FTP server hostname                | `localhost`           |
| `FTP_USER`            | FTP username                       | `testuser`            |
| `FTP_PASS`            | FTP password                       | `testpass`            |
| `FTP_PORT`            | FTP control port                   | `21`                  |
| `FTP_SECURE`          | Use FTPS (`true` / `false`)        | `false`               |
| `POLLING_INTERVAL_MS` | Polling interval in milliseconds   | `5000`                |
| `NEXT_PUBLIC_WS_URL`  | WebSocket URL used by the frontend | `ws://localhost:3000` |

## Testing

The `diffSnapshots()` function is fully covered by unit tests (Jest + ts-jest).

```bash
npm test
```

### Scenarios covered:

* Empty previous snapshot → all files reported as **added** (initial load)
* Identical snapshots → no changes
* Only **added** files
* Only **modified** files (size or timestamp change)
* Only **deleted** files
* Mixed additions, modifications, and deletions
* Nested directory structures

## Project Structure

```
ftp-dashboard/
├── docker-compose.yml
├── Dockerfile
├── .env.example
├── .dockerignore
├── README.md
├── package.json
├── server.js
├── src/
│   ├── lib/
│   │   ├── ftp-client.ts
│   │   ├── snapshot-diff.ts
│   │   └── websocket-server.ts
│   ├── pages/
│   │   ├── index.tsx
│   │   ├── _app.tsx
│   │   └── api/
│   │       ├── health.ts
│   │       ├── config.ts
│   │       └── ftp/
│   │           ├── list.ts
│   │           └── preview.ts
│   ├── components/
│   │   ├── FileTree.tsx
│   │   ├── ActivityFeed.tsx
│   │   └── FilePreview.tsx
│   ├── hooks/
│   │   └── useWebSocket.ts
│   └── styles/
│       └── globals.css
├── tests/
│   └── snapshot-diff.test.ts
└── public/
    └── .gitkeep
```

## Design Decisions

* **Polling Strategy**: Periodic recursive listing is used because FTP itself does not provide change notifications. The interval can be changed without restarting the application.
* **Snapshot Diffing**: A pure function (`diffSnapshots`) using ES6 Maps ensures O(n+m) time complexity and makes testing straightforward.
* **WebSocket Integration**: Socket.IO is attached to the same HTTP server created by Next.js, avoiding the need for a separate port or service.
* **Connection Management**: A single `basic-ftp` client is reused across polls. On failure, the connection is closed and re-established automatically on the next poll cycle.
* **Health Check**: The `/api/health` endpoint reports the real FTP connection state via a global flag, enabling Docker Compose health checks and frontend status indicators.
* **Frontend State**: The React UI increments the snapshot state eagerly upon receiving `fs:diff` events, avoiding a full tree re-render.

## License

MIT
