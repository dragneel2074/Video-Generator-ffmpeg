# Local Installation Guide - Video Generator

This guide will help you set up the Video Generator application locally with all required dependencies.

## 📁 Files Included

```
├── index.html              # Main application interface
├── app.js                 # JavaScript application logic
├── server.js              # Local server with CORS headers
├── ffmpeg-core.js         # FFmpeg.wasm core (downloaded)
├── ffmpeg-core.wasm       # FFmpeg.wasm binary (downloaded)
├── ffmpeg-core.worker.js  # FFmpeg worker script (downloaded)
├── ffmpeg.min.js          # FFmpeg main library (downloaded)
├── package.json           # Node.js dependencies
├── setup.js               # Automated setup script
├── README.md              # Documentation
└── SETUP.md              # This file
```

## 🚀 Quick Start

### Option 1: Automated Setup (Recommended)

1. **Download all files** to a local directory
2. **Run the setup script**:
   ```bash
   node setup.js
   ```
3. **Start the server**:
   ```bash
   node server.js
   ```
4. **Open browser**: http://localhost:3000

### Option 2: Manual Setup

1. **Download FFmpeg.wasm files** (see section below)
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Start the server**:
   ```bash
   node server.js
   ```
4. **Open browser**: http://localhost:3000

## 📥 Downloading FFmpeg.wasm Files

### Method 1: Automated Download (setup.js)

The setup script will automatically download all required files:

```bash
node setup.js
```

### Method 2: Manual Download

1. **Create a `vendor` directory**:
   ```bash
   mkdir vendor
   cd vendor
   ```

2. **Download FFmpeg files**:
   ```bash
   # Download main library
   curl -o ffmpeg.min.js "https://unpkg.com/@ffmpeg/ffmpeg@0.12.15/dist/umd/ffmpeg.min.js"
   
   # Download core files
   curl -o ffmpeg-core.js "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.js"
   curl -o ffmpeg-core.wasm "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.wasm"
   curl -o ffmpeg-core.worker.js "https://unpkg.com/@ffmpeg/core-mt@0.12.6/dist/umd/ffmpeg-core.worker.js"
   ```

3. **Verify files**:
   ```bash
   ls -la vendor/
   # Should show: ffmpeg.min.js, ffmpeg-core.js, ffmpeg-core.wasm, ffmpeg-core.worker.js
   ```

## 🛠️ Installation Steps

### Step 1: Prepare Environment

1. **Install Node.js** (version 14 or higher):
   - Download from: https://nodejs.org/
   - Verify installation: `node --version`

2. **Create project directory**:
   ```bash
   mkdir video-generator
   cd video-generator
   ```

### Step 2: Download Application Files

Copy all the following files to your project directory:
- `index.html`
- `app.js`
- `server.js`
- `README.md`
- `SETUP.md`

### Step 3: Download FFmpeg.wasm Dependencies

#### Option A: Use Setup Script

Create `setup.js` in your project directory:

```javascript
// setup.js - Automated setup script
const fs = require('fs');
const https = require('https');
const path = require('path');

// Files to download
const files = [
    {
        url: 'https://unpkg.com/@ffmpeg/ffmpeg@0.12.15/dist/umd/ffmpeg.min.js',
        filename: 'vendor/ffmpeg.min.js'
    },
    {
        url: 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.js',
        filename: 'vendor/ffmpeg-core.js'
    },
    {
        url: 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.wasm',
        filename: 'vendor/ffmpeg-core.wasm'
    },
    {
        url: 'https://unpkg.com/@ffmpeg/core-mt@0.12.6/dist/umd/ffmpeg-core.worker.js',
        filename: 'vendor/ffmpeg-core.worker.js'
    }
];

// Create vendor directory
if (!fs.existsSync('vendor')) {
    fs.mkdirSync('vendor');
}

// Download function
function downloadFile(url, filename) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(filename);
        https.get(url, (response) => {
            if (response.statusCode === 200) {
                response.pipe(file);
                file.on('finish', () => {
                    file.close();
                    console.log(`✓ Downloaded: ${filename}`);
                    resolve();
                });
            } else {
                reject(new Error(`Failed to download ${url}: ${response.statusCode}`));
            }
        }).on('error', (err) => {
            reject(err);
        });
    });
}

// Download all files
async function setup() {
    console.log('🚀 Starting Video Generator setup...\n');
    
    try {
        for (const file of files) {
            console.log(`Downloading ${file.filename}...`);
            await downloadFile(file.url, file.filename);
        }
        
        console.log('\n✅ Setup complete! All files downloaded successfully.');
        console.log('\nNext steps:');
        console.log('1. Start the server: node server.js');
        console.log('2. Open browser: http://localhost:3000');
        console.log('3. Upload image and audio files to generate video!');
        
    } catch (error) {
        console.error('❌ Setup failed:', error.message);
        console.log('\nPlease try:');
        console.log('1. Check your internet connection');
        console.log('2. Try manual download method');
        console.log('3. Verify you have write permissions');
    }
}

setup();
```

Run the setup:
```bash
node setup.js
```

#### Option B: Manual Download

1. **Create vendor directory**:
   ```bash
   mkdir vendor
   ```

2. **Download each file individually**:
   ```bash
   # FFmpeg main library
   curl -o vendor/ffmpeg.min.js "https://unpkg.com/@ffmpeg/ffmpeg@0.12.15/dist/umd/ffmpeg.min.js"
   
   # FFmpeg core files
   curl -o vendor/ffmpeg-core.js "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.js"
   curl -o vendor/ffmpeg-core.wasm "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.wasm"
   curl -o vendor/ffmpeg-core.worker.js "https://unpkg.com/@ffmpeg/core-mt@0.12.6/dist/umd/ffmpeg-core.worker.js"
   ```

### Step 4: Update Application for Local Files

Create `app-local.js` with local file references:

```javascript
// app-local.js - Local version with local FFmpeg files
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
    
    // ... (rest of the implementation)
    
    async loadFFmpeg() {
        try {
            this.showLoading('Loading FFmpeg from local files...');
            
            // Load FFmpeg from local files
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
            this.hideLoading();
            this.showSuccessMessage('FFmpeg loaded successfully! Ready to generate videos.');
            
        } catch (error) {
            console.error('FFmpeg loading failed:', error);
            this.showErrorMessage('FFmpeg loading failed. Check console for details.');
            this.hideLoading();
        }
    }
    
    // ... (rest of the methods)
}

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    new VideoGenerator();
});
```

### Step 5: Start the Server

```bash
node server.js
```

You should see:
```
Server running on http://localhost:3000
CORS headers configured for FFmpeg.wasm
Required headers:
- Cross-Origin-Opener-Policy: same-origin
- Cross-Origin-Embedder-Policy: require-corp
```

### Step 6: Test the Application

1. **Open browser**: http://localhost:3000
2. **Check debug section**: Verify all status indicators are green
3. **Upload files**: Test with image and audio files
4. **Generate video**: Click the generate button
5. **Download result**: Your video should be ready!

## 🧪 Testing

### Test Files

Create a simple test:

1. **Test image**: Create a small JPG image (under 1MB)
2. **Test audio**: Create a short MP3 file (under 1MB)
3. **Upload both**: Verify the preview works
4. **Generate video**: Test the complete workflow

### Debug Mode

Enable detailed logging by:
1. Opening browser developer console (F12)
2. Checking the "Debug Information" section
3. Monitoring the console for detailed logs

## 📁 File Structure

After setup, your directory should look like:

```
video-generator/
├── index.html
├── app.js (or app-local.js)
├── server.js
├── setup.js
├── package.json (optional)
├── vendor/
│   ├── ffmpeg.min.js
│   ├── ffmpeg-core.js
│   ├── ffmpeg-core.wasm
│   └── ffmpeg-core.worker.js
└── README.md
```

## 🔧 Troubleshooting

### Common Issues

1. **"Cannot find module" error**
   - Ensure all files are in the correct directory
   - Check file permissions
   - Verify Node.js is installed correctly

2. **"FFmpeg loading failed"**
   - Check browser console for detailed errors
   - Verify all FFmpeg files are downloaded
   - Ensure proper CORS headers (use provided server)

3. **"Cross-origin error"**
   - Use the provided server.js (not just opening HTML file)
   - Ensure HTTPS/localhost context
   - Check browser security settings

4. **Video generation fails**
   - Try smaller files first (< 1MB)
   - Check browser memory usage
   - Verify file formats are supported

### Getting Help

1. **Check browser console**: Most errors will appear here
2. **Enable debug mode**: Provides detailed logging
3. **Test with different browsers**: Chrome/Edge recommended
4. **Verify file integrity**: Ensure all downloads completed successfully

## 🚀 Next Steps

Once you have the basic setup working:

1. **Test with different file formats**
2. **Try larger files** (within browser limits)
3. **Customize the UI** in index.html
4. **Modify video parameters** in app.js
5. **Add additional features** (batch processing, etc.)

## 📄 License

This setup guide is provided for educational and personal use. FFmpeg.wasm is licensed under MIT License.

---

**Happy video generating! 🎬**