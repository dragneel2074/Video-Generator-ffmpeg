# Video Generator - Image + Audio to Video

A robust web application that combines an image and audio file to create a video using FFmpeg.wasm with comprehensive error handling and debugging capabilities.

## 🚀 Features

- 🖼️ **Image Upload**: Supports JPG, PNG, WebP formats
- 🎵 **Audio Upload**: Supports MP3, WAV, M4A formats  
- 🎬 **Video Generation**: Creates MP4 video with image as background and audio as soundtrack
- 🔒 **Privacy First**: All processing happens locally in your browser
- 📱 **Responsive Design**: Works on desktop and mobile devices
- ⚡ **Fast Processing**: Uses WebAssembly for near-native performance
- 🛠️ **Robust Debugging**: Comprehensive error handling and debug logging
- 🔄 **Fallback Support**: Multiple loading strategies and graceful degradation

## 🌐 Live Demo

**Try it now**: https://7flg55qq64u5k.ok.kimi.link

## 🔧 Browser Requirements

### Supported Browsers
- ✅ **Chrome 80+** (Recommended)
- ✅ **Edge 80+**
- ✅ **Firefox 79+** (with proper CORS headers)
- ✅ **Safari 14+** (limited support)

### Required Features
- WebAssembly (WASM) support
- SharedArrayBuffer support
- Secure context (HTTPS or localhost)
- JavaScript ES6 modules

### Security Headers Required
For FFmpeg.wasm to work properly, the server must send these headers:
```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

## 📋 How to Use

1. **Start the Server**: Run `node server.js` in your terminal/command prompt
2. **Open the App**: Navigate to `http://localhost:3000` in a modern web browser
3. **Upload Image**: Click or drag & drop an image file (JPG, PNG, WebP)
4. **Upload Audio**: Click or drag & drop an audio file (MP3, WAV, M4A)
5. **Preview**: Check your image and audio in the preview section
6. **Generate Video**: Click "Generate Video" button
7. **Download**: Your video will be ready for download as MP4

**⚠️ Important**: Do NOT open `index.html` directly in the browser. Always use the server at `http://localhost:3000` to ensure proper CORS headers and FFmpeg.wasm functionality.

## 🛠️ Technical Implementation

### FFmpeg.wasm Integration

The app uses FFmpeg.wasm with multiple loading strategies:

- **Primary Strategy**: CDN loading from unpkg.com
- **Fallback Strategy**: Minimal configuration without workers
- **Mock Strategy**: Demonstration mode when real FFmpeg can't load

### Loading Process

1. **Browser Support Check**: Verifies WebAssembly and SharedArrayBuffer
2. **CORS Headers Check**: Ensures proper security context
3. **Multi-Strategy Loading**: Tries multiple loading approaches
4. **Graceful Degradation**: Falls back to mock mode if needed

### Video Generation Process

1. **File Upload**: Image and audio files are selected
2. **File Validation**: Check file types and sizes
3. **FFmpeg Processing**: 
   - Write files to virtual filesystem
   - Execute FFmpeg command with proper parameters
   - Generate MP4 video with H.264 video codec and AAC audio
4. **Cleanup**: Remove temporary files
5. **Download**: Provide generated video for download

## 🐛 Troubleshooting

### Common Issues

#### 1. "FFmpeg loading failed" or "Security Error"
**Cause**: CORS policy blocking worker scripts
**Solutions**:
- Use the provided Node.js server: `node server.js`
- Ensure HTTPS/localhost context
- Check browser console for specific errors
- Enable "Experimental WebAssembly" flags in chrome://flags

#### 2. "SharedArrayBuffer is not available"
**Cause**: Missing required security headers
**Solutions**:
- Use a server with proper CORS headers (see server.js)
- Ensure HTTPS connection
- Check Cross-Origin-Opener-Policy and Cross-Origin-Embedder-Policy headers

#### 3. Video generation hangs or fails
**Cause**: Large files or memory issues
**Solutions**:
- Use smaller files (< 10MB recommended)
- Close other browser tabs
- Check browser memory usage
- Try different file formats

#### 4. "WebAssembly is not supported"
**Cause**: Outdated browser
**Solutions**:
- Update to latest browser version
- Use Chrome or Edge for best compatibility
- Enable WebAssembly flags in browser settings

### Debug Mode

Enable debug mode to see detailed logging:
- Open browser developer console
- Check the "Debug Information" section
- Monitor loading status indicators
- Review detailed error messages

## 🚀 Development

### Local Development

1. **Clone or download the files**
2. **Start the server with proper CORS headers**:
   ```bash
   node server.js
   ```
3. **Open browser to**: http://localhost:3000
4. **Check console for debug information**

### File Structure

```
├── index.html          # Main UI and styling
├── app.js             # JavaScript application logic
├── server.js          # Node.js server with CORS headers
├── README.md          # Documentation
└── package.json       # Dependencies (if needed)
```

### Code Structure

- **Browser Support Detection**: Automatic feature detection
- **Multi-Strategy Loading**: Fallback mechanisms for different environments
- **Comprehensive Error Handling**: Detailed error messages and recovery options
- **Debug System**: Real-time logging and status monitoring
- **Memory Management**: Proper cleanup of temporary files

## 🔧 Advanced Configuration

### Custom FFmpeg Parameters

Modify the `ffmpegArgs` array in `app.js` to customize video generation:

```javascript
const ffmpegArgs = [
    '-loop', '1',           // Loop input image
    '-i', 'input.jpg',      // Input image
    '-i', 'input.mp3',      // Input audio
    '-c:v', 'libx264',      // Video codec
    '-tune', 'stillimage',  // Optimize for still images
    '-c:a', 'aac',          // Audio codec
    '-b:a', '192k',         // Audio bitrate
    '-pix_fmt', 'yuv420p',  // Pixel format for compatibility
    '-shortest',            // End when shortest input ends
    '-movflags', '+faststart', // Enable streaming
    'output.mp4'            // Output file
];
```

### Performance Optimization

- **File Size**: Keep input files under 10MB for best performance
- **Memory**: Close other browser tabs to free up memory
- **Network**: Use stable internet connection for initial loading
- **Browser**: Chrome and Edge provide best WebAssembly performance

## 🧪 Testing

### Test Scenarios

1. **Browser Compatibility**: Test on different browsers and versions
2. **File Types**: Test with various image and audio formats
3. **File Sizes**: Test with small and large files
4. **Network Conditions**: Test with slow/intermittent connections
5. **Error Conditions**: Test with invalid files and network failures

### Debug Information

The app provides detailed debug information:
- WebAssembly support status
- SharedArrayBuffer availability
- FFmpeg loading progress
- Worker script status
- Detailed error logs

## 🔒 Privacy & Security

- **No Data Upload**: All processing happens client-side
- **Memory Processing**: Files are processed in browser memory only
- **No Server Storage**: Nothing is stored on any server
- **Secure Context**: Requires HTTPS or localhost for security
- **CORS Protection**: Proper headers prevent cross-origin attacks

## 📈 Performance

### Expected Performance

- **Loading Time**: 3-5 seconds for initial FFmpeg.wasm download
- **Processing Time**: 2-10 seconds depending on file sizes
- **Memory Usage**: Varies by file size (50MB+ for large files)
- **Browser Limitations**: Subject to browser memory and processing limits

### Optimization Tips

- Use smaller files for faster processing
- Process files one at a time
- Close unnecessary browser tabs
- Use modern browsers with good WebAssembly support

## 🌐 Deployment

### Static Hosting

For static hosting (GitHub Pages, Netlify, Vercel), ensure:
- HTTPS is enabled
- Proper CORS headers are configured
- Large file upload limits are set
- Build process includes all required files

### Server Deployment

For server deployment:
- Use provided server.js for proper headers
- Configure reverse proxy for CORS headers
- Set up HTTPS for production
- Monitor memory usage for large files

## 📄 License

This project is open source. FFmpeg.wasm is licensed under MIT License.

## 🤝 Contributing

Contributions are welcome! Please:
1. Test thoroughly across different browsers
2. Add comprehensive error handling
3. Update documentation
4. Follow existing code style

## 📞 Support

For issues and questions:
1. Check the troubleshooting section
2. Enable debug mode for detailed logs
3. Test with different browsers
4. Check browser console for errors
5. Verify CORS headers are properly set