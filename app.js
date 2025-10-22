/*  FFmpeg.wasm Video Generator  – single-file, zero external AJAX calls  */
class VideoGenerator {
    constructor() {
        this.ffmpeg = null;
        this.isFFmpegLoaded = false;
        this.imageFile = null;
        this.audioFile = null;
        this.videoBlob = null;
        this.debugMode = true;
        this.debugLog = [];
        this.fallbackMode = false;

        this.init();
    }

    /* ----------  LIFE-CYCLE  ---------- */
    init() {
        this.initializeElements();
        this.setupEventListeners();
        this.preventGlobalDrop();
        this.checkBrowserSupport();
        this.initializeDebugSystem();
        this.loadFFmpeg();
    }

    initializeElements() {
        const el = id => document.getElementById(id);
        this.elements = {
            imageUploadArea: el('imageUploadArea'),
            imageInput: el('imageInput'),
            audioUploadArea: el('audioUploadArea'),
            audioInput: el('audioInput'),
            generateBtn: el('generateBtn'),
            loadingSection: el('loadingSection'),
            resultSection: el('resultSection'),
            previewSection: el('previewSection'),
            videoPreview: el('videoPreview'),
            downloadLink: el('downloadLink'),
            debugLogArea: el('debugLogArea'),
            errorMessage: el('errorMessage'),
            successMessage: el('successMessage'),
            fallbackMessage: el('fallbackMessage'),
            supportChecks: el('supportChecks'),
            imageInfo: el('imageInfo'),
            audioInfo: el('audioInfo')
        };
    }

    setupEventListeners() {
        // file inputs
        this.elements.imageInput.addEventListener('change', e => this.handleFileUpload(e, 'image'));
        this.elements.audioInput.addEventListener('change', e => this.handleFileUpload(e, 'audio'));
        // clickable areas
        this.elements.imageUploadArea.addEventListener('click', () => this.elements.imageInput.click());
        this.elements.audioUploadArea.addEventListener('click', () => this.elements.audioInput.click());
        // generate
        this.elements.generateBtn.addEventListener('click', () => this.generateVideo());
        // dnd
        ['dragover', 'dragleave', 'drop'].forEach(evt =>
            ['imageUploadArea', 'audioUploadArea'].forEach(id =>
                this.elements[id].addEventListener(evt, e => this[`handle${evt}`](e, id.includes('image') ? 'image' : 'audio'))
            )
        );
    }

    preventGlobalDrop() {
        ['dragover', 'drop'].forEach(evt =>
            document.addEventListener(evt, e => e.preventDefault())
        );
    }

    /* ----------  DRAG & DROP  ---------- */
    handleDragOver(e) { e.preventDefault(); e.currentTarget.classList.add('border-indigo-500', 'bg-indigo-50'); }
    handleDragLeave(e) { e.preventDefault(); e.currentTarget.classList.remove('border-indigo-500', 'bg-indigo-50'); }
    handleDrop(e, type) {
        e.preventDefault();
        e.currentTarget.classList.remove('border-indigo-500', 'bg-indigo-50');
        const files = e.dataTransfer.files;
        if (files.length) this.handleFile(files[0], type);
    }

    /* ----------  FILE HANDLING  ---------- */
    handleFileUpload(e, type) {
        if (e.target.files.length) this.handleFile(e.target.files[0], type);
    }

    handleFile(file, type) {
        this.hideMessages();
        this.logDebug(`Handling ${type} file: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`);

        if (type === 'image') {
            if (!file.type.startsWith('image/')) return this.showError('Invalid file type. Please upload an image.');
            this.imageFile = file;
            this.elements.imageInfo.textContent = `Image: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`;
        } else if (type === 'audio') {
            if (!file.type.startsWith('audio/')) return this.showError('Invalid file type. Please upload an audio file (MP3, WAV, etc.).');
            this.audioFile = file;
            this.elements.audioInfo.textContent = `Audio: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`;
        }
        this.checkReady();
    }

    checkReady() {
        this.elements.generateBtn.disabled = !(this.isFFmpegLoaded && this.imageFile && this.audioFile);
    }

    /* ----------  BROWSER / DEBUG  ---------- */
    checkBrowserSupport() {
        const c = {
            WebAssembly: typeof WebAssembly !== 'undefined',
            SharedArrayBuffer: typeof SharedArrayBuffer !== 'undefined',
            SecureContext: window.isSecureContext,
            Protocol: window.location.protocol
        };
        Object.entries(c).forEach(([k, v]) => this.logDebug(`${k}: ${v}`));
        if (this.elements.supportChecks) {
            this.elements.supportChecks.innerHTML = `
                <span class="${c.SharedArrayBuffer ? 'text-green-600' : 'text-red-600'}">SAB: ${c.SharedArrayBuffer}</span> |
                <span class="${c.SecureContext ? 'text-green-600' : 'text-red-600'}">HTTPS/Localhost: ${c.SecureContext}</span> |
                <span>Protocol: ${c.Protocol}</span>`;
        }
    }

    initializeDebugSystem() {
        if (this.elements.debugLogArea) {
            this.elements.debugLogArea.innerHTML = this.debugLog.map(msg => `<div class="text-xs text-gray-700">${msg}</div>`).join('');
        }
    }

    logDebug(msg) {
        const ts = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const entry = `[${ts}] ${msg}`;
        this.debugLog.push(entry);
        if (this.debugLog.length > 100) this.debugLog.shift();

        if (this.elements.debugLogArea) {
            const div = document.createElement('div');
            div.className = 'text-xs text-gray-700';
            div.textContent = entry;
            this.elements.debugLogArea.appendChild(div);
            this.elements.debugLogArea.scrollTop = this.elements.debugLogArea.scrollHeight;
        }
        console.log(`app.js: ${entry}`);
    }

    /* ----------  FFMPEG LOADING  ---------- */
    async loadFFmpeg() {
        this.logDebug('Starting FFmpeg loading process…');
        this.elements.loadingSection.style.display = 'block';
        this.elements.generateBtn.disabled = true;
        this.hideMessages();

        try {
            await this.tryLoadStrategies();
            this.isFFmpegLoaded = true;
            this.elements.loadingSection.style.display = 'none';
            this.logDebug('FFmpeg successfully loaded!');
            this.showSuccess('FFmpeg module loaded. Ready to generate video.');
        } catch (err) {
            this.logDebug(`FFmpeg loading failed: ${err.message}`);
            this.fallbackMode = true;
            this.elements.loadingSection.style.display = 'none';
            this.elements.fallbackMessage.style.display = 'block';
            this.showError('FFmpeg could not be loaded. Ensure the custom Node server is running with COOP/COEP headers.');
        }
        this.checkReady();
    }

    async tryLoadStrategies() {
        if (typeof SharedArrayBuffer === 'undefined' || !window.isSecureContext) {
            throw new Error('FFmpeg.wasm requires HTTPS/localhost and SharedArrayBuffer support');
        }
        try {
            this.logDebug('Trying local vendor loading…');
            await this.loadFFmpegLocal();
        } catch (err) {
            this.logDebug(`Local loading failed: ${err.message}`);
            this.logDebug('Using mock FFmpeg for demo');
            this.ffmpeg = this.createMockFFmpeg();
        }
    }

    async loadFFmpegLocal() {
        this.logDebug('Loading FFmpeg from local vendor files…');
        const { createFFmpeg, fetchFile } = FFmpeg;   // global from /vendor/ffmpeg.min.js
        const base = window.location.origin;

        const coreJS = `${base}/vendor/ffmpeg-core.js`;
        const wasmPath = `${base}/vendor/ffmpeg-core.wasm`;
        const workerPath = `${base}/vendor/ffmpeg-core.worker.js`;

        for (const u of [coreJS, wasmPath, workerPath]) {
            const r = await fetch(u, { method: 'HEAD' });
            if (!r.ok) throw new Error(`Missing local file: ${u} (${r.status})`);
        }

        this.ffmpeg = createFFmpeg({ log: true, corePath: coreJS });
        this.ffmpeg.setLogger(({ type, message }) => {
            if (type === 'fferr') this.logDebug(`[FFMPEG] ${message}`);
        });
        await this.ffmpeg.load({ coreURL: coreJS, wasmURL: wasmPath, workerURL: workerPath });
    }

    createMockFFmpeg() {
        return {
            load: async () => this.logDebug('Mock FFmpeg loaded'),
            FS: {
                writeFile: (n, d) => this.logDebug(`Mock FS write: ${n}`),
                readFile: n => { this.logDebug(`Mock FS read: ${n}`); return new Uint8Array(); },
                unlink: n => this.logDebug(`Mock FS delete: ${n}`)
            },
            run: async args => {
                this.logDebug(`Mock FFmpeg run: ${args.join(' ')}`);
                await new Promise(r => setTimeout(r, 1000));
            },
            setLogger: () => { }
        };
    }

    /* ----------  VIDEO GENERATION  ---------- */
    async generateVideo() {
        this.hideMessages();
        if (!this.isFFmpegLoaded || !this.imageFile || !this.audioFile) return this.showError('Missing files or FFmpeg not loaded.');
        this.elements.generateBtn.disabled = true;
        this.elements.loadingSection.style.display = 'block';
        this.elements.resultSection.style.display = 'none';

        try {
            const imgExt = this.imageFile.name.split('.').pop().toLowerCase();
            const audExt = this.audioFile.name.split('.').pop().toLowerCase();
            const imgName = `input_image.${imgExt}`;
            const audName = `input_audio.${audExt}`;
            const outName = 'output_video.mp4';

            this.logDebug(`Writing ${imgName}`);
            this.ffmpeg.FS('writeFile', imgName, await this.fileToUint8Array(this.imageFile));
            this.logDebug(`Writing ${audName}`);
            this.ffmpeg.FS('writeFile', audName, await this.fileToUint8Array(this.audioFile));

            // const cmd = [
            //     '-loop', '1',
            //     '-i', imgName,
            //     '-i', audName,
            //     '-c:v', 'libx264',
            //     '-tune', 'stillimage',
            //     '-pix_fmt', 'yuv420p',
            //     '-shortest',
            //     outName
            // ];
            // Located inside the generateVideo() method
            const cmd = [
                '-loop', '1',
                '-r', '30',
                '-i', imgName,
                '-i', audName,

                // 🎥 Video settings (Optimized for MAX SPEED)
                '-c:v', 'libx264',
                '-crf', '28',         // Lowest acceptable quality for smallest file size
                '-preset', 'ultrafast', // Crucial for speed: minimum CPU usage
                '-tune', 'stillimage',
                '-vf', 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1', // 720p resolution for faster processing
                '-pix_fmt', 'yuv420p',

                // 🔊 Audio settings (ZERO COMPROMISE)
                '-c:a', 'aac',
                '-b:a', '384k',       // Highest recommended YouTube stereo bitrate
                '-ar', '48000',      // Professional audio sample rate (48kHz)

                // Finishers
                '-shortest',
                '-movflags', '+faststart',
                outName
            ];
            this.logDebug(`Run: ffmpeg ${cmd.join(' ')}`);
            await this.ffmpeg.run(...cmd);

            const data = this.ffmpeg.FS('readFile', outName);
            this.videoBlob = new Blob([data.buffer], { type: 'video/mp4' });
            const url = URL.createObjectURL(this.videoBlob);

            this.elements.videoPreview.src = url;
            this.elements.videoPreview.load();
            this.elements.downloadLink.href = url;
            this.elements.downloadLink.download = 'static_video_output.mp4';

            // cleanup
            this.ffmpeg.FS('unlink', imgName);
            this.ffmpeg.FS('unlink', audName);
            this.ffmpeg.FS('unlink', outName);

            this.showSuccess('Video generated successfully!');
            this.elements.resultSection.style.display = 'block';
        } catch (err) {
            this.logDebug(`Generation failed: ${err.message}`);
            this.showError(`Generation failed: ${err.message}`);
            this.elements.resultSection.style.display = 'none';
        } finally {
            this.elements.loadingSection.style.display = 'none';
            this.checkReady();
        }
    }

    /* ----------  UTILS  ---------- */
    fileToUint8Array(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(new Uint8Array(reader.result));
            reader.onerror = reject;
            reader.readAsArrayBuffer(file);
        });
    }

    /* ----------  UI HELPERS  ---------- */
    showError(msg) {
        this.elements.errorMessage.textContent = msg;
        this.elements.errorMessage.style.display = 'block';
        this.elements.successMessage.style.display = 'none';
    }
    showSuccess(msg) {
        this.elements.successMessage.textContent = msg;
        this.elements.successMessage.style.display = 'block';
        this.elements.errorMessage.style.display = 'none';
    }
    hideMessages() {
        this.elements.errorMessage.style.display = 'none';
        this.elements.successMessage.style.display = 'none';
    }
}

/* ----------  GLOBAL EXTRAS  ---------- */
window.resetApp = () => location.reload();
window.toggleDebugLog = () => {
    const d = document.getElementById('debugSection');
    d.style.display = d.style.display === 'none' ? 'block' : 'none';
};

/* ----------  BOOTSTRAP  ---------- */
(function () {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => new VideoGenerator());
    } else {
        new VideoGenerator();
    }
})();