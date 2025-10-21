// app-local.js - Minimal bootstrap to load app.js as a module and keep vendor FFmpeg available
// This file is intentionally small and will run after vendor/ffmpeg.min.js is loaded by index.html
(function(){
  try {
    const moduleScript = document.createElement('script');
    moduleScript.type = 'module';
    moduleScript.src = 'app.js';
    document.head.appendChild(moduleScript);
    console.log('app-local: bootstrapped module loader for app.js');
  } catch (e) {
    console.error('app-local bootstrap failed:', e);
  }
})();
