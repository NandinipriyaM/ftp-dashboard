const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');
const ftp = require('basic-ftp');

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

// --------------------------------------------------
//  Global state
// --------------------------------------------------
let currentSnapshot = [];
const POLLING_INTERVAL_MS = 5000;
let io = null;
let isPolling = false;
let ftpConnected = false;

const ftpClient = new ftp.Client();
ftpClient.ftp.verbose = dev;

async function connectFtp() {
    if (ftpConnected) return;
    try {
        await ftpClient.access({
            host: process.env.FTP_HOST || 'localhost',
            user: process.env.FTP_USER || 'testuser',
            password: process.env.FTP_PASS || 'testpass',
            port: parseInt(process.env.FTP_PORT || '21'),
            secure: process.env.FTP_SECURE === 'true',
        });
        ftpConnected = true;
        global.ftpConnected = true;               // ← health API reads this
        console.log('FTP connected');
    } catch (err) {
        console.error('FTP connection failed:', err.message);
        ftpClient.close();
        throw err;
    }
}

function closeFtp() {
    ftpClient.close();
    ftpConnected = false;
    global.ftpConnected = false;                  // ← health API reads this
    console.log('FTP connection closed');
}

async function listFtpDirectory(client, remotePath = '/') {
    const files = [];
    const list = await client.list(remotePath);
    for (const item of list) {
        const fullPath = remotePath === '/' ? `/${item.name}` : `${remotePath}/${item.name}`;
        const fileInfo = {
            path: fullPath,
            name: item.name,
            type: item.type === 2 ? 'directory' : 'file',
            size: item.size || 0,
            modifiedAt: item.modifiedAt ? item.modifiedAt.toISOString() : new Date().toISOString(),
        };
        files.push(fileInfo);
        if (fileInfo.type === 'directory') {
            const subFiles = await listFtpDirectory(client, fullPath);
            files.push(...subFiles);
        }
    }
    return files;
}

function diffSnapshots(previous, current) {
    const prevMap = new Map(previous.map(f => [f.path, f]));
    const currMap = new Map(current.map(f => [f.path, f]));
    const added = [], modified = [], deleted = [];
    current.forEach(f => {
        const prev = prevMap.get(f.path);
        if (!prev) added.push(f);
        else if (prev.size !== f.size || prev.modifiedAt !== f.modifiedAt) modified.push(f);
    });
    previous.forEach(f => {
        if (!currMap.has(f.path)) deleted.push(f);
    });
    return { added, modified, deleted };
}

async function updateSnapshot() {
    if (isPolling) return;
    isPolling = true;
    try {
        await connectFtp();
        const newSnapshot = await listFtpDirectory(ftpClient, '/');

        if (currentSnapshot.length > 0) {
            const diff = diffSnapshots(currentSnapshot, newSnapshot);
            if (diff.added.length || diff.modified.length || diff.deleted.length) {
                console.log('Emitting diff:', diff);
                io?.emit('fs:diff', diff);
            }
        }
        currentSnapshot = newSnapshot;
        io?.emit('fs:snapshot', { snapshot: currentSnapshot });
    } catch (err) {
        console.error('Polling error:', err.message);
        closeFtp();
    } finally {
        isPolling = false;
    }
}

let pollTimer = null;
function startPolling() {
    if (pollTimer) clearInterval(pollTimer);
    console.log(`Polling every ${POLLING_INTERVAL_MS} ms`);
    updateSnapshot();
    pollTimer = setInterval(updateSnapshot, POLLING_INTERVAL_MS);
}

// --------------------------------------------------
//  Next.js + Socket.IO
// --------------------------------------------------
app.prepare().then(() => {
    const server = createServer(async (req, res) => {
        try {
            const parsedUrl = parse(req.url, true);
            await handle(req, res, parsedUrl);
        } catch (err) {
            console.error('Error handling request', err);
            res.statusCode = 500;
            res.end('Internal Server Error');
        }
    });

    io = new Server(server, {
        path: '/api/socket',
        cors: { origin: '*', methods: ['GET', 'POST'] },
    });

    io.on('connection', (socket) => {
        console.log('Client connected:', socket.id);
        if (currentSnapshot.length > 0) {
            socket.emit('fs:snapshot', { snapshot: currentSnapshot });
        }
        socket.on('disconnect', () => console.log('Client disconnected:', socket.id));
    });

    global.io = io;
    startPolling();

    server.listen(3000, (err) => {
        if (err) throw err;
        console.log('> Ready on http://localhost:3000');
    });
});