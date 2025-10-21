// server.js
// Simple Node.js server with proper CORS headers for FFmpeg.wasm
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 3000;

// MIME types
const mimeTypes = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.wasm': 'application/wasm',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    // Additional types for FFmpeg.wasm files
    '.worker.js': 'application/javascript'
};

// Required headers for FFmpeg.wasm
const corsHeaders = {
    // These two are critical for Cross-Origin Isolation, enabling SharedArrayBuffer
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
    
    // Standard CORS for broader compatibility
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
};

function getMimeType(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    return mimeTypes[ext] || 'application/octet-stream';
}

function serveFile(res, filePath) {
    fs.readFile(filePath, (err, data) => {
        if (err) {
            console.error(`[Server] Error 404: File not found: ${filePath}`);
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('File not found');
            return;
        }
        
        const mimeType = getMimeType(filePath);
        const headers = {
            'Content-Type': mimeType,
            ...corsHeaders
        };
        
        // Add CORP header for cross-origin resources (WASM and JS files)
        if (mimeType === 'application/wasm' || mimeType === 'application/javascript' || filePath.includes('/vendor/')) {
            headers['Cross-Origin-Resource-Policy'] = 'cross-origin';
        }
        
        console.log(`[Server] Served 200: ${filePath} (Type: ${mimeType}, CORP: ${headers['Cross-Origin-Resource-Policy'] || 'none'})`);
        
        res.writeHead(200, headers);
        res.end(data);
    });
}

const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    let pathname = parsedUrl.pathname;
    
    // Handle CORS preflight requests
    if (req.method === 'OPTIONS') {
        console.log(`[Server] OPTIONS preflight request for: ${pathname}`);
        res.writeHead(200, corsHeaders);
        res.end();
        return;
    }
    
    // Default to index.html
    if (pathname === '/') {
        pathname = '/index.html';
    }
    
    // Security: prevent directory traversal
    pathname = pathname.replace(/\.{2,}/g, '');
    
    const filePath = path.join(__dirname, pathname);
    
    // Check if file exists
    fs.access(filePath, fs.constants.F_OK, (err) => {
        if (err) {
            console.error(`[Server] Error 404: File not found: ${filePath}`);
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('File not found');
            return;
        }
        
        serveFile(res, filePath);
    });
});

server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log('CORS headers configured for FFmpeg.wasm');
    console.log('Required headers for Cross-Origin Isolation:');
    console.log('- Cross-Origin-Opener-Policy: same-origin');
    console.log('- Cross-Origin-Embedder-Policy: require-corp');
});

// Improve error messages when the server fails to start (common on port conflicts)
server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use. Another process is listening on this port.`);
        console.error('If you have another dev server running (VS Code Live Server, etc.), stop it or change the PORT environment variable.');
        process.exit(1);
    }
    console.error('Server error:', err);
    process.exit(1);
});