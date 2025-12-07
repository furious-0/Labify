import { initChemistry, disposeChemistry } from './scenes/chemistry.js';

import { initMath, disposeMath, updateMath } from './scenes/math.js';

const contentDiv = document.getElementById('content');
const navLinks = document.querySelectorAll('.nav-link');

let currentSceneDispose = null;

const routes = {
    'home': renderHome,
    'chemistry': renderChemistry,
    'physics': renderPhysics,
    'math': renderMath
};

function init() {
    window.addEventListener('hashchange', handleRoute);
    handleRoute(); // Initial load
}

function handleRoute() {
    let hash = window.location.hash.substring(1) || 'home';
    if (!routes[hash]) hash = 'home';

    // Update Nav
    navLinks.forEach(link => {
        if (link.getAttribute('data-route') === hash) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });

    // Dispose previous scene if exists
    if (currentSceneDispose) {
        currentSceneDispose();
        currentSceneDispose = null;
    }

    // Clear Content
    contentDiv.innerHTML = '';

    // Render new page
    routes[hash]();
}

function renderHome() {
    const container = document.createElement('div');
    container.className = 'home-container page active';

    container.innerHTML = `
        <h1 class="hero-title">Explore Science & Math</h1>
        <p class="hero-subtitle">Interactive 3D simulations for Chemistry, Physics, and Mathematics. Learn by doing.</p>
        
        <div class="cards-grid">
            <div class="card" onclick="location.hash='chemistry'">
                <div style="font-size: 3rem;">🧪</div>
                <h3>Chemistry Lab</h3>
                <p>Mix chemicals, observe reactions, and explore molecular structures in 3D.</p>
            </div>
            <div class="card" onclick="location.hash='physics'">
                <div style="font-size: 3rem;">⚡</div>
                <h3>Physics Sim</h3>
                <p>Simulate waves, light, gravity, and electricity in a virtual environment.</p>
            </div>
            <div class="card" onclick="location.hash='math'">
                <div style="font-size: 3rem;">📈</div>
                <h3>Math Graphing</h3>
                <p>Visualize functions, derivatives, and integrals with an interactive grapher.</p>
            </div>
        </div>
    `;

    contentDiv.appendChild(container);
}

function renderChemistry() {
    const container = document.createElement('div');
    container.className = 'canvas-container page active';
    contentDiv.appendChild(container);

    const overlay = document.createElement('div');
    overlay.className = 'controls-overlay';
    overlay.innerHTML = `
        <h3>Physics Controls</h3>
        <div class="control-group">
            <label>Wave Frequency</label>
            <input type="range" id="phys-freq" min="0.1" max="1.0" step="0.1" value="0.3">
        </div>
        <div class="control-group">
            <label>Amplitude</label>
            <input type="range" id="phys-amp" min="0.5" max="5.0" step="0.5" value="2.0">
        </div>
    `;
    container.appendChild(overlay);

    initPhysics(container);
    currentSceneDispose = disposePhysics;

    // Event Listeners
    document.getElementById('phys-freq').addEventListener('input', (e) => {
        updatePhysics({ frequency: parseFloat(e.target.value) });
    });
    document.getElementById('phys-amp').addEventListener('input', (e) => {
        updatePhysics({ amplitude: parseFloat(e.target.value) });
    });
}

function renderMath() {
    const container = document.createElement('div');
    container.className = 'canvas-container page active';
    contentDiv.appendChild(container);

    const overlay = document.createElement('div');
    overlay.className = 'controls-overlay';
    overlay.innerHTML = `
        <h3>Graph Controls</h3>
        <div class="control-group">
            <label>Zoom</label>
            <input type="range" id="math-zoom" min="10" max="100" value="40">
        </div>
        <div class="control-group">
            <label>Function</label>
            <select id="math-func" style="width: 100%; padding: 0.5rem; background: rgba(0,0,0,0.3); color: white; border: 1px solid #475569; border-radius: 4px;">
                <option value="sin">sin(x)</option>
                <option value="cos">cos(x)</option>
                <option value="tan">tan(x)</option>
                <option value="poly">x^2 (Parabola)</option>
            </select>
        </div>
        <div class="control-group">
            <label style="display:flex; align-items:center;">
                <input type="checkbox" id="math-deriv" style="width:auto; margin-right: 8px;"> Show Derivative
            </label>
        </div>
        <div class="control-group">
            <label style="display:flex; align-items:center;">
                <input type="checkbox" id="math-integ" style="width:auto; margin-right: 8px;"> Show Integral Area
            </label>
        </div>
    `;
    container.appendChild(overlay);

    initMath(container);
    currentSceneDispose = disposeMath;

    // Event Listeners
    document.getElementById('math-zoom').addEventListener('input', (e) => {
        updateMath({ zoom: parseFloat(e.target.value) });
    });
    document.getElementById('math-func').addEventListener('change', (e) => {
        updateMath({ funcType: e.target.value });
    });
    document.getElementById('math-deriv').addEventListener('change', (e) => {
        updateMath({ showDerivative: e.target.checked });
    });
    document.getElementById('math-integ').addEventListener('change', (e) => {
        updateMath({ showIntegral: e.target.checked });
    });
}

init();
