# MAIA Frontend

**Motion Animation & Identity Acquisition**

React Three Fiber 3D viewer for volumetric video playback. Renders animated SMPL meshes in real-time with VR/AR support.

## Features

- **3D Mesh Viewer** - Real-time SMPL mesh rendering
- **Timeline Controls** - Play, pause, scrub through captures
- **Multi-Person** - View multiple tracked identities
- **VR Ready** - WebXR support for immersive playback

## Quick Start

```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env.local
# Edit .env.local with your backend URL

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Environment Variables

```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Tech Stack

- Next.js 14
- React Three Fiber
- Three.js
- TailwindCSS
- TypeScript

## Related

- [maia-backend](https://github.com/Dexin-Huang/maia-backend) - FastAPI backend for video processing
