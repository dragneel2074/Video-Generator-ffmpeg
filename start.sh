#!/bin/bash
echo "Starting FFmpeg Video Generator Server..."
echo ""
echo "Make sure you have Node.js installed on your system."
echo ""
echo "Opening application in your default browser after server starts..."
echo ""
xdg-open http://localhost:3000 2>/dev/null || open http://localhost:3000 2>/dev/null
node server.js