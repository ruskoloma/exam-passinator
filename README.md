# Exam Passinator

Desktop app for webcam capture with AI analysis overlay.

## Development

### Prerequisites
- Node.js 18+ 
- npm

### Install dependencies
```bash
npm install
```

### Run in development mode
```bash
npm run electron:dev
```

---

## Building for Production

### Windows

**Build Windows installer (NSIS + Portable):**
```bash
npm run electron:build:win
```

**Output files** (in `dist-electron/`):
- `Exam Passinator Setup X.X.X.exe` - Installer
- `Exam Passinator X.X.X.exe` - Portable version

### macOS

**Build macOS DMG:**
```bash
npm run electron:build:mac
```

**Output files** (in `dist-electron/`):
- `Exam Passinator-X.X.X.dmg` - Disk image for installation
- `Exam Passinator-X.X.X-arm64.dmg` - For Apple Silicon Macs

> **Note:** Building for Mac on Windows requires additional setup. 
> It's recommended to build Mac version on a Mac.

### Build for all platforms
```bash
npm run electron:build:all
```

---

## Configuration

1. **API Key**: Get your OpenAI API key from https://platform.openai.com
2. **Camera**: Select your video input device
3. **Trigger Zone**: Optional auto-capture when cursor enters a designated area

## Features

- 📷 Webcam capture with fullscreen display
- 🤖 AI-powered image analysis (GPT-4o)
- 🎯 Trigger zone for automatic capture
- 📝 Response history with screenshots
- ⚙️ Customizable display settings

---

## Icons

For production builds, add icons:
- `public/icon.ico` - Windows icon (256x256)
- `public/icon.icns` - macOS icon

You can generate these from a PNG using online tools like https://icoconvert.com
