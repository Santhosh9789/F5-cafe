const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = 3000;

function getLocalIP() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.json': 'application/manifest+json',
    '.png': 'image/png',
    '.jpg': 'image/jpg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.csv': 'text/csv'
};

const server = http.createServer((req, res) => {
    console.log(`${new Date().toLocaleTimeString()} - ${req.method} ${req.url}`);

    // Remove query strings or hashes
    let cleanUrl = req.url.split('?')[0].split('#')[0];
    let filePath = './app' + cleanUrl;
    
    if (cleanUrl === '/') {
        filePath = './app/index.html';
    }

    const extname = String(path.extname(filePath)).toLowerCase();
    const contentType = MIME_TYPES[extname] || 'application/octet-stream';

    fs.readFile(filePath, (error, content) => {
        if (error) {
            if (error.code === 'ENOENT') {
                // SPA fallback: serve index.html for non-file requests
                fs.readFile('./app/index.html', (err, indexContent) => {
                    res.writeHead(200, { 'Content-Type': 'text/html' });
                    res.end(indexContent, 'utf-8');
                });
            } else {
                res.writeHead(500);
                res.end('Server Error: ' + error.code);
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

server.listen(PORT, '0.0.0.0', () => {
    const localIP = getLocalIP();
    console.log('\x1b[33m%s\x1b[0m', '----------------------------------------');
    console.log('\x1b[32m%s\x1b[0m', '  F5 CAFE - MOBILE SERVER READY 🚀');
    console.log('\x1b[33m%s\x1b[0m', '----------------------------------------');
    console.log('\x1b[36m%s\x1b[0m', `  Desktop: http://localhost:${PORT}`);
    console.log('\x1b[35m%s\x1b[0m', `  Mobile:  http://${localIP}:${PORT}`);
    console.log('\x1b[33m%s\x1b[0m', '----------------------------------------');
    console.log('\x1b[37m%s\x1b[0m', '  INSTRUCTIONS:');
    console.log('  1. Connect your phone to same Wi-Fi.');
    console.log(`  2. Visit http://${localIP}:${PORT} on your phone.`);
    console.log('  3. Click "Add to Home Screen" to install the app!');
    console.log('----------------------------------------');
});
