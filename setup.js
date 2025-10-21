// setup.js - Automated setup script for Video Generator
const fs = require('fs');
const https = require('https');
const path = require('path');

// Configuration
const VENDOR_DIR = 'vendor';
const FILES = [
    {
        url: 'https://unpkg.com/@ffmpeg/ffmpeg@0.12.15/dist/umd/ffmpeg.min.js',
        filename: 'ffmpeg.min.js',
        description: 'FFmpeg main library'
    },
    {
        url: 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.js',
        filename: 'ffmpeg-core.js',
        description: 'FFmpeg core JavaScript'
    },
    {
        url: 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.wasm',
        filename: 'ffmpeg-core.wasm',
        description: 'FFmpeg WebAssembly binary'
    },
    {
        url: 'https://unpkg.com/@ffmpeg/core-mt@0.12.6/dist/umd/ffmpeg-core.worker.js',
        filename: 'ffmpeg-core.worker.js',
        description: 'FFmpeg worker script'
    }
];

// Utility functions
function createDirectory(dir) {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`📁 Created directory: ${dir}`);
    }
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function downloadFile(url, filepath, description) {
    return new Promise((resolve, reject) => {
        console.log(`⬇️  Downloading: ${description}`);
        console.log(`   URL: ${url}`);
        console.log(`   Save as: ${filepath}`);
        
        const file = fs.createWriteStream(filepath);
        let downloadedBytes = 0;
        
        https.get(url, (response) => {
            if (response.statusCode === 200) {
                const totalBytes = parseInt(response.headers['content-length']) || 0;
                
                response.on('data', (chunk) => {
                    downloadedBytes += chunk.length;
                    if (totalBytes > 0) {
                        const progress = (downloadedBytes / totalBytes * 100).toFixed(1);
                        process.stdout.write(`\r   Progress: ${progress}% (${formatBytes(downloadedBytes)}/${formatBytes(totalBytes)})`);
                    }
                });
                
                response.pipe(file);
                
                file.on('finish', () => {
                    file.close();
                    console.log(`\n✅ Completed: ${path.basename(filepath)} (${formatBytes(downloadedBytes)})\n`);
                    resolve({
                        filename: path.basename(filepath),
                        size: downloadedBytes,
                        success: true
                    });
                });
                
            } else if (response.statusCode === 302 || response.statusCode === 301) {
                // Handle redirects
                console.log(`   Redirected to: ${response.headers.location}`);
                downloadFile(response.headers.location, filepath, description)
                    .then(resolve)
                    .catch(reject);
            } else {
                reject(new Error(`HTTP ${response.statusCode}: ${response.statusMessage}`));
            }
        }).on('error', (err) => {
            fs.unlink(filepath, () => {}); // Clean up on error
            reject(err);
        });
        
        file.on('error', (err) => {
            fs.unlink(filepath, () => {}); // Clean up on error
            reject(err);
        });
    });
}

function checkExistingFiles() {
    console.log('🔍 Checking for existing files...\n');
    const existingFiles = [];
    const missingFiles = [];
    
    FILES.forEach(file => {
        const filepath = path.join(VENDOR_DIR, file.filename);
        if (fs.existsSync(filepath)) {
            const stats = fs.statSync(filepath);
            existingFiles.push({
                filename: file.filename,
                size: stats.size,
                description: file.description
            });
        } else {
            missingFiles.push(file);
        }
    });
    
    if (existingFiles.length > 0) {
        console.log('📋 Existing files found:');
        existingFiles.forEach(file => {
            console.log(`   ✓ ${file.filename} (${formatBytes(file.size)}) - ${file.description}`);
        });
        console.log('');
    }
    
    return { existingFiles, missingFiles };
}

function createPackageJson() {
    const packageJson = {
        "name": "video-generator",
        "version": "1.0.0",
        "description": "Browser-based video generator using FFmpeg.wasm",
        "main": "server.js",
        "scripts": {
            "start": "node server.js",
            "setup": "node setup.js",
            "dev": "node server.js"
        },
        "keywords": [
            "video",
            "generator",
            "ffmpeg",
            "wasm",
            "browser",
            "webassembly"
        ],
        "author": "Video Generator Team",
        "license": "MIT",
        "engines": {
            "node": ">=14.0.0"
        }
    };
    
    fs.writeFileSync('package.json', JSON.stringify(packageJson, null, 2));
    console.log('📦 Created package.json');
}

function createLocalApp() {
    const localAppContent = `// app-local.js - Local version with local FFmpeg files
class VideoGenerator {
    constructor() {
        this.ffmpeg = null;
        this.isFFmpegLoaded = false;
        this.imageFile = null;
        this.audioFile = null;
        this.videoBlob = null;
        this.debugMode = true;
        this.debugLog = [];
        
        this.initializeElements();
        this.setupEventListeners();
        this.checkBrowserSupport();
        this.initializeDebugSystem();
        this.loadFFmpeg();
    }
    
    initializeElements() {
        this.elements = {
            imageUploadArea: document.getElementById('imageUploadArea'),
            imageInput: document.getElementById('imageInput'),
            audioUploadArea: document.getElementById('audioUploadArea'),
            audioInput: document.getElementById('audioInput'),
            generateBtn: document.getElementById('generateBtn'),
            loadingSection: document.getElementById('loadingSection'),
            resultSection: document.getElementById('resultSection'),
            previewSection: document.getElementById('previewSection'),
            errorMessage: document.getElementById('errorMessage'),
            successMessage: document.getElementById('successMessage'),
            loadingText: document.getElementById('loadingText'),
            progressFill: document.getElementById('progressFill'),
            previewImage: document.getElementById('previewImage'),
            previewAudio: document.getElementById('previewAudio'),
            resultVideo: document.getElementById('resultVideo'),
            downloadBtn: document.getElementById('downloadBtn'),
            debugSection: document.getElementById('debugSection'),
            debugLog: document.getElementById('debugLog'),
            browserWarning: document.getElementById('browserWarning'),
            browserWarningText: document.getElementById('browserWarningText'),
            fallbackSection: document.getElementById('fallbackSection')
        };
    }
    
    setupEventListeners() {
        // Image upload
        this.elements.imageUploadArea.addEventListener('click', () => {
            this.elements.imageInput.click();
        });
        
        this.elements.imageInput.addEventListener('change', (e) => {
            this.handleFileUpload(e, 'image');
        });
        
        // Audio upload
        this.elements.audioUploadArea.addEventListener('click', () => {
            this.elements.audioInput.click();
        });
        
        this.elements.audioInput.addEventListener('change', (e) => {
            this.handleFileUpload(e, 'audio');
        });
        
        // Drag and drop for image
        this.setupDragAndDrop(this.elements.imageUploadArea, 'image');
        
        // Drag and drop for audio
        this.setupDragAndDrop(this.elements.audioUploadArea, 'audio');
        
        // Generate button
        this.elements.generateBtn.addEventListener('click', () => {
            this.generateVideo();
        });
    }
    
    setupDragAndDrop(element, type) {
        element.addEventListener('dragover', (e) => {
            e.preventDefault();
            element.classList.add('dragover');
        });
        
        element.addEventListener('dragleave', () => {
            element.classList.remove('dragover');
        });
        
        element.addEventListener('drop', (e) => {
            e.preventDefault();
            element.classList.remove('dragover');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                if (type === 'image') {
                    this.elements.imageInput.files = files;
                    this.handleFileUpload({ target: { files } }, 'image');
                } else {
                    this.elements.audioInput.files = files;
                    this.handleFileUpload({ target: { files } }, 'audio');
                }
            }
        });
    }
    
    checkBrowserSupport() {
        this.logDebug('Checking browser support...');
        
        const hasWebAssembly = typeof WebAssembly !== 'undefined';
        const hasSharedArrayBuffer = typeof SharedArrayBuffer !== 'undefined';
        const isSecureContext = window.isSecureContext;
        
        this.updateDebugStatus('wasmSupportStatus', hasWebAssembly);
        this.updateDebugStatus('sharedBufferSupportStatus', hasSharedArrayBuffer);
        
        this.logDebug(\`WebAssembly: \${hasWebAssembly}\`);
        this.logDebug(\`SharedArrayBuffer: \${hasSharedArrayBuffer}\`);
        this.logDebug(\`Secure Context: \${isSecureContext}\`);
        
        if (!hasWebAssembly || !hasSharedArrayBuffer || !isSecureContext) {
            let warningText = 'Your browser may not support FFmpeg.wasm. ';
            if (!hasWebAssembly) warningText += 'WebAssembly is not supported. ';
            if (!hasSharedArrayBuffer) warningText += 'SharedArrayBuffer is not available. ';
            if (!isSecureContext) warningText += 'Not in a secure context (HTTPS required). ';
            warningText += 'Please use Chrome/Edge or enable experimental features.';
            
            this.elements.browserWarningText.textContent = warningText;
            this.elements.browserWarning.style.display = 'block';
        }
    }
    
    initializeDebugSystem() {
        if (this.debugMode) {
            this.elements.debugSection.style.display = 'block';
            this.logDebug('Debug system initialized');
        }
    }
    
    logDebug(message) {
        const timestamp = new Date().toLocaleTimeString();
        const logEntry = \`[\${timestamp}] \${message}\`;
        this.debugLog.push(logEntry);
        
        if (this.debugMode) {
            console.log(logEntry);
            this.elements.debugLog.textContent = this.debugLog.join('\\n');
            this.elements.debugLog.scrollTop = this.elements.debugLog.scrollHeight;
        }
    }
    
    updateDebugStatus(elementId, status) {
        const element = document.getElementById(elementId);
        if (element) {
            element.className = \`status-indicator \${status ? 'status-success' : 'status-error'}\`;
        }
    }
    
    async loadFFmpeg() {
        try {
            this.logDebug('Starting FFmpeg loading process...');
            this.showLoading('Loading FFmpeg from local files...');
            
            if (!window.isSecureContext) {
                throw new Error('FFmpeg.wasm requires HTTPS or localhost for SharedArrayBuffer support');
            }
            
            // Load FFmpeg with local files
            const { createFFmpeg, fetchFile } = FFmpeg;
            this.ffmpeg = createFFmpeg({ 
                log: true,
                corePath: './vendor/ffmpeg-core.js'
            });
            
            await this.ffmpeg.load({
                coreURL: './vendor/ffmpeg-core.js',
                wasmURL: './vendor/ffmpeg-core.wasm',
                workerURL: './vendor/ffmpeg-core.worker.js'
            });
            
            this.isFFmpegLoaded = true;
            this.updateDebugStatus('ffmpegLoadStatus', true);
            this.updateDebugStatus('workerLoadStatus', true);
            this.logDebug('FFmpeg loaded successfully from local files');
            
            this.hideLoading();
            this.showSuccessMessage('FFmpeg loaded successfully! Ready to generate videos.');
            
        } catch (error) {
            this.logDebug(\`FFmpeg loading failed: \${error.message}\`);
            this.updateDebugStatus('ffmpegLoadStatus', false);
            this.showErrorMessage(\`FFmpeg loading failed: \${error.message}\`);
            this.hideLoading();
        }
    }
    
    handleFileUpload(event, type) {
        const file = event.target.files[0];
        if (!file) return;
        
        this.logDebug(\`File uploaded: \${file.name} (\${this.formatFileSize(file.size)})\`);
        
        if (type === 'image') {
            this.imageFile = file;
            this.displayFileInfo(file, 'image');
            this.showImagePreview(file);
        } else {
            this.audioFile = file;
            this.displayFileInfo(file, 'audio');
            this.showAudioPreview(file);
        }
        
        this.updateGenerateButton();
    }
    
    displayFileInfo(file, type) {
        const fileInfoElement = type === 'image' ? 
            document.getElementById('imageFileInfo') : 
            document.getElementById('audioFileInfo');
        
        const fileNameElement = type === 'image' ? 
            document.getElementById('imageFileName') : 
            document.getElementById('audioFileName');
        
        const fileSizeElement = type === 'image' ? 
            document.getElementById('imageFileSize') : 
            document.getElementById('audioFileSize');
        
        fileInfoElement.style.display = 'block';
        fileNameElement.textContent = file.name;
        fileSizeElement.textContent = this.formatFileSize(file.size);
    }
    
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
    
    showImagePreview(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            this.elements.previewImage.src = e.target.result;
            this.elements.previewSection.style.display = 'block';
            this.logDebug('Image preview loaded');
        };
        reader.readAsDataURL(file);
    }
    
    showAudioPreview(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            this.elements.previewAudio.src = e.target.result;
            this.logDebug('Audio preview loaded');
        };
        reader.readAsDataURL(file);
    }
    
    updateGenerateButton() {
        const canGenerate = this.imageFile && this.audioFile && this.isFFmpegLoaded;
        this.elements.generateBtn.disabled = !canGenerate;
        this.logDebug(\`Generate button state: \${canGenerate ? 'enabled' : 'disabled'}\`);
    }
    
    async generateVideo() {
        if (!this.imageFile || !this.audioFile || !this.isFFmpegLoaded) {
            const message = 'Please upload both image and audio files, and wait for FFmpeg to load.';
            this.showErrorMessage(message);
            this.logDebug(message);
            return;
        }
        
        try {
            this.showLoading('Processing video...');
            this.hideMessages();
            this.logDebug('Starting video generation...');
            
            // Write files to FFmpeg virtual filesystem
            this.logDebug('Writing input files to FFmpeg filesystem...');
            
            await this.ffmpeg.FS('writeFile', 'input.jpg', await this.fetchFile(this.imageFile));
            await this.ffmpeg.FS('writeFile', 'input.mp3', await this.fetchFile(this.audioFile));
            
            this.updateProgress(25);
            this.logDebug('Input files written successfully');
            
            // Generate video using FFmpeg
            this.logDebug('Executing FFmpeg command...');
            
            await this.ffmpeg.run(
                '-loop', '1',
                '-i', 'input.jpg',
                '-i', 'input.mp3',
                '-c:v', 'libx264',
                '-tune', 'stillimage',
                '-c:a', 'aac',
                '-b:a', '192k',
                '-pix_fmt', 'yuv420p',
                '-shortest',
                '-movflags', '+faststart',
                'output.mp4'
            );
            
            this.updateProgress(75);
            this.logDebug('FFmpeg command executed successfully');
            
            // Read the generated video
            this.logDebug('Reading generated video file...');
            const data = this.ffmpeg.FS('readFile', 'output.mp4');
            
            // Clean up FFmpeg filesystem
            this.logDebug('Cleaning up temporary files...');
            try {
                this.ffmpeg.FS('unlink', 'input.jpg');
                this.ffmpeg.FS('unlink', 'input.mp3');
                this.ffmpeg.FS('unlink', 'output.mp4');
            } catch (cleanupError) {
                this.logDebug(\`Cleanup warning: \${cleanupError.message}\`);
            }
            
            this.updateProgress(100);
            
            // Create blob and URL for download
            this.videoBlob = new Blob([data.buffer], { type: 'video/mp4' });
            const videoUrl = URL.createObjectURL(this.videoBlob);
            
            // Show result
            this.showResult(videoUrl);
            this.logDebug('Video generation completed successfully');
            
        } catch (error) {
            this.logDebug(\`Video generation failed: \${error.message}\`);
            this.logDebug(\`Error stack: \${error.stack}\`);
            
            this.showErrorMessage(\`Video generation failed: \${error.message}\`);
            this.hideLoading();
        }
    }
    
    async fetchFile(file) {
        return new Uint8Array(await file.arrayBuffer());
    }
    
    showLoading(message) {
        this.elements.loadingSection.style.display = 'block';
        this.elements.loadingText.textContent = message;
        this.elements.generateBtn.disabled = true;
        this.elements.progressFill.style.width = '0%';
    }
    
    hideLoading() {
        this.elements.loadingSection.style.display = 'none';
        this.elements.generateBtn.disabled = false;
        this.updateProgress(0);
    }
    
    updateProgress(percentage) {
        this.elements.progressFill.style.width = percentage + '%';
    }
    
    showResult(videoUrl) {
        this.hideLoading();
        this.elements.resultVideo.src = videoUrl;
        this.elements.downloadBtn.href = videoUrl;
        this.elements.downloadBtn.download = \`video-\${Date.now()}.mp4\`;
        this.elements.resultSection.style.display = 'block';
        this.showSuccessMessage('Video generated successfully! 🎉');
    }
    
    showErrorMessage(message) {
        this.elements.errorMessage.textContent = message;
        this.elements.errorMessage.style.display = 'block';
        this.elements.successMessage.style.display = 'none';
    }
    
    showSuccessMessage(message) {
        this.elements.successMessage.textContent = message;
        this.elements.successMessage.style.display = 'block';
        this.elements.errorMessage.style.display = 'none';
    }
    
    hideMessages() {
        this.elements.errorMessage.style.display = 'none';
        this.elements.successMessage.style.display = 'none';
    }
}

// Global functions
window.resetApp = function() {
    location.reload();
};

window.toggleDebugLog = function() {
    const debugSection = document.getElementById('debugSection');
    const isVisible = debugSection.style.display !== 'none';
    debugSection.style.display = isVisible ? 'none' : 'block';
};

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new VideoGenerator();
});`;
    
    fs.writeFileSync('app-local.js', localAppContent);
    console.log('📄 Created app-local.js with local FFmpeg references');
}

function updateIndexHtml() {
    // Update index.html to use local app.js and FFmpeg files
    let indexContent = fs.readFileSync('index.html', 'utf8');
    
    // Update script reference to use local app
    indexContent = indexContent.replace(
        '<script type="module" src="app.js"></script>',
        '<script src="vendor/ffmpeg.min.js"></script>\n    <script src="app-local.js"></script>'
    );
    
    fs.writeFileSync('index.html', indexContent);
    console.log('📝 Updated index.html to use local FFmpeg files');
}

// Main setup function
async function setup() {
    console.log('🚀 Video Generator Setup\n');
    console.log('========================\n');
    
    try {
        // Check for existing files
        const { existingFiles, missingFiles } = checkExistingFiles();
        
        if (missingFiles.length === 0) {
            console.log('✅ All files already exist!');
        } else {
            console.log(\`📥 Need to download \${missingFiles.length} file(s):\`);
            missingFiles.forEach(file => {
                console.log(\`   - \${file.filename} (\${file.description})\`);
            });
            console.log('');
            
            // Create vendor directory
            createDirectory(VENDOR_DIR);
            
            // Download missing files
            let downloadedCount = 0;
            let totalSize = 0;
            
            for (const file of missingFiles) {
                const filepath = path.join(VENDOR_DIR, file.filename);
                
                try {
                    const result = await downloadFile(file.url, filepath, file.description);
                    downloadedCount++;
                    totalSize += result.size;
                } catch (error) {
                    console.error(\`❌ Failed to download \${file.filename}: \${error.message}\`);
                    throw error;
                }
            }
            
            console.log(\`\n✅ Successfully downloaded \${downloadedCount} file(s) (\${formatBytes(totalSize)})\`);
        }
        
        // Create additional files
        console.log('\\n📋 Creating additional files...');
        createPackageJson();
        createLocalApp();
        
        console.log('\\n🎉 Setup complete!');
        console.log('\\nNext steps:');
        console.log('1. Start the server: node server.js');
        console.log('2. Open browser: http://localhost:3000');
        console.log('3. Upload image and audio files to generate video!');
        console.log('\\n💡 Tips:');
        console.log('- Use Chrome or Edge for best performance');
        console.log('- Start with small files (< 1MB) for testing');
        console.log('- Check the debug section for detailed information');
        
    } catch (error) {
        console.error('\\n❌ Setup failed:', error.message);
        console.log('\\nPlease try:');
        console.log('1. Check your internet connection');
        console.log('2. Ensure you have write permissions');
        console.log('3. Try manual download method from SETUP.md');
        process.exit(1);
    }
}

// Run setup
setup();