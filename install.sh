#!/bin/bash

# Video Generator Local Installation Script
# This script sets up the video generator with all required dependencies

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Print colored output
print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# Check if Node.js is installed
check_node() {
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version)
        print_success "Node.js found: $NODE_VERSION"
        return 0
    else
        print_error "Node.js is not installed!"
        print_info "Please install Node.js from: https://nodejs.org/"
        exit 1
    fi
}

# Check if curl is installed
check_curl() {
    if command -v curl &> /dev/null; then
        print_success "curl is available"
        return 0
    else
        print_error "curl is not installed!"
        print_info "Please install curl to download FFmpeg files"
        exit 1
    fi
}

# Create vendor directory
create_vendor_dir() {
    if [ ! -d "vendor" ]; then
        mkdir -p vendor
        print_success "Created vendor directory"
    else
        print_info "Vendor directory already exists"
    fi
}

# Download FFmpeg files
download_ffmpeg_files() {
    print_info "Downloading FFmpeg.wasm files..."
    
    # FFmpeg files to download
    declare -a files=(
        "https://unpkg.com/@ffmpeg/ffmpeg@0.12.15/dist/umd/ffmpeg.min.js|ffmpeg.min.js|FFmpeg main library"
        "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.js|ffmpeg-core.js|FFmpeg core JavaScript"
        "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.wasm|ffmpeg-core.wasm|FFmpeg WebAssembly binary"
        "https://unpkg.com/@ffmpeg/core-mt@0.12.6/dist/umd/ffmpeg-core.worker.js|ffmpeg-core.worker.js|FFmpeg worker script"
    )
    
    downloaded_count=0
    total_size=0
    
    for file in "${files[@]}"; do
        IFS='|' read -r url filename description <<< "$file"
        filepath="vendor/$filename"
        
        if [ -f "$filepath" ]; then
            print_info "Skipping $filename (already exists)"
            continue
        fi
        
        print_info "Downloading: $description"
        print_info "URL: $url"
        
        if curl -L -o "$filepath" "$url"; then
            file_size=$(stat -c%s "$filepath" 2>/dev/null || stat -f%z "$filepath" 2>/dev/null || echo "0")
            total_size=$((total_size + file_size))
            downloaded_count=$((downloaded_count + 1))
            print_success "Downloaded: $filename ($(format_bytes $file_size))"
        else
            print_error "Failed to download: $filename"
            rm -f "$filepath"  # Clean up partial download
        fi
        echo
    done
    
    print_success "Downloaded $downloaded_count new file(s) ($(format_bytes $total_size))"
}

# Format bytes to human readable format
format_bytes() {
    local bytes=$1
    if [ $bytes -eq 0 ]; then
        echo "0 Bytes"
    else
        local k=1024
        local sizes=("Bytes" "KB" "MB" "GB")
        local i=$(echo "scale=0; l($bytes)/l($k)" | bc -l)
        local size=$(echo "scale=2; $bytes/($k^$i)" | bc -l)
        echo "$size ${sizes[$i]}"
    fi
}

# Create local app.js file
create_local_app() {
    print_info "Creating local app.js file..."
    
    cat > app-local.js << 'EOF'
// Video Generator with local FFmpeg files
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
        
        this.logDebug(`WebAssembly: ${hasWebAssembly}`);
        this.logDebug(`SharedArrayBuffer: ${hasSharedArrayBuffer}`);
        this.logDebug(`Secure Context: ${isSecureContext}`);
        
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
        const logEntry = `[${timestamp}] ${message}`;
        this.debugLog.push(logEntry);
        
        if (this.debugMode) {
            console.log(logEntry);
            this.elements.debugLog.textContent = this.debugLog.join('\n');
            this.elements.debugLog.scrollTop = this.elements.debugLog.scrollHeight;
        }
    }
    
    updateDebugStatus(elementId, status) {
        const element = document.getElementById(elementId);
        if (element) {
            element.className = `status-indicator ${status ? 'status-success' : 'status-error'}`;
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
            this.logDebug(`FFmpeg loading failed: ${error.message}`);
            this.updateDebugStatus('ffmpegLoadStatus', false);
            this.showErrorMessage(`FFmpeg loading failed: ${error.message}`);
            this.hideLoading();
        }
    }
    
    handleFileUpload(event, type) {
        const file = event.target.files[0];
        if (!file) return;
        
        this.logDebug(`File uploaded: ${file.name} (${this.formatFileSize(file.size)})`);
        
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
        this.logDebug(`Generate button state: ${canGenerate ? 'enabled' : 'disabled'}`);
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
                this.logDebug(`Cleanup warning: ${cleanupError.message}`);
            }
            
            this.updateProgress(100);
            
            // Create blob and URL for download
            this.videoBlob = new Blob([data.buffer], { type: 'video/mp4' });
            const videoUrl = URL.createObjectURL(this.videoBlob);
            
            // Show result
            this.showResult(videoUrl);
            this.logDebug('Video generation completed successfully');
            
        } catch (error) {
            this.logDebug(`Video generation failed: ${error.message}`);
            this.logDebug(`Error stack: ${error.stack}`);
            
            this.showErrorMessage(`Video generation failed: ${error.message}`);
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
        this.elements.downloadBtn.download = `video-${Date.now()}.mp4`;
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
});
EOF
    
    print_success "Created app-local.js with local FFmpeg references";
}

# Update index.html for local files
update_index_html() {
    print_info "Updating index.html for local FFmpeg files..."
    
    # Create a backup
    cp index.html index.html.backup
    
    # Update the script references
    sed -i.bak 's|<script type="module" src="app.js"></script>|<script src="vendor/ffmpeg.min.js"></script>\n    <script src="app-local.js"></script>|g' index.html
    
    print_success "Updated index.html to use local FFmpeg files"
}

# Make script executable
make_executable() {
    chmod +x install.sh
    print_success "Made install.sh executable"
}

# Main installation process
main() {
    echo -e "\n🚀 Video Generator Local Installation\n"
    echo "======================================\n"
    
    # Check prerequisites
    print_info "Checking prerequisites..."
    check_node
    check_curl
    
    # Create vendor directory and download files
    create_vendor_dir
    download_ffmpeg_files
    
    # Create local app file
    create_local_app
    
    # Update index.html
    update_index_html
    
    # Make script executable
    make_executable
    
    # Success message
    echo -e "\n🎉 Installation complete!\n"
    echo -e "${GREEN}Next steps:${NC}"
    echo -e "1. ${YELLOW}Start the server:${NC} node server.js"
    echo -e "2. ${YELLOW}Open browser:${NC} http://localhost:3000"
    echo -e "3. ${YELLOW}Upload image and audio files to generate video!${NC}\n"
    
    echo -e "${BLUE}Tips:${NC}"
    echo -e "- Use Chrome or Edge for best performance"
    echo -e "- Start with small files (< 1MB) for testing"
    echo -e "- Check the debug section for detailed information"
    echo -e "- If you encounter issues, check SETUP.md for troubleshooting\n"
}

# Run main function
main "$@"