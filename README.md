# SciSim: Interactive 3D Science & Math Lab

**SciSim** is a modern, web-based educational simulation platform designed to make learning science and mathematics intuitive and interactive. Built with **Vanilla JavaScript** and **Three.js**, it offers a lightweight yet powerful environment for virtual experiments.

## 🚀 Features

### 🧪 3D Chemistry Lab
- **Virtual Beakers**: Dynamically spawn 2-5 beakers for experiments.
- **Reaction Engine**: Simulate chemical reactions with visual indicators (bubbles, steam, color changes).
- **Chemical Database**: Includes Acids (HCl, H₂SO₄), Bases (NaOH), Indicators (Phenolphthalein), and Metals.
- **pH Interactivity**: Watch solutions change color based on pH levels (e.g., Pink for Base + Phenol).

### ⚡ Physics Simulation (Optics)
- **Ray Tracing**: Visual simulation of light rays.
- **Interactive Mirrors**: Drag and rotate mirrors to redirect light paths.
- **Real-time Updates**: Observe reflection laws in action instantly.

### 📈 Mathematics Graphing Engine
- **Calculus Visualization**: Toggle real-time **Derivative** and **Integral** overlays.
- **Dynamic Functions**: Plot Sin, Cos, Tan, and Polynomials.
- **Interactive Zoom**: Explore functions in detail.

## 🛠️ Technology Stack
- **Core**: HTML5, CSS3, Vanilla JavaScript (ES Modules).
- **3D Rendering**: [Three.js](https://threejs.org/) (via CDN).
- **2D Rendering**: HTML5 Canvas API.

## 📦 How to Run
Due to browser security restrictions on ES Modules, this app must be served via a local HTTP server.

**Option 1: Python (Recommended)**
1. Open a terminal in the project folder.
2. Run: `python -m http.server 8000`
3. Open `http://localhost:8000` in your browser.

**Option 2: VS Code Live Server**
1. Install the "Live Server" extension.
2. Right-click `index.html` and select "Open with Live Server".

## 📜 License
MIT License. Feel free to use and modify for educational purposes.
