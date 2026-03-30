const { spawn } = require('child_process');

const PORT = 3000;
const SUBDOMAIN = 'f5-cafe-' + Math.floor(Math.random() * 10000);

// 1. Start the local server
console.log('Starting Local Server...');
const server = spawn('node', ['server.js'], { stdio: 'inherit' });

// 2. Start the Localhost.run tunnel (Password-FREE & Landing-page FREE)
console.log('Connecting to Public Proxy (Localhost.run)...');
const tunnel = spawn('ssh', [
    '-o', 'BatchMode=yes',
    '-o', 'StrictHostKeyChecking=no',
    '-R', `80:localhost:3000`,
    'nokey@localhost.run'
]);

tunnel.stdout.on('data', (data) => {
    const output = data.toString();
    // Localhost.run outputs the URL like "https://f5-cafe-xxxx.lhr.life"
    if (output.includes('https://') && (output.includes('.lhr.life') || output.includes('.lhr.pro'))) {
        const urlMatch = output.match(/https:\/\/[a-z0-9-.]+(?:\.lhr\.life|\.lhr\.pro)/);
        if (urlMatch) {
            const publicUrl = urlMatch[0];
            console.log('\n\x1b[33m%s\x1b[0m', '  ========================================');
            console.log('\x1b[32m%s\x1b[0m', '    F5 CAFE - PUBLIC SHARING ACTIVE 🌐');
            console.log('\x1b[33m%s\x1b[0m', '  ========================================');
            console.log('\x1b[36m%s\x1b[0m', `    PUBLIC LINK: ${publicUrl}`);
            console.log('\x1b[33m%s\x1b[0m', '  ========================================');
            console.log('    Share the link above with your clients!');
            console.log('    PWABuilder will now detect your app 100%!');
            console.log('  ========================================\n');
        }
    }
});

tunnel.stderr.on('data', (data) => {
    // Silently handle ssh messages
});

// Kill processes on exit
process.on('SIGINT', () => {
    server.kill();
    tunnel.kill();
    process.exit();
});
