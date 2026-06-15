const startAudioButton = document.getElementById('startAudio');
const sensitivitySlider = document.getElementById('sensitivity');
const sensitivityValueSpan = document.getElementById('sensitivityValue');
const canvasContainer = document.getElementById('canvasContainer');

let audioContext;
let analyser;
let microphone;
let dataArray;
let bufferLength;
let sensitivity = parseFloat(sensitivitySlider.value);

let scene, camera, renderer, mesh;

sensitivitySlider.addEventListener('input', (e) => {
    sensitivity = parseFloat(e.target.value);
    sensitivityValueSpan.textContent = sensitivity.toFixed(2);
});

async function setupAudio() {
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        microphone = audioContext.createMediaStreamSource(stream);
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 2048;
        bufferLength = analyser.frequencyBinCount;
        dataArray = new Uint8Array(bufferLength);
        microphone.connect(analyser);
        analyser.connect(audioContext.destination);
        console.log('Audio setup complete.');
        startAudioButton.textContent = 'Audio Input Active';
        startAudioButton.disabled = true;
    } catch (err) {
        console.error('Error accessing microphone:', err);
        alert('Could not access microphone. Please grant permission and try again.');
    }
}

function setupThreeJS() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 5;

    renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('soundCanvas'), antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);

    const geometry = new THREE.BufferGeometry();
    const material = new THREE.MeshBasicMaterial({ color: 0x00ff00, wireframe: true });
    mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    window.addEventListener('resize', onWindowResize, false);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function generateMesh(data) {
    const vertices = [];
    const indices = [];
    const numPoints = bufferLength / 4; // Use a subset of frequencies for performance

    for (let i = 0; i < numPoints; i++) {
        const angle = (i / numPoints) * Math.PI * 2;
        const radius = (data[i * 4] / 255) * sensitivity * 5 + 1; // Scale radius based on audio data
        const y = (data[i * 2] / 255) * sensitivity * 3 - 1.5; // Vertical displacement

        vertices.push(radius * Math.cos(angle), y, radius * Math.sin(angle));
    }

    // Create indices for a fan of triangles
    for (let i = 0; i < numPoints - 2; i++) {
        indices.push(0, i + 1, i + 2);
    }

    const geometry = mesh.geometry;
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.attributes.position.needsUpdate = true;
}

function animate() {
    requestAnimationFrame(animate);

    if (analyser) {
        analyser.getByteFrequencyData(dataArray);
        generateMesh(dataArray);
    }

    mesh.rotation.x += 0.001;
    mesh.rotation.y += 0.002;

    renderer.render(scene, camera);
}

startAudioButton.addEventListener('click', async () => {
    await setupAudio();
    setupThreeJS();
    animate();
});

// Initial setup for Three.js if audio is not immediately available
if (!audioContext) {
    setupThreeJS();
    animate(); // Animate with a static mesh initially
}
