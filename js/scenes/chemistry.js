import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let scene, camera, renderer, controls;
let animationId;
let raycaster, mouse;
let selectedBeaker = null;

// --- Chemical Database & Logic ---
const CHEMICALS = {
    'H2O': { name: 'Water', formula: 'H₂O', color: 0x38bdf8, pH: 7.0, state: 'liquid' },
    'HCl': { name: 'Hydrochloric Acid', formula: 'HCl', color: 0xffff00, pH: 1.0, state: 'liquid' },
    'H2SO4': { name: 'Sulfuric Acid', formula: 'H₂SO₄', color: 0xffffff, pH: 0.5, state: 'liquid' },
    'NaOH': { name: 'Sodium Hydroxide', formula: 'NaOH', color: 0xffffff, pH: 14.0, state: 'liquid' },
    'NaHCO3': { name: 'Sodium Bicarbonate', formula: 'NaHCO₃', color: 0xffffff, pH: 8.5, state: 'powder' },
    'CuSO4': { name: 'Copper Sulfate', formula: 'CuSO₄', color: 0x1e40af, pH: 6.0, state: 'liquid' },
    'Phenol': { name: 'Phenolphthalein', formula: 'C₂₀H₁₄O₄', color: 0xffffff, pH: 7.0, state: 'liquid', indicator: true },
    'Mg': { name: 'Magnesium', formula: 'Mg', color: 0xc0c0c0, pH: 7.0, state: 'solid' },
    'Neutral': { name: 'Salt Solution', formula: 'NaCl(aq)', color: 0x94a3b8, pH: 7.0, state: 'liquid' },
    'Waste': { name: 'Waste Mixture', formula: '???', color: 0x555555, pH: 7.0, state: 'liquid' }
};

// Reactions
const REACTIONS = [
    { reactants: ['HCl', 'NaOH'], product: 'Neutral', visual: { color: 0x94a3b8, particle: 'steam', heating: 20 } },
    { reactants: ['H2SO4', 'NaOH'], product: 'Neutral', visual: { color: 0x94a3b8, particle: 'steam', heating: 30 } },
    { reactants: ['HCl', 'NaHCO3'], product: 'Neutral', visual: { color: 0x94a3b8, particle: 'bubbles', heating: -5 } }, // Endothermic?
    { reactants: ['H2SO4', 'Mg'], product: 'Waste', visual: { color: 0x555555, particle: 'bubbles', heating: 40 } },

    // Indicators
    { reactants: ['Phenol', 'NaOH'], product: 'PinkSolution', visual: { color: 0xff00ff, particle: null, heating: 0 }, condition: { type: 'pH', min: 8.2 } },
];
// Hack for indicator product
CHEMICALS['PinkSolution'] = { name: 'Basic Solution', formula: 'Pink', color: 0xff69b4, pH: 9.0, state: 'liquid' };

let globalTemp = 25;
let beakers = [];
let particles = [];

export function initChemistry(container, config = { beakerCount: 3, temp: 25 }) {
    globalTemp = config.temp;

    // 1. Scene Setup
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.FogExp2(0x0f172a, 0.02);

    // 2. Camera
    camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 5, 12);

    // 3. Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    // 4. Controls
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();
    window.addEventListener('click', onMouseClick);
    window.addEventListener('resize', onWindowResize);

    // 5. Light & Env
    const amb = new THREE.AmbientLight(0x404040, 2);
    scene.add(amb);
    const dir = new THREE.DirectionalLight(0xffffff, 2);
    dir.position.set(5, 10, 7);
    dir.castShadow = true;
    scene.add(dir);

    const table = new THREE.Mesh(new THREE.BoxGeometry(15, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    table.position.y = -0.25;
    table.receiveShadow = true;
    scene.add(table);

    // 6. Spawn Beakers dynamically
    const count = config.beakerCount;
    const spacing = 12 / (count + 1);
    const startX = -6;

    for (let i = 1; i <= count; i++) {
        // Default chemicals for demo
        let defaultChem = 'H2O';
        if (i === 1) defaultChem = 'HCl';
        if (i === 2) defaultChem = 'NaOH';
        if (i === 3) defaultChem = 'Phenol';
        if (i === 4) defaultChem = 'CuSO4';
        if (i === 5) defaultChem = 'Mg';

        createBeaker(startX + (i * spacing), 0, defaultChem, i);
    }

    animate();
}

function createBeaker(x, z, chemKey, id) {
    const chem = CHEMICALS[chemKey] || CHEMICALS['H2O'];

    const group = new THREE.Group();
    group.position.set(x, 0.1, z);

    // Glass
    const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.8, 2, 32),
        new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.95, opacity: 0.3, transparent: true })
    );
    glass.castShadow = true;
    group.add(glass);

    // Liquid/Solid
    let fillGeo = new THREE.CylinderGeometry(0.7, 0.7, 1.2, 32);
    if (chem.state === 'solid' || chem.state === 'powder') {
        fillGeo = new THREE.SphereGeometry(0.6, 16, 16); // Pile of powder
    }

    const mat = new THREE.MeshStandardMaterial({ color: chem.color, transparent: true, opacity: 0.9 });
    const content = new THREE.Mesh(fillGeo, mat);
    content.position.y = (chem.state === 'solid' || chem.state === 'powder') ? -0.5 : -0.3;
    group.add(content);

    // Label Sprite
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 128; canvas.height = 64;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = 'white';
    ctx.font = '24px Arial';
    ctx.fillText(`#${id}`, 10, 40);
    const labelTex = new THREE.CanvasTexture(canvas);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex }));
    label.position.set(0, 2, 0);
    label.scale.set(1, 0.5, 1);
    group.add(label);

    group.userData = { type: 'beaker', chemical: chemKey, mesh: content, id: id };
    scene.add(group);
    beakers.push(group);
}

function onMouseClick(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(scene.children, true);

    if (intersects.length > 0) {
        let target = intersects[0].object;
        while (target.parent && !target.userData.type) target = target.parent;

        if (target.userData.type === 'beaker') {
            handleBeakerInteraction(target);
        }
    }
}

function handleBeakerInteraction(beaker) {
    const infoPanel = document.getElementById('chem-info');
    const chemData = CHEMICALS[beaker.userData.chemical];

    // Update Info Panel
    if (infoPanel) {
        infoPanel.innerHTML = `
            <strong>Beaker #${beaker.userData.id}</strong><br>
            Chemical: ${chemData.name} (${chemData.formula})<br>
            State: ${chemData.state}<br>
            pH: ${chemData.pH}
        `;
    }

    if (!selectedBeaker) {
        selectedBeaker = beaker;
        beaker.children[0].material.emissive.set(0x333333);
    } else {
        if (selectedBeaker === beaker) {
            beaker.children[0].material.emissive.set(0x000000);
            selectedBeaker = null;
        } else {
            // Mix
            mixChemicals(selectedBeaker, beaker);
            selectedBeaker.children[0].material.emissive.set(0x000000);
            selectedBeaker = null;
        }
    }
}

function mixChemicals(source, target) {
    const chemA = CHEMICALS[source.userData.chemical];
    const chemB = CHEMICALS[target.userData.chemical];

    console.log(`Mixing ${chemA.name} into ${chemB.name}`);

    // Check Logic
    const r = REACTIONS.find(rx =>
        (rx.reactants.includes(source.userData.chemical) || rx.reactants.includes('Acid') && chemA.pH < 7) &&
        (rx.reactants.includes(target.userData.chemical) || rx.reactants.includes('Base') && chemB.pH > 7)
    );

    // Simplified Matcher
    let match = null;
    for (const rx of REACTIONS) {
        const hasA = rx.reactants.includes(source.userData.chemical);
        const hasB = rx.reactants.includes(target.userData.chemical);
        if (hasA && hasB) { match = rx; break; }
    }

    if (match) {
        console.log("Reaction Triggered:", match.product);
        // Apply Visuals
        const prodData = CHEMICALS[match.product];
        target.userData.chemical = match.product;
        target.userData.mesh.material.color.setHex(prodData.color);

        if (match.visual.particle === 'steam') spawnParticles(target.position, 0xeeeeee, 20);
        if (match.visual.particle === 'bubbles') spawnParticles(target.position, 0x88ccff, 15);

        // Heating Effect
        if (match.visual.heating !== 0) {
            // Visualize heat (red glow pulse) via simpler method for now
        }
    } else {
        // Indicator Logic
        // If Phenol + Base -> Pink
        if ((source.userData.chemical === 'Phenol' && chemB.pH > 8.2) || (target.userData.chemical === 'Phenol' && chemA.pH > 8.2)) {
            target.userData.chemical = 'PinkSolution';
            target.userData.mesh.material.color.setHex(0xff69b4);
        }
    }
}

function spawnParticles(pos, color, amount) {
    const geo = new THREE.SphereGeometry(0.1, 4, 4);
    const mat = new THREE.MeshBasicMaterial({ color: color });
    for (let i = 0; i < amount; i++) {
        const p = new THREE.Mesh(geo, mat);
        p.position.copy(pos);
        p.position.y += 0.5;
        p.userData = { vel: new THREE.Vector3((Math.random() - 0.5) * 0.05, Math.random() * 0.1, (Math.random() - 0.5) * 0.05) };
        scene.add(p);
        particles.push(p);
    }
}

function animate() {
    animationId = requestAnimationFrame(animate);
    if (controls) controls.update();

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.position.add(p.userData.vel);
        p.scale.multiplyScalar(0.95);
        if (p.scale.x < 0.01) {
            scene.remove(p);
            particles.splice(i, 1);
        }
    }

    if (renderer && scene && camera) renderer.render(scene, camera);
}

function onWindowResize() {
    if (!camera || !renderer) return;
    const container = renderer.domElement.parentElement;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
}

export function disposeChemistry() {
    cancelAnimationFrame(animationId);
    window.removeEventListener('resize', onWindowResize);
    window.removeEventListener('click', onMouseClick);
    if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
    }
    scene = null;
    camera = null;
    renderer = null;
    beakers = [];
    particles = [];
}
