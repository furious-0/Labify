import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DragControls } from 'three/addons/controls/DragControls.js';

let scene, camera, renderer, controls, dragControls;
let animationId;
let mirrors = [];
let lightSource;
let rayLines = [];
let params = { maxBounces: 5 };

export function initPhysics(container) {
    // 1. Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);

    // Grid
    const gridHelper = new THREE.GridHelper(50, 50, 0x1e293b, 0x0f172a);
    scene.add(gridHelper);

    // 2. Camera
    camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 1, 1000);
    camera.position.set(0, 40, 0); // Top Down view
    camera.lookAt(0, 0, 0);

    // 3. Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);

    // 4. Light Source
    createLightSource();

    // 5. Mirrors
    createMirror(5, 0, -5, Math.PI / 4, 0x38bdf8); // Cyan Mirror
    createMirror(-5, 0, 5, -Math.PI / 4, 0xa855f7); // Purple Mirror
    createMirror(8, 0, 8, Math.PI, 0xf97316);     // Orange Mirror

    // 6. Controls
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableRotate = false; // Lock to top-down for 2D optics feel? Maybe allow slight tilt.
    controls.maxPolarAngle = Math.PI / 3;

    // Draggable Objects
    const draggableObjects = mirrors.map(m => m.mesh);
    dragControls = new DragControls(draggableObjects, camera, renderer.domElement);

    dragControls.addEventListener('dragstart', function (event) {
        controls.enabled = false;
        event.object.material.emissive.set(0x333333);
    });

    dragControls.addEventListener('dragend', function (event) {
        controls.enabled = true;
        event.object.material.emissive.set(0x000000);
    });

    // Handle Resize
    window.addEventListener('resize', onWindowResize);

    animate();
}

function createLightSource() {
    const geometry = new THREE.SphereGeometry(0.5, 32, 32);
    const material = new THREE.MeshBasicMaterial({ color: 0xffff00 });
    lightSource = new THREE.Mesh(geometry, material);
    lightSource.position.set(-15, 0.5, 0); // Start left
    scene.add(lightSource);

    // Direction Indicator
    const arrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 0), 2, 0xffff00);
    lightSource.add(arrow);
    lightSource.userData = { direction: new THREE.Vector3(1, 0, 0) }; // Initial direction
}

function createMirror(x, y, z, rotationY, color) {
    const geometry = new THREE.BoxGeometry(0.5, 2, 5); // Thin plate
    const material = new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.1,
        metalness: 0.9
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, 1, z); // Center y=1
    mesh.rotation.y = rotationY;

    scene.add(mesh);
    mirrors.push({ mesh: mesh });
}

function traceRays() {
    // Clear old rays
    rayLines.forEach(line => scene.remove(line));
    rayLines = [];

    let origin = lightSource.position.clone();
    let direction = lightSource.userData.direction.clone();

    // Raycaster settings
    const raycaster = new THREE.Raycaster();

    for (let i = 0; i < params.maxBounces; i++) {
        raycaster.set(origin, direction);

        // Intersect with mirrors
        const objects = mirrors.map(m => m.mesh);
        const intersects = raycaster.intersectObjects(objects);

        if (intersects.length > 0) {
            const hit = intersects[0];

            // Draw segment
            drawRaySegment(origin, hit.point);

            // Calculate Reflection
            // R = D - 2(D.N)N
            const normal = hit.face.normal.clone().applyEuler(hit.object.rotation).normalize();

            // Basic reflection logic
            // Note: hit.face.normal is in object space. We need world space.
            // Simplified: THREE.js transform for normal

            const reflected = direction.clone().reflect(normal);

            // Set new origin slightly offset to avoid self-collision
            origin = hit.point.clone().add(reflected.clone().multiplyScalar(0.01));
            direction = reflected;
        } else {
            // No hit, infinite ray
            const end = origin.clone().add(direction.clone().multiplyScalar(100));
            drawRaySegment(origin, end);
            break;
        }
    }
}

function drawRaySegment(start, end) {
    const geometry = new THREE.BufferGeometry().setFromPoints([start, end]);
    const material = new THREE.LineBasicMaterial({ color: 0xffff00, linewidth: 2 });
    const line = new THREE.Line(geometry, material);
    scene.add(line);
    rayLines.push(line);
}

export function updatePhysics(newParams) {
    if (newParams) {
        Object.assign(params, newParams);
    }
}

function onWindowResize() {
    if (!camera || !renderer) return;
    const container = renderer.domElement.parentElement;
    if (!container) return;

    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
}

function animate() {
    animationId = requestAnimationFrame(animate);

    // Rotate light source slightly for dynamic effect? Or just static.
    // lightSource.position.z = Math.sin(Date.now() * 0.001) * 5;

    traceRays();

    if (controls) controls.update();
    if (renderer) renderer.render(scene, camera);
}

export function disposePhysics() {
    cancelAnimationFrame(animationId);
    window.removeEventListener('resize', onWindowResize);
    if (dragControls) dragControls.dispose();
    if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
    }
    scene = null;
    camera = null;
    renderer = null;
    controls = null;
    mirrors = [];
    rayLines = [];
}
