#!/bin/bash
# YouTube Subtitle Context Engine – Setup Wizard
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

echo "================================================"
echo "  SubSlicer – Setup"
echo "================================================"
echo ""

# Check Node.js
if ! command -v node &>/dev/null; then
    echo "[ERROR] Node.js is not installed."
    echo "Please install it from https://nodejs.org/ and run this script again."
    exit 1
fi

# Install dependencies if needed
if [ ! -d "backend/node_modules" ]; then
    echo "Installing backend dependencies..."
    cd backend
    npm install || { echo "[ERROR] npm install failed"; exit 1; }
    cd ..
fi

echo ""
echo "How would you like to run the SubSlicer server?"
echo "  [1] Manual – double‑click a desktop launcher to start/stop"
echo "  [2] Auto   – server starts automatically when you log in"
read -p "Enter 1 or 2: " MODE

if [ "$MODE" = "1" ]; then
    # Create toggle script (toggle.sh) and desktop launcher
    cat > "$DIR/toggle.sh" << 'EOF'
#!/bin/bash
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"
PIDFILE="$DIR/backend/.server.pid"
if [ -f "$PIDFILE" ]; then
    PID=$(cat "$PIDFILE")
    if kill -0 "$PID" 2>/dev/null; then
        echo "Stopping SubSlicer server (PID: $PID)..."
        kill "$PID"
        rm "$PIDFILE"
        echo "Server stopped."
        sleep 1
        exit 0
    else
        rm "$PIDFILE"
    fi
fi
echo "Starting SubSlicer server..."
node backend/server.js &
echo $! > "$PIDFILE"
echo "Server started (PID: $!)."
sleep 2
EOF
    chmod +x "$DIR/toggle.sh"

    # Create desktop launcher
    DESKTOP="$HOME/Desktop"
    if [[ "$(uname)" == "Darwin" ]]; then
        # macOS .command file
        cat > "$DESKTOP/SubSlicer Toggle.command" << EOF
#!/bin/bash
cd "$DIR"
"$DIR/toggle.sh"
EOF
        chmod +x "$DESKTOP/SubSlicer Toggle.command"
        echo "Desktop launcher created: SubSlicer Toggle.command"
    else
        # Linux .desktop file
        cat > "$DESKTOP/SubSlicer Toggle.desktop" << EOF
[Desktop Entry]
Name=SubSlicer Toggle
Comment=Start or stop the SubSlicer server
Exec=bash -c "cd '$DIR' && '$DIR/toggle.sh'"
Terminal=true
Type=Application
Icon=$DIR/backend/server.js
Categories=Utility;
EOF
        chmod +x "$DESKTOP/SubSlicer Toggle.desktop"
        echo "Desktop launcher created: SubSlicer Toggle.desktop"
    fi
elif [ "$MODE" = "2" ]; then
    # Auto‑start setup
    if [[ "$(uname)" == "Darwin" ]]; then
        # macOS launchd plist
        PLIST="$HOME/Library/LaunchAgents/com.subslicer.server.plist"
        cat > "$PLIST" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.subslicer.server</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/local/bin/node</string>
        <string>$DIR/backend/server.js</string>
    </array>
    <key>WorkingDirectory</key>
    <string>$DIR</string>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <false/>
</dict>
</plist>
EOF
        launchctl load "$PLIST" 2>/dev/null
        echo "Auto‑start enabled (launchd). To remove: launchctl unload $PLIST"
    else
        # Linux systemd user service
        SYSTEMD_DIR="$HOME/.config/systemd/user"
        mkdir -p "$SYSTEMD_DIR"
        SERVICE="$SYSTEMD_DIR/subslicer-server.service"
        cat > "$SERVICE" << EOF
[Unit]
Description=SubSlicer Subtitle Context Engine

[Service]
ExecStart=$(which node) $DIR/backend/server.js
WorkingDirectory=$DIR
Restart=no

[Install]
WantedBy=default.target
EOF
        systemctl --user daemon-reload
        systemctl --user enable ysce-server.service
        systemctl --user start ysce-server.service
        echo "Auto‑start enabled (systemd). To remove: systemctl --user disable ysce-server.service"
    fi
fi

echo ""
echo "------------------------------------------------------"
echo "  HOW TO INSTALL THE BROWSER EXTENSION"
echo "------------------------------------------------------"
echo "1. Open Chrome or Edge."
echo "2. Go to: chrome://extensions/   (or edge://extensions/)"
echo "3. Turn ON 'Developer mode' (top right)."
echo "4. Click 'Load unpacked' and select:"
echo "   $DIR/extension"
echo ""
echo "Setup complete! Press Enter to close."
read