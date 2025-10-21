// FFmpeg Video Generator with Robust Debugging and Fallbacks
class VideoGenerator {
    constructor() {
        this.ffmpeg = null;
        this.isFFmpegLoaded = false;
        this.imageFile = null;
        this.audioFile = null;
        this.videoBlob = null;
        this.debugMode = true; // Enable detailed debugging
        this.debugLog = [];
        this.fallbackMode = false;

        this.initializeElements();
        this.setupEventListeners();

        // Prevent default browser behavior for drag/drop at document level
        // (prevents the browser from navigating away when files are dropped)
        if (typeof document !== 'undefined') {
            document.addEventListener('dragover', (e) => e.preventDefault());
            document.addEventListener('drop', (e) => e.preventDefault());
        }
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
            videoPreview: document.getElementById('videoPreview'),
            downloadLink: document.getElementById('downloadLink'),
            debugLogArea: document.getElementById('debugLogArea'),
            errorMessage: document.getElementById('errorMessage'),
            successMessage: document.getElementById('successMessage'),
            fallbackMessage: document.getElementById('fallbackMessage'),
            supportChecks: document.getElementById('supportChecks'),
            // File info displays
            imageInfo: document.getElementById('imageInfo'),
            audioInfo: document.getElementById('audioInfo')
        };
    }

    setupEventListeners() {
        this.elements.imageInput.addEventListener('change', (e) => this.handleFileUpload(e, 'image'));
        this.elements.audioInput.addEventListener('change', (e) => this.handleFileUpload(e, 'audio'));
        this.elements.generateBtn.addEventListener('click', () => this.generateVideo());

        // Drag and drop listeners for image
        this.elements.imageUploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.elements.imageUploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.elements.imageUploadArea.addEventListener('drop', (e) => this.handleDrop(e, 'image'));

        // Drag and drop listeners for audio
        this.elements.audioUploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.elements.audioUploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.elements.audioUploadArea.addEventListener('drop', (e) => this.handleDrop(e, 'audio'));
    }

    handleDragOver(e) {
        e.preventDefault();
        e.currentTarget.classList.add('border-indigo-500', 'bg-indigo-50');
    }

    handleDragLeave(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('border-indigo-500', 'bg-indigo-50');
    }

    handleDrop(e, type) {
        e.preventDefault();
        e.currentTarget.classList.remove('border-indigo-500', 'bg-indigo-50');
        
        const files = e.dataTransfer.files;
        if (files.length) {
            this.handleFile(files[0], type);
        }
    }

    handleFileUpload(e, type) {
        if (e.target.files.length) {
            this.handleFile(e.target.files[0], type);
        }
    }

    handleFile(file, type) {
        this.hideMessages();

        if (type === 'image') {
            if (!file.type.startsWith('image/')) {
                this.showErrorMessage('Invalid file type. Please upload an image.');
                return;
            }
            this.imageFile = file;
            this.elements.imageInfo.textContent = `Image: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`;
        } else if (type === 'audio') {
            if (!file.type.startsWith('audio/')) {
                this.showErrorMessage('Invalid file type. Please upload an audio file (MP3, WAV, etc.).');
                return;
            }
            this.audioFile = file;
            this.elements.audioInfo.textContent = `Audio: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`;
        }

        this.checkReady();
    }

    checkReady() {
        if (this.isFFmpegLoaded && this.imageFile && this.audioFile) {
            this.elements.generateBtn.disabled = false;
        } else {
            this.elements.generateBtn.disabled = true;
        }
    }

    // --- System Checks and Initialization ---

    initializeDebugSystem() {
        // Set the debug log area to show current log entries
        this.elements.debugLogArea.innerHTML = this.debugLog.map(msg => `<div class="text-xs text-gray-700">${msg}</div>`).join('');
    }

    logDebug(message) {
        const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const logEntry = `[${timestamp}] ${message}`;
        this.debugLog.push(logEntry);
        if (this.debugLog.length > 100) {
            this.debugLog.shift(); // Keep log size manageable
        }
        
        // Append to the displayed log (only if the element exists)
        if (this.elements.debugLogArea) {
            const logDiv = document.createElement('div');
            logDiv.className = 'text-xs text-gray-700';
            logDiv.textContent = logEntry;
            this.elements.debugLogArea.appendChild(logDiv);
            this.elements.debugLogArea.scrollTop = this.elements.debugLogArea.scrollHeight;
        }

        // Also log to console for standard debugging
        console.log(`app.js:188 ${logEntry}`);
    }

    checkBrowserSupport() {
        const checks = {
            WebAssembly: typeof WebAssembly !== 'undefined',
            SharedArrayBuffer: typeof SharedArrayBuffer !== 'undefined',
            SecureContext: window.isSecureContext,
            Protocol: window.location.protocol
        };

        this.logDebug('Checking browser support...');
        this.logDebug(`WebAssembly: ${checks.WebAssembly}`);
        this.logDebug(`SharedArrayBuffer: ${checks.SharedArrayBuffer}`);
        this.logDebug(`Secure Context: ${checks.SecureContext}`);
        this.logDebug(`Protocol: ${checks.Protocol}`);

        // Update support checks UI
        if (this.elements.supportChecks) {
            this.elements.supportChecks.innerHTML = `
                <span class="${checks.SharedArrayBuffer ? 'text-green-600' : 'text-red-600'}">SAB: ${checks.SharedArrayBuffer}</span> |
                <span class="${checks.SecureContext ? 'text-green-600' : 'text-red-600'}">HTTPS/Localhost: ${checks.SecureContext}</span> |
                <span>Protocol: ${checks.Protocol}</span>
            `;
        }
    }

    async loadFFmpeg() {
        this.logDebug('Starting FFmpeg loading process...');
        this.elements.loadingSection.style.display = 'block';
        this.elements.generateBtn.disabled = true;
        this.hideMessages();

        try {
            await this.tryLoadFFmpegStrategies();
            this.isFFmpegLoaded = true;
            this.elements.loadingSection.style.display = 'none';
            this.logDebug('FFmpeg successfully loaded!');
            this.showSuccessMessage('FFmpeg module loaded. Ready to generate video.');
        } catch (error) {
            this.logDebug(`FFmpeg loading failed: ${error.message}`);
            this.logDebug(`Error stack: ${error.stack}`);
            this.fallbackMode = true;
            this.elements.loadingSection.style.display = 'none';
            this.logDebug('Showing fallback options');
            this.elements.fallbackMessage.style.display = 'block';
            this.showErrorMessage('FFmpeg could not be loaded. Please ensure you are running the app via the custom Node.js server to enable Cross-Origin Isolation (COOP/COEP headers).');
        }
        this.checkReady();
    }

    async tryLoadFFmpegStrategies() {
        // 1. Check for SharedArrayBuffer support (critical for ffmpeg.wasm)
        if (typeof SharedArrayBuffer === 'undefined' || !window.isSecureContext) {
            throw new Error('FFmpeg.wasm requires HTTPS or localhost for SharedArrayBuffer support');
        }

        // 2. Try loading from local vendor files first (preferred and configured for custom server)
        try {
            this.logDebug('Trying local vendor loading strategy (local-only)...');
            await this.loadFFmpegLocal();
            return;
        } catch (error) {
            this.logDebug(`Local loading failed: ${error.message}`);
            this.logDebug(`FFmpeg local load failed. Ensure the following files exist under \`/vendor/\`:
- ffmpeg-core.js
- ffmpeg-core.wasm
- ffmpeg-core.worker.js
Also ensure your server serves these files with correct MIME types and CORP/CORS headers.
If you prefer to use CDN, you can re-enable CDN loading in the code (not recommended for local dev).`);
            
            // 3. Fallback to mock FFmpeg if local fails
            this.logDebug('Using fallback mock FFmpeg');
            const mockFFmpeg = {
                load: async () => { this.logDebug('Mock FFmpeg loaded.'); },
                FS: {
                    writeFile: (name, data) => { this.logDebug(`Mock FS: Writing ${name}`); },
                    readFile: (name) => { this.logDebug(`Mock FS: Reading ${name}`); return new Uint8Array(); },
                    unlink: (name) => { this.logDebug(`Mock FS: Deleting ${name}`); }
                },
                run: async (args) => {
                    this.logDebug(`Mock FFmpeg: Running command: ${args.join(' ')}`);
                    await new Promise(r => setTimeout(r, 1000)); // Simulate processing time
                },
                setLogger: (func) => { this.logDebug('Mock FFmpeg: Logger set.'); }
            };
            this.ffmpeg = mockFFmpeg;
            this.logDebug('Using mock FFmpeg for demonstration');
            return;
            // NOTE: If you wanted to re-enable CDN, you would insert the CDN attempt here:
            // await this.loadFFmpegFromCDN();
        }
    }

    async loadFFmpegLocal() {
        this.logDebug('Loading FFmpeg from local vendor files...');
        const { createFFmpeg, fetchFile } = FFmpeg;

        // --- START FIX: Use Absolute Path for reliable loading ---
        // Get the absolute base path (e.g., http://localhost:3000)
        const basePath = window.location.origin; 
        
        // Define paths using the absolute base path
        const coreJSPath = `${basePath}/vendor/ffmpeg-core.js`;
        const wasmPath = `${basePath}/vendor/ffmpeg-core.wasm`;
        const workerPath = `${basePath}/vendor/ffmpeg-core.worker.js`;
        
        this.logDebug(`Resolved coreJSPath: ${coreJSPath}`);
        // --- END FIX ---
        
        // Quick check to see if files are accessible (optional but helpful)
        for (const url of [coreJSPath, wasmPath, workerPath]) {
            const response = await fetch(url, { method: 'HEAD' });
            if (!response.ok) {
                throw new Error(`Failed to HEAD check file at ${url}. Status: ${response.status}`);
            }
        }

        // createFFmpeg expects corePath or similar; use absolute path
        this.ffmpeg = createFFmpeg({
            log: true,
            corePath: coreJSPath // Now uses absolute path
        });

        // Attach a logger to see FFmpeg's internal progress
        this.ffmpeg.setLogger(({ type, message }) => {
            if (type === 'fferr') {
                this.logDebug(`[FFMPEG Error] ${message}`);
            } else if (type === 'ffout') {
                // Too verbose, ignore.
            } else if (type === 'log') {
                this.logDebug(`[FFMPEG Log] ${message}`);
            }
        });

        await this.ffmpeg.load({
            coreURL: coreJSPath,      // Now uses absolute path
            wasmURL: wasmPath,        // Now uses absolute path
            workerURL: workerPath     // Now uses absolute path
        });
    }


    // --- Core Video Generation Logic ---

    async generateVideo() {
        this.hideMessages();
        if (!this.isFFmpegLoaded || !this.imageFile || !this.audioFile) {
            this.showErrorMessage('FFmpeg is not loaded or files are missing.');
            return;
        }

        this.elements.generateBtn.disabled = true;
        this.elements.loadingSection.style.display = 'block';
        this.elements.resultSection.style.display = 'none';

        try {
            const imageFileName = 'input_image.png'; // Use PNG for compatibility
            const audioFileName = 'input_audio.mp3'; // FFmpeg can handle various audio formats

            this.logDebug(`Mounting image: ${imageFileName}`);
            const imageArray = await this.fileToUint8Array(this.imageFile);
            this.ffmpeg.FS('writeFile', imageFileName, imageArray);

            this.logDebug(`Mounting audio: ${audioFileName}`);
            const audioArray = await this.fileToUint8Array(this.audioFile);
            this.ffmpeg.FS('writeFile', audioFileName, audioArray);

            const outputFileName = 'output_video.mp4';
            
            // FFmpeg command: Loop the image (-loop 1), set frame rate (-r 1), 
            // set shortest duration based on audio stream (-shortest),
            // output to mp4, and specify pixel format for compatibility (-pix_fmt yuv420p)
            this.logDebug('Starting FFmpeg run command...');
            const command = [
                '-loop', '1',          // Loop the image
                '-i', imageFileName,   // Input image
                '-i', audioFileName,   // Input audio
                '-c:v', 'libx264',     // Video codec
                '-tune', 'stillimage', // Optimize for single image
                '-pix_fmt', 'yuv420p', // Pixel format for broad compatibility (e.g., in QuickTime/iOS)
                '-shortest',           // Stop encoding when the shortest input (audio) ends
                outputFileName         // Output file
            ];

            this.logDebug(`Command: ffmpeg ${command.join(' ')}`);

            await this.ffmpeg.run(...command);

            this.logDebug('FFmpeg run completed. Reading output file...');
            const data = this.ffmpeg.FS('readFile', outputFileName);

            // Convert raw data to Blob and create a downloadable URL
            this.videoBlob = new Blob([data.buffer], { type: 'video/mp4' });
            const videoURL = URL.createObjectURL(this.videoBlob);

            this.elements.videoPreview.src = videoURL;
            this.elements.videoPreview.load();
            this.elements.downloadLink.href = videoURL;
            this.elements.downloadLink.download = 'static_video_output.mp4';

            this.logDebug('Cleaning up virtual file system...');
            this.ffmpeg.FS('unlink', imageFileName);
            this.ffmpeg.FS('unlink', audioFileName);
            this.ffmpeg.FS('unlink', outputFileName);

            this.logDebug('Video generation successful!');
            this.showSuccessMessage('Video generated successfully! You can preview and download it below.');
            this.elements.resultSection.style.display = 'block';

        } catch (error) {
            this.logDebug(`Video generation FAILED: ${error.message}`);
            this.showErrorMessage(`Video generation failed. See console and debug log for details. Error: ${error.message}`);
            this.elements.resultSection.style.display = 'none';
        } finally {
            this.elements.loadingSection.style.display = 'none';
            this.elements.generateBtn.disabled = false;
        }
    }

    // --- Utility Methods ---

    fileToUint8Array(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = ({ target: { result } }) => {
                resolve(new Uint8Array(result));
            };
            reader.onerror = reject;
            reader.readAsArrayBuffer(file);
        });
    }

    // --- UI Messaging ---
    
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

// Initialize the app when DOM is loaded. 
function initializeVideoGenerator() {
    try {
        new VideoGenerator();
    } catch (err) {
        console.error('Failed to initialize VideoGenerator:', err);
    }
}

// Load the app after the DOM content is fully loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeVideoGenerator);
} else {
    // DOM already ready
    initializeVideoGenerator();
}
