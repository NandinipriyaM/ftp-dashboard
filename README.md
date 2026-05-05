# Real-Time FTP File System Monitoring Dashboard

A comprehensive web dashboard that monitors a remote FTP server, detects file system changes via periodic polling, and broadcasts these changes in real-time to all connected clients using WebSockets.

## Features

- 🔄 Real-time FTP file system monitoring
- 📁 Hierarchical file tree visualization
- 📊 Live activity feed with file changes
- 👁️ File preview functionality
- 🔌 WebSocket-based real-time updates
- ⚙️ Configurable polling interval
- 🐳 Docker Compose setup for easy deployment
- ✅ Comprehensive test coverage

## Architecture Overview

The application consists of three main components:

1. **FTP Client Manager**: Handles all FTP connections and file operations
2. **Polling & Diffing Service**: Periodically scans the FTP server and detects changes
3. **WebSocket Server**: Broadcasts real-time updates to connected clients
4. **React Dashboard**: Modern, responsive UI built with Next.js and Tailwind CSS

### Data Flow

1. Backend polls FTP server at configurable intervals
2. File system snapshots are compared using a diffing algorithm
3. Changes are broadcast via WebSockets to all connected clients
4. Frontend updates the UI in real-time based on received events

## Prerequisites

- Docker and Docker Compose
- Node.js 18+ (for local development)
- npm or yarn

## Quick Start

1. Clone the repository:
```bash
git clone <repository-url>
cd ftp-dashboard