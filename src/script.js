import * as THREE from 'three'
import GUI from 'lil-gui'

import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

import { Text } from 'troika-three-text'

import CustomShaderMaterial from 'three-custom-shader-material/vanilla'

import { GIFEncoder, quantize, applyPalette } from 'gifenc'

import blobVertex from './shaders/blobVertex.glsl'
import textVertex from './shaders/textVertex.glsl'

import gsap from 'gsap'

const blobs = [
    {
        name: 'Color Fusion',
        background: '#9D73F7',
        config: { "positionFrequency": 1, "strength": 0.3, "wrappedPositionFrequency": 0.5, "wrappedStrength": 0.7, "roughness": 1, "metalness": 0, "envMapIntensity": 0.5, "clearcoat": 0, "clearcoatRoughness": 0, "transmission": 0, "flatShading": false, "wireframe": false, "map": "nebula" },
    },
    {
        name: 'Purple Mirror',
        background: '#5300B1',
        config: { "positionFrequency": 0.584, "strength": 0.276, "wrappedPositionFrequency": 0.899, "wrappedStrength": 1.266, "roughness": 0, "metalness": 1, "envMapIntensity": 2, "clearcoat": 0, "clearcoatRoughness": 0, "transmission": 0, "flatShading": false, "wireframe": false, "map": "violetStorm" },
    },
    {
        name: 'Alien Goo',
        background: '#45ACD8',
        config: { "positionFrequency": 1.022, "strength": 0.99, "wrappedPositionFrequency": 0.378, "wrappedStrength": 0.341, "roughness": 0.292, "metalness": 0.73, "envMapIntensity": 0.86, "clearcoat": 1, "clearcoatRoughness": 0, "transmission": 0, "flatShading": false, "wireframe": false, "map": "clover" },
    },
    {
        name: 'Holo Drift',
        background: '#2E8B9A',
        config: { "positionFrequency": 0.9, "strength": 0.45, "wrappedPositionFrequency": 0.6, "wrappedStrength": 0.5, "roughness": 0.4, "metalness": 0.7, "envMapIntensity": 1, "clearcoat": 0.15, "map": "oilSlick", "clearcoatRoughness": 1, "flatShading": false, "wireframe": false, "twist": 1.4, "spin": 0.25, "transmission": 1, "ior": 2.2, "tilt": [-1.1, 0.2, -1.7] },
    },
    {
        name: 'Sugar Rush',
        background: '#E8962E',
        config: { "positionFrequency": 1.3, "strength": 0.6, "wrappedPositionFrequency": 0.4, "wrappedStrength": 0.6, "roughness": 0.2, "metalness": 0.3, "envMapIntensity": 1, "clearcoat": 1, "map": "candyPop", "clearcoatRoughness": 0, "transmission": 0, "flatShading": false, "wireframe": false, "waveDistort": 3, "waveCount": 3, "waveScale": 1.2, "waveSpeed": 1, "twist": 0.8, "tilt": [0.6, 0, 0.4] },
    },
    {
        name: 'Deep Signal',
        background: '#1B1F5E',
        config: { "positionFrequency": 2, "strength": 0.22, "wrappedPositionFrequency": 1.2, "wrappedStrength": 1.1, "roughness": 0.08, "metalness": 0.85, "envMapIntensity": 1.6, "clearcoat": 0.5, "map": "neonDusk", "clearcoatRoughness": 0, "transmission": 0, "flatShading": false, "wireframe": false, "spin": -0.3, "stretch": 1.15, "tilt": [0, 0, 0.5] },
    },
    {
        name: 'Ember Core',
        background: '#7A0F2E',
        config: { "positionFrequency": 0.6, "strength": 0.8, "wrappedPositionFrequency": 0.5, "wrappedStrength": 0.4, "roughness": 0.35, "metalness": 0.2, "envMapIntensity": 1, "clearcoat": 0.6, "map": "ember", "clearcoatRoughness": 0, "transmission": 0, "flatShading": false, "wireframe": false, "twist": 2.4, "waveDistort": 3.5, "waveCount": 2, "waveScale": 1.5, "waveSpeed": 2, "wavePole": 0, "stretch": 0.9, "tilt": [-0.8, 0, 0.9] },
    },
    {
        name: 'Coil Spring',
        background: '#3B5BA9',
        config: { "positionFrequency": 0.8, "strength": 0.15, "wrappedPositionFrequency": 0.5, "wrappedStrength": 0.3, "roughness": 0.15, "metalness": 0.5, "envMapIntensity": 1.2, "clearcoat": 1, "clearcoatRoughness": 0, "transmission": 0, "flatShading": false, "wireframe": false, "map": "retroGrid", "twist": 1.8, "waveDistort": 4, "waveCount": 5, "waveScale": 0.6, "waveSpeed": 1, "wavePole": 0.5, "spin": 0.35, "tilt": [0.35, 0, -0.3], "scale": 1.1 },
    },
]

let currentBlob = 0
let editing = false
let carding = false

let activeGradient = blobs[0].config.map
// sphere segments: phones get fewer so they keep their frame rate
const DEFAULT_DETAIL = matchMedia('(pointer: coarse)').matches ? 256 : 512
let activeDetail = DEFAULT_DETAIL
const activeBackground = new THREE.Color('#141518')

let loadingProgress = 0
const loadingManager = new THREE.LoadingManager()

const clock = new THREE.Clock()

const scene = new THREE.Scene()
scene.background = activeBackground
scene.visible = false

const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 1000)
// pull back on portrait screens so the blob fits the width
const cameraZ = () => 5 * Math.max(1, 0.85 / camera.aspect)
// title sized like the reference: ~20% of the visible height, capped by width on narrow screens
const textSize = () => Math.min(0.2 * visibleHeightAt(2), 0.1 * visibleWidthAt(2))
camera.position.set(0, 0, cameraZ())
scene.add(camera)

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, manager: loadingManager })
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1
renderer.setSize(innerWidth, innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.domElement.style.touchAction = 'none'
document.body.appendChild(renderer.domElement)

const controls = new OrbitControls(camera, renderer.domElement)
controls.enabled = false
controls.enableDamping = true
controls.enablePan = false

const textureLoader = new THREE.TextureLoader(loadingManager)

const gradients = {
    silverDisc: textureLoader.load('./gradients/silver-disc.png'),
    nebula: textureLoader.load('./gradients/nebula.png'),
    abyss: textureLoader.load('./gradients/abyss.png'),
    chromeWrap: textureLoader.load('./gradients/chrome-wrap.png'),
    pumpkin: textureLoader.load('./gradients/pumpkin.png'),
    prismGlass: textureLoader.load('./gradients/prism-glass.png'),
    daydream: textureLoader.load('./gradients/daydream.png'),
    oilSlick: textureLoader.load('./gradients/oil-slick.png'),
    clover: textureLoader.load('./gradients/clover.png'),
    ember: textureLoader.load('./gradients/ember.png'),
    candyPop: textureLoader.load('./gradients/candy-pop.png'),
    violetStorm: textureLoader.load('./gradients/violet-storm.png'),
    fullSpectrum: textureLoader.load('./gradients/full-spectrum.png'),
    neonDusk: textureLoader.load('./gradients/neon-dusk.png'),
    goldenHour: textureLoader.load('./gradients/golden-hour.png'),
    retroGrid: textureLoader.load('./gradients/retro-grid.png'),
    chalk: textureLoader.load('./gradients/chalk.png'),
}

// smooth gradients need no mipmaps, and without them the sphere's UV seam (u jumps 1 -> 0) can't
// pick a blurry mip level and draw a hairline
Object.values(gradients).forEach(t => {
    t.colorSpace = THREE.SRGBColorSpace
    t.generateMipmaps = false
    t.minFilter = THREE.LinearFilter
})   // colour PNGs; untagged they read as linear and wash out

// A shared blob arrives in the URL hash (see copyUrl); it is untrusted, so check its shape.
try {
    const shared = location.hash.match(/b=([^&]+)/)
    if (shared) {
        const b = JSON.parse(decodeURIComponent(atob(shared[1])))
        if (typeof b.name == 'string' && /^#[0-9a-f]{6}$/i.test(b.background) && b.config && typeof b.config == 'object') {
            b.name = b.name.slice(0, 24)
            if (!(b.config.map in gradients)) b.config.map = 'chalk'
            blobs.unshift(b)
        }
    }
} catch { /* bad link: show the presets */ }

// Editing lives at /remix?b=<draft>: the URL is rewritten on every change, so a reload brings the
// draft back. Presets are never changed; Back returns to the untouched preset the draft started from.
const ROOT = location.pathname.replace(/remix\/?$/, '')
const isRemix = () => /remix\/?$/.test(location.pathname)

function readDraft(encoded) {
    try {
        const d = JSON.parse(decodeURIComponent(atob(encoded)))
        if (typeof d.name != 'string' || !/^#[0-9a-f]{6}$/i.test(d.background) || !d.config || typeof d.config != 'object') return null
        d.name = d.name.slice(0, 24)
        if (!(d.config.map in gradients)) d.config.map = 'chalk'
        d.i = Number.isInteger(d.i) && d.i >= 0 && d.i < blobs.length ? d.i : 0
        return d
    } catch { return null }
}

function remixUrl(draft) {
    return ROOT + 'remix?b=' + encodeURIComponent(btoa(encodeURIComponent(JSON.stringify(draft))))
}

const startDraft = isRemix() ? readDraft(new URLSearchParams(location.search).get('b') || '') : null
if (isRemix() && !startDraft) history.replaceState(null, '', ROOT)
if (startDraft) currentBlob = startDraft.i

const uniforms = {
    uTime: { value: 0 },
    uPositionFrequency: { value: 1 },
    uTimeFrequency: { value: 0.4 },
    uStrength: { value: 0.3 },
    uWrappedPositionFrequency: { value: 0.5 },
    uWrappedTimeFrequency: { value: 0.12 },
    uWrappedStrength: { value: .7 },
    uTwist: { value: 0 },
    uWaveDistort: { value: 0 },
    uWaveCount: { value: 4 },
    uWaveScale: { value: 1 },
    uWaveTime: { value: 0 },
    uWaveRate: { value: 0 },
    uLoopLength: { value: 0 },
    uLoopPhase: { value: 0 },
    uWavePole: { value: 1 },
    uGooPole: { value: 1 },
}

// shape settings the shader does not own: continuous spin and vertical stretch
const shape = { spin: 0.15, stretch: 1, spinAngle: 0, tiltX: 0, tiltY: 0, tiltZ: 0, size: 0, scale: 1, waveSpeed: 1 }
const blobMaterial = new CustomShaderMaterial({
    baseMaterial: THREE.MeshPhysicalMaterial,
    vertexShader: blobVertex,
    uniforms: uniforms,
    manager: loadingManager,
    color: new THREE.Color('black'),
    metalness: 1
})

const blob = new THREE.Mesh(makeGeometry(activeDetail), blobMaterial)
blob.scale.set(0, 0, 0)   // driven from shape.size each frame
scene.add(blob)

const titles = new THREE.Group()
scene.add(titles)

// side titles fade to 20%; uPhase 0.5 is the centre slot
const makeTextMaterial = () => new THREE.ShaderMaterial({
    fragmentShader: `uniform float opacity; uniform float uPhase;
        void main(){ gl_FragColor = vec4(1.0, 1.0, 1.0, max(sin(uPhase * 3.1415926538), 0.2) * opacity); }`,
    vertexShader: textVertex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uPhase: { value: 0.5 }, uDrop: { value: 0 }, opacity: { value: 1.0 } },
})

const textObjects = blobs.map((blob, index) => {
    const myText = new Text()
    myText.text = blob.name
    myText.font = './fonts/space-grotesk-400.woff'
    myText.anchorX = "center"
    myText.anchorY = "middle"
    myText.color = "white"
    myText.fontSize = textSize()
    myText.letterSpacing = -0.05
    myText.position.set(0, 0, 2)
    myText.material = makeTextMaterial()
    myText.glyphGeometryDetail = 20
    myText.frustumCulled = false   // troika lays text out on first render; culling an unsynced text skips that forever
    titles.add(myText)
    return myText
})

window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    textObjects.forEach(text => {
        text.fontSize = textSize()
    })
    if (!editing) camera.position.z = cameraZ()
    editorView(editing && !carding)
    renderer.setSize(innerWidth, innerHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

const lights = []          // { light, folder }
const MAX_LIGHTS = 5
const ambient = new THREE.AmbientLight('#ffffff', 0)
scene.add(ambient)
let envFolder = null

// UV sphere: `segments` rings, a third more around, so the quads stay roughly square
// (turned half a turn so the gradient lands where it did on the old icosahedron, keeping presets' colours)
function makeGeometry(segments) {
    const across = Math.round(segments * 1.33)
    const geometry = new THREE.SphereGeometry(1, across, segments).rotateY(Math.PI)
    // The seam's first and last columns, and each pole row, are separate vertices that should
    // coincide but differ by float rounding (sin 2pi != 0). Triangles that don't share exact
    // positions leave dropped pixels between them: a hairline crack. Make them bit-identical.
    const pos = geometry.attributes.position
    const row = across + 1
    for (let y = 0; y <= segments; y++) {
        const first = y * row
        pos.setXYZ(first + across, pos.getX(first), pos.getY(first), pos.getZ(first))
        if (y === 0 || y === segments) for (let x = 1; x <= across; x++) pos.setXYZ(first + x, 0, y === 0 ? 1 : -1, 0)
    }
    if (segments) pos.setXYZ(0, 0, 1, 0), pos.setXYZ(segments * row, 0, -1, 0)
    return geometry
}

function setDetail(detail) {
    detail = THREE.MathUtils.clamp(Math.round(Number(detail)) || DEFAULT_DETAIL, 16, 512)
    if (detail == activeDetail) return
    activeDetail = detail
    blob.geometry.dispose()
    blob.geometry = makeGeometry(detail)
}

function loaderSetup() {
    const loader = document.getElementById('loader')
    loadingManager.onProgress = (_, loaded, total) => loadingProgress = (loaded / total) * 100
    loadingManager.onLoad = () => {
        gsap.to(loader, { opacity: 0, scale: 0, ease: 'expo.inOut', duration: 1, onComplete: () => loader.remove() })
        gsap.to(shape, { size: 1, duration: 1.4 })
        gsap.to(blobMaterial.color, { r: 1, g: 1, b: 1, duration: 1.4, ease: 'power4.in' })

        const start = startDraft ?? blobs[currentBlob]
        const background = new THREE.Color(start.background)
        gsap.to(scene.background, { r: background.r, g: background.g, b: background.b, duration: 1.4, ease: 'expo.inOut' })

        updateBlob(start.config)
        scene.visible = true
        if (startDraft) openEditor(startDraft)
    }
}

function addLights() {
    new RGBELoader(loadingManager).load('./peppermint_powerplants_1k.hdr', environmentMap => {
        environmentMap.mapping = THREE.EquirectangularReflectionMapping
        blobMaterial.envMap = environmentMap
        blobMaterial.envMapIntensity = .5
    })

    setLights(DEFAULT_LIGHTS)
}

const DEFAULT_LIGHTS = [
    { color: '#0000FF', intensity: 1.6, distance: 20, angle: 0.22, position: [1.33, -0.27, 7.13] },
    { color: '#FFFF00', intensity: 0.7, distance: 9.53, angle: 0.31, position: [-2.8, -6.67, 5.73] },
    { color: '#7600FF', intensity: 1.6, distance: 8.2, angle: 1.57, position: [1.33, -0.27, 7.13] },
]

function addSpotLight({ color, intensity, distance, angle, penumbra = 1, decay = 0, position }) {
    const light = new THREE.SpotLight(color, intensity, distance, angle, penumbra, decay)
    light.position.fromArray(position)
    scene.add(light)
    const entry = { light, folder: null }
    lights.push(entry)
    if (envFolder) lightFolder(entry)
    saveDraft()
    return entry
}

function removeSpotLight(entry) {
    scene.remove(entry.light)
    entry.light.dispose()
    entry.folder?.destroy()
    lights.splice(lights.indexOf(entry), 1)
    renumberLights()
    saveDraft()
}

// replace every spotlight with the given list (presets use the defaults; shared links carry their own)
function setLights(list) {
    ;[...lights].forEach(removeSpotLight)
    list.slice(0, MAX_LIGHTS).forEach(addSpotLight)
}

function lightConfig() {
    return lights.map(({ light }) => ({
        color: '#' + light.color.getHexString(),
        intensity: light.intensity, distance: light.distance, angle: light.angle,
        penumbra: light.penumbra, decay: light.decay, position: light.position.toArray(),
    }))
}

// shared links are untrusted: keep only well-formed lights
function cleanLights(list) {
    if (!Array.isArray(list)) return null
    const num = (v, lo, hi, d) => Number.isFinite(+v) ? THREE.MathUtils.clamp(+v, lo, hi) : d
    return list.slice(0, MAX_LIGHTS).filter(l => l && /^#[0-9a-f]{6}$/i.test(l.color) && Array.isArray(l.position)).map(l => ({
        color: l.color,
        intensity: num(l.intensity, 0, 10, 1), distance: num(l.distance, 0, 30, 10), angle: num(l.angle, 0, Math.PI / 2, 0.5),
        penumbra: num(l.penumbra, 0, 1, 1), decay: num(l.decay, 0, 2, 0),
        position: [0, 1, 2].map(k => num(l.position[k], -10, 10, 0)),
    }))
}

// ---------- Editor (opened by the ring) ----------

const editState = { name: '', background: '#000000', map: 'chalk', detail: DEFAULT_DETAIL }
const gui = setupGUI()

function setupGUI() {
    const gui = new GUI({ title: 'Blob Mixer' })
    gui.hide()

    // buttons on top, folders below; Back and Make my card live on the page, not in the panel
    const actions = {
        copyUrl,
        resetCamera,
        addLight: () => {
            if (lights.length >= MAX_LIGHTS) return toast(`Up to ${MAX_LIGHTS} spotlights`)
            addSpotLight({ color: '#ffffff', intensity: 1, distance: 10, angle: Math.PI / 4, position: [0, 3, 4] }).folder.open()
        },
    }
    gui.add(actions, 'copyUrl').name('Copy URL').domElement.classList.add('first-action')
    setupGUI.addButton = gui.add(actions, 'addLight').name('Add spotlight')
    gui.add(actions, 'resetCamera').name('Reset Camera').domElement.classList.add('last-action')

    const blobFolder = gui.addFolder('Blob').close()
    blobFolder.add(editState, 'name').name('Name').onChange(v => {
        textObjects[currentBlob].text = v
    })
    blobFolder.addColor(editState, 'background').name('Background').onChange(v => {
        scene.background.set(v)
    })

    const materialFolder = gui.addFolder('Blob Material').close()
    materialFolder.add(editState, 'map', Object.keys(gradients)).name('Gradient').onChange(value => {
        blobMaterial.map = gradients[value]
        activeGradient = value
        blobMaterial.needsUpdate = true
    })
    materialFolder.add(blobMaterial, 'roughness', 0, 1, 0.001).name('Roughness')
    materialFolder.add(blobMaterial, 'metalness', 0, 1, 0.001).name('Metalness')
    materialFolder.add(blobMaterial, 'envMapIntensity', 0, 2, 0.001).name('Environment')
    materialFolder.add(blobMaterial, 'clearcoat', 0, 1, 0.001).name('Clearcoat')
    materialFolder.add(blobMaterial, 'clearcoatRoughness', 0, 1, 0.001).name('Clearcoat Roughness')
    materialFolder.add(blobMaterial, 'transmission', 0, 1, 0.001).name('Transmission')
    materialFolder.add(blobMaterial, 'ior', 1, 2.333, 0.001).name('IOR')
    materialFolder.add(blobMaterial, 'flatShading').name('Flat Shading').onChange(() => blobMaterial.needsUpdate = true)
    materialFolder.add(blobMaterial, 'wireframe').name('Wireframe')

    const noiseFolder = gui.addFolder('Blob Noise').close()
    noiseFolder.add(uniforms.uStrength, 'value', 0, 2, 0.001).name('Strength')
    noiseFolder.add(uniforms.uPositionFrequency, 'value', 0, 2, 0.001).name('Frequency')
    noiseFolder.add(uniforms.uTimeFrequency, 'value', 0, 2, 0.001).name('Speed')

    const surfaceFolder = gui.addFolder('Blob Surface Noise').close()
    surfaceFolder.add(uniforms.uWrappedStrength, 'value', 0, 2, 0.001).name('Strength')
    surfaceFolder.add(uniforms.uWrappedPositionFrequency, 'value', 0, 2, 0.001).name('Frequency')
    surfaceFolder.add(uniforms.uWrappedTimeFrequency, 'value', 0, 2, 0.001).name('Speed')

    const shapeFolder = gui.addFolder('Blob Shape').close()
    shapeFolder.add(uniforms.uTwist, 'value', -4, 4, 0.01).name('Twist')
    shapeFolder.add(uniforms.uGooPole, 'value', 0, 1, 0.01).name('Noise Pole Amount')
    const wavesFolder = gui.addFolder('Blob Waves').close()
    wavesFolder.add(uniforms.uWaveDistort, 'value', 0, 10, 0.01).name('Distort')
    wavesFolder.add(uniforms.uWaveCount, 'value', 0, 20, 0.01).name('Number of Waves')
    wavesFolder.add(uniforms.uWaveScale, 'value', 0.01, 5, 0.01).name('Frequency')
    wavesFolder.add(shape, 'waveSpeed', 0, 6, 0.01).name('Speed')
    wavesFolder.add(uniforms.uWavePole, 'value', 0, 1, 0.01).name('Pole Amount')
    shapeFolder.add(shape, 'spin', -1.5, 1.5, 0.01).name('Spin')
    shapeFolder.add(shape, 'stretch', 0.6, 1.6, 0.01).name('Stretch')

    const geometryFolder = gui.addFolder('Blob Geometry').close()
    geometryFolder.add(shape, 'scale', 0.5, 1.5, 0.01).name('Size')
    geometryFolder.add(editState, 'detail', 16, 512, 1).name('Segments').onFinishChange(setDetail)
    geometryFolder.add(shape, 'tiltX', -Math.PI, Math.PI, 0.01).name('Rotate X')
    geometryFolder.add(shape, 'tiltY', -Math.PI, Math.PI, 0.01).name('Rotate Y')
    geometryFolder.add(shape, 'tiltZ', -Math.PI, Math.PI, 0.01).name('Rotate Z')

    gui.onChange(saveDraft)
    document.querySelector('.edit-back').addEventListener('click', () => closeEditor())
    addEventListener('popstate', () => { if (editing && !isRemix()) closeEditor(true) })
    document.querySelector('.edit-card').addEventListener('click', () => openCard())
    return gui
}

// one folder per spotlight after the buttons, then Environment last
function lightFolder(entry) {
    const { light } = entry
    const folder = gui.addFolder('Spotlight').close()
    folder.add(light, 'intensity', 0, 10, 0.01).name('Intensity')
    folder.add(light, 'angle', 0, Math.PI / 2, 0.01).name('Angle')
    folder.add(light, 'distance', 0, 30, 0.01).name('Distance')
    folder.add(light, 'penumbra', 0, 1, 0.01).name('Penumbra')
    folder.add(light, 'decay', 0, 2, 0.01).name('Decay')
    folder.add(light.position, 'x', -10, 10, 0.01).name('Pos X')
    folder.add(light.position, 'y', -10, 10, 0.01).name('Pos Y')
    folder.add(light.position, 'z', -10, 10, 0.01).name('Pos Z')
    folder.addColor(light, 'color').name('Color')
    folder.add({ remove: () => removeSpotLight(entry) }, 'remove').name('Delete spotlight')
    entry.folder = folder
    gui.$children.appendChild(envFolder.domElement)
    renumberLights()
}

function renumberLights() {
    lights.forEach((entry, i) => entry.folder?.title(`Spotlight#${i + 1}`))
}

let pushedRemix = false   // true when we added the /remix history entry (so Back can pop it)
let saveTimer = 0

function openEditor(draft) {
    if (editing || !scene.visible) return
    if (!draft && Math.abs(pos - Math.round(scroll)) > 0.08) return
    editing = true
    document.body.classList.add('editing')
    titles.visible = false
    const base = draft ?? blobs[currentBlob]
    Object.assign(editState, {
        name: base.name,
        background: base.background,
        map: base.config.map ?? activeGradient,
        detail: base.config.detail ?? activeDetail,
    })
    textObjects[currentBlob].text = base.name
    if (!draft) {
        history.pushState(null, '', remixUrl({ i: currentBlob, name: base.name, background: base.background, config: base.config }))
        pushedRemix = true
    }
    gui.controllersRecursive().forEach(c => c.updateDisplay())
    gui.show()
    controls.enabled = true
    editorView(true)
}

// on narrow screens the panel docks at the bottom: lift the blob into the free top half
function editorView(on) {
    if (on && innerWidth <= 600) camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.22, innerWidth, innerHeight)
    else camera.clearViewOffset()
}

function saveDraft() {
    if (!editing) return
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => history.replaceState(null, '', remixUrl({
        i: currentBlob, name: editState.name, background: '#' + scene.background.getHexString(), config: currentConfig(),
    })), 250)
}

// fromHistory: the browser's own back button already left /remix
function closeEditor(fromHistory) {
    if (!editing) return
    editing = false
    clearTimeout(saveTimer)
    if (!fromHistory) {
        if (pushedRemix) history.back()
        else history.replaceState(null, '', ROOT)
    }
    pushedRemix = false
    // the preset was never touched: put it back on screen
    textObjects[currentBlob].text = blobs[currentBlob].name
    setCurrent(currentBlob)
    document.body.classList.remove('editing')
    titles.visible = true
    gui.hide()
    controls.enabled = false
    editorView(false)
    resetCamera()
}

function resetCamera() {
    gsap.to(camera.position, { x: 0, y: 0, z: cameraZ(), duration: 1, ease: 'power3.inOut', onUpdate: () => camera.lookAt(0, 0, 0) })
    controls.target.set(0, 0, 0)
}

function currentConfig() {
    return {
        positionFrequency: uniforms.uPositionFrequency.value,
        timeFrequency: uniforms.uTimeFrequency.value,
        strength: uniforms.uStrength.value,
        wrappedPositionFrequency: uniforms.uWrappedPositionFrequency.value,
        wrappedTimeFrequency: uniforms.uWrappedTimeFrequency.value,
        wrappedStrength: uniforms.uWrappedStrength.value,
        twist: uniforms.uTwist.value,
        waveDistort: uniforms.uWaveDistort.value,
        waveCount: uniforms.uWaveCount.value,
        waveScale: uniforms.uWaveScale.value,
        waveSpeed: shape.waveSpeed,
        wavePole: uniforms.uWavePole.value,
        gooPole: uniforms.uGooPole.value,
        spin: shape.spin,
        stretch: shape.stretch,

        roughness: blobMaterial.roughness,
        metalness: blobMaterial.metalness,
        envMapIntensity: blobMaterial.envMapIntensity,
        clearcoat: blobMaterial.clearcoat,
        clearcoatRoughness: blobMaterial.clearcoatRoughness,
        transmission: blobMaterial.transmission,
        ior: blobMaterial.ior,
        tilt: [shape.tiltX, shape.tiltY, shape.tiltZ],
        lights: lightConfig(),
        ambient: ambient.intensity,
        scale: shape.scale,
        flatShading: blobMaterial.flatShading,
        wireframe: blobMaterial.wireframe,
        map: activeGradient,
        detail: activeDetail,
    }
}

function copyUrl() {
    const url = location.origin + remixUrl({ i: currentBlob, name: editState.name, background: '#' + scene.background.getHexString(), config: currentConfig() })
    history.replaceState(null, '', url)
    navigator.clipboard?.writeText(url).catch(() => { })
    toast('Link copied. Open it to get this blob back.')
}

function toast(message) {
    const el = document.getElementById('toast')
    el.textContent = message
    gsap.fromTo(el, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .3 })
    gsap.to(el, { opacity: 0, delay: 2.2, duration: .4 })
}

// ---------- Scroll: free scroll with a slow pull to the nearest blob ----------
// `scroll` is in blob slots (one slot = half the viewport width). Wheel and drag move it directly;
// each frame it is pulled a little towards the nearest whole slot, so a small nudge springs back
// and anything past halfway lands on the next blob. Everything on screen chases `scroll` with
// its own lag: titles slide, then roll flat a beat later; the blob turns slower still.

let scroll = 0
let current = 0           // nearest whole slot, may run past the blob count
let pos = 0               // where the titles currently are, in slots (lags scroll)
let spin = 0              // blob turn from scrolling
const mouse = { x: 0, y: 0, sx: 0, sy: 0 }
let phases = null         // per-title roll phase, lags behind the scroll
const lag = (rate, dt) => 1 - Math.exp(-rate * dt)   // frame-rate independent lerp factor

function setupScroll() {
    const slotPx = () => innerWidth * 0.5
    const move = px => {
        if (editing || carding || !scene.visible) return
        scroll += px / slotPx()
        const nearest = Math.round(scroll)
        if (nearest != current) {
            current = nearest
            setCurrent(((current % blobs.length) + blobs.length) % blobs.length)
        }
    }

    window.addEventListener('wheel', event => {
        if (event.target.closest?.('.lil-gui')) return
        const d = event.deltaMode == 1 ? (event.deltaX + event.deltaY) * 33 : event.deltaX + event.deltaY
        move(THREE.MathUtils.clamp(d, -100, 100))
    }, { passive: true })

    let touch = null
    renderer.domElement.addEventListener('touchstart', e => touch = e.touches[0], { passive: true })
    renderer.domElement.addEventListener('touchmove', e => {
        const t = e.touches[0]
        move(((touch.clientX - t.clientX) + (touch.clientY - t.clientY)) * 2)
        touch = t
    }, { passive: true })

    window.addEventListener('keydown', e => {
        if (editing || carding || e.target.closest?.('input, textarea')) return
        if (['ArrowRight', 'ArrowDown', ' '].includes(e.key)) move((current + 1 - scroll) * slotPx())
        if (['ArrowLeft', 'ArrowUp'].includes(e.key)) move((current - 1 - scroll) * slotPx())
    })

    window.addEventListener('pointermove', e => {
        mouse.x = e.clientX / innerWidth * 2 - 1
        mouse.y = e.clientY / innerHeight * 2 - 1
    })
}

function updateCarousel(dt) {
    // slow pull towards the nearest blob (about 0.6 of the gap per second)
    scroll += (current - scroll) * lag(0.6, dt)

    const m = lag(3, dt)
    mouse.sx += (mouse.x - mouse.sx) * m
    mouse.sy += (mouse.y - mouse.sy) * m

    pos += (scroll - pos) * lag(3, dt)

    // the blob turns half a turn per slot and kicks round at each switch, lagging well behind
    spin += (-Math.PI * (scroll + current) - spin) * lag(2, dt)
    uniforms.uWaveRate.value = shape.waveSpeed * 0.1
    // while the card records, time stands still and the loop phase drives the motion (see captureCardFrame)
    const looping = uniforms.uLoopLength.value > 0
    if (!looping) {
        shape.spinAngle += shape.spin * dt
        uniforms.uWaveTime.value += uniforms.uWaveRate.value * dt
    }
    const sway = looping ? Math.sin(uniforms.uLoopPhase.value) * 0.25 : 0   // one full sine: ends where it starts
    blob.rotation.set((looping ? 0 : mouse.sy * 0.1) + shape.tiltX, spin + shape.spinAngle + sway + shape.tiltY, shape.tiltZ)
    const size = shape.size * shape.scale
    blob.scale.set(size, size * shape.stretch, size)

    const n = textObjects.length
    const width = visibleWidthAt(2)
    const spacing = width * 0.5
    // the blob drifts against the titles' lag, so it trails the motion
    const trail = THREE.MathUtils.clamp((pos - scroll) * spacing * 0.5, -0.1, 0.1)
    blob.position.x += (-mouse.sx * 0.02 + trail - blob.position.x) * lag(3, dt)
    titles.position.y += (-mouse.sy * 0.03 - titles.position.y) * m
    const first = !phases
    phases ??= []
    textObjects.forEach((text, i) => {
        // where this title should be, in slots from the centre, wrapped to the nearest copy
        let d = i - scroll
        d -= Math.round(d / n) * n
        let shown = i - pos
        shown -= Math.round(shown / n) * n
        const centred = Math.round(scroll + d) == Math.round(scroll)
        // the centred title rolls over a wider range, so it stays readable longer as it leaves
        const phase = centred ? (0.5 - d + 0.7) / 2.4 : (0.5 - d + 0.5) / 2
        phases[i] = first ? phase : phases[i] + (phase - phases[i]) * lag(3, dt)
        const u = text.material.uniforms
        u.uPhase.value = phases[i]
        u.uDrop.value = width * 0.04 * 0.35
        text.visible = Math.abs(shown) < 3
        text.position.x = shown * spacing - mouse.sx * (centred ? 0.05 : 0.01)
    })
}

function visibleHeightAt(z) {
    return 2 * (cameraZ() - z) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
}

function visibleWidthAt(z) {
    return visibleHeightAt(z) * camera.aspect
}

function setCurrent(next) {
    currentBlob = next
    const background = new THREE.Color(blobs[next].background)
    gsap.to(scene.background, { r: background.r, g: background.g, b: background.b, duration: 0.9, ease: 'power2.out' })
    updateBlob(blobs[next].config)
}

// blob changes settle like a heavily damped spring: quick start, long soft finish
const SETTLE = { duration: 1.4, ease: 'power3.out' }

function updateBlob(config) {
    const progressBar = document.querySelector('.progress-bar .progress')
    if (currentBlob == 0) gsap.fromTo(progressBar, { scaleX: 0 }, { scaleX: (currentBlob + 1) / textObjects.length, duration: 1 })
    else gsap.to(progressBar, { scaleX: (currentBlob + 1) / textObjects.length, duration: 1 })

    if (config.positionFrequency !== undefined) gsap.to(uniforms.uPositionFrequency, { value: config.positionFrequency, ...SETTLE })
    if (config.timeFrequency !== undefined) gsap.to(uniforms.uTimeFrequency, { value: config.timeFrequency, ...SETTLE })
    if (config.strength !== undefined) gsap.to(uniforms.uStrength, { value: config.strength, ...SETTLE })
    if (config.wrappedPositionFrequency !== undefined) gsap.to(uniforms.uWrappedPositionFrequency, { value: config.wrappedPositionFrequency, ...SETTLE })
    if (config.wrappedTimeFrequency !== undefined) gsap.to(uniforms.uWrappedTimeFrequency, { value: config.wrappedTimeFrequency, ...SETTLE })
    if (config.wrappedStrength !== undefined) gsap.to(uniforms.uWrappedStrength, { value: config.wrappedStrength, ...SETTLE })
    // shape settings default to "plain blob" so older configs and shared links still load
    gsap.to(uniforms.uTwist, { value: config.twist ?? 0, ...SETTLE })
    gsap.to(uniforms.uWaveDistort, { value: config.waveDistort ?? 0, ...SETTLE })
    gsap.to(uniforms.uWaveCount, { value: config.waveCount ?? 4, ...SETTLE })
    gsap.to(uniforms.uWaveScale, { value: config.waveScale ?? 1, ...SETTLE })
    gsap.to(uniforms.uWavePole, { value: config.wavePole ?? 1, ...SETTLE })
    gsap.to(uniforms.uGooPole, { value: config.gooPole ?? 1, ...SETTLE })
    const [tiltX, tiltY, tiltZ] = Array.isArray(config.tilt) ? config.tilt.map(Number) : [0, 0, 0]
    gsap.to(shape, { spin: config.spin ?? 0.15, stretch: config.stretch ?? 1, tiltX: tiltX || 0, tiltY: tiltY || 0, tiltZ: tiltZ || 0, scale: config.scale ?? 1, waveSpeed: config.waveSpeed ?? 1, ...SETTLE })
    gsap.to(blobMaterial, { ior: config.ior ?? 1.5, ...SETTLE })

    if (config.roughness !== undefined) gsap.to(blobMaterial, { roughness: config.roughness, ...SETTLE })
    if (config.metalness !== undefined) gsap.to(blobMaterial, { metalness: config.metalness, ...SETTLE })
    if (config.envMapIntensity !== undefined) gsap.to(blobMaterial, { envMapIntensity: config.envMapIntensity, ...SETTLE })
    if (config.clearcoat !== undefined) gsap.to(blobMaterial, { clearcoat: config.clearcoat, ...SETTLE })
    if (config.clearcoatRoughness !== undefined) gsap.to(blobMaterial, { clearcoatRoughness: config.clearcoatRoughness, ...SETTLE })
    if (config.transmission !== undefined) gsap.to(blobMaterial, { transmission: config.transmission, ...SETTLE })

    setDetail(config.detail ?? DEFAULT_DETAIL)
    setLights(cleanLights(config.lights) ?? DEFAULT_LIGHTS)
    gsap.to(ambient, { intensity: THREE.MathUtils.clamp(+config.ambient || 0, 0, 3), ...SETTLE })
    if (config.flatShading !== undefined) blobMaterial.flatShading = config.flatShading
    if (config.wireframe !== undefined) blobMaterial.wireframe = config.wireframe
    if (config.map !== undefined) {
        blobMaterial.map = gradients[config.map]
        activeGradient = config.map
    }
    blobMaterial.needsUpdate = true
}

// ---------- Magnetic ring ----------

function setupRing() {
    const ring = document.querySelector('.circle')
    const toX = gsap.quickTo(ring, 'x', { duration: 0.8, ease: 'elastic.out(1, 0.35)' })
    const toY = gsap.quickTo(ring, 'y', { duration: 0.8, ease: 'elastic.out(1, 0.35)' })

    window.addEventListener('pointermove', e => {
        if (e.pointerType == 'touch') return
        const r = ring.getBoundingClientRect()
        // centre without the magnet offset, so the pull does not feed back on itself
        const cx = r.left + r.width / 2 - gsap.getProperty(ring, 'x')
        const cy = r.top + r.height / 2 - gsap.getProperty(ring, 'y')
        const dx = e.clientX - cx, dy = e.clientY - cy
        const near = Math.hypot(dx, dy) < r.width * 0.9
        toX(near ? dx * 0.4 : 0)
        toY(near ? dy * 0.4 : 0)
        ring.classList.toggle('hot', near)
    })
    ring.addEventListener('click', () => openEditor())
    ring.addEventListener('keydown', e => (e.key == 'Enter' || e.key == ' ') && openEditor())
}

// ---------- "Make my card": rendering ring, then GIF + PNG ----------

// the GIF is one seamless loop: CARD_FRAMES frames, CARD_DELAY ms apart
const CARD_W = 480, CARD_H = 680, CARD_FRAMES = 60, CARD_DELAY = 50
const cardCanvas = document.createElement('canvas')
cardCanvas.width = CARD_W
cardCanvas.height = CARD_H
const cardCtx = cardCanvas.getContext('2d', { willReadFrequently: true })
let recording = null

// whose card it is: defaults to me, visitors can put their own name on it (kept in localStorage)
const cardOwner = {
    name: localStorage.getItem('cardName') || 'Aayush Chouhan',
    line: localStorage.getItem('cardLine') ?? 'Creative developer',
}

function setupCard() {
    const card = document.getElementById('card')
    const form = card.querySelector('.card-form')
    form.name.value = cardOwner.name
    form.line.value = cardOwner.line
    form.addEventListener('submit', e => {
        e.preventDefault()
        cardOwner.name = form.name.value.trim().slice(0, 28) || 'Aayush Chouhan'
        cardOwner.line = form.line.value.trim().slice(0, 40)
        form.name.value = cardOwner.name
        localStorage.setItem('cardName', cardOwner.name)
        localStorage.setItem('cardLine', cardOwner.line)
        if (!recording) renderCard()
    })
    card.querySelector('[data-act=back]').addEventListener('click', () => {
        card.hidden = true
        carding = false
        titles.visible = !editing
        editorView(editing)
        URL.revokeObjectURL(card.querySelector('img').src)
    })
}

const shownName = () => editing ? editState.name : blobs[currentBlob].name

function blobNumber() {
    let h = 0
    for (const ch of JSON.stringify(currentConfig()) + shownName()) h = (h * 31 + ch.charCodeAt(0)) >>> 0
    return String(h % 10000).padStart(4, '0')
}

function drawCard(source, number) {
    const ctx = cardCtx
    const pad = 28
    ctx.fillStyle = '#' + scene.background.getHexString()
    ctx.fillRect(0, 0, CARD_W, CARD_H)

    // blob, cropped square from the middle of the canvas, above the text
    // (no gradients on the card: GIF palettes turn them into bands)
    const s = Math.min(source.width, source.height) * 0.78
    ctx.drawImage(source, (source.width - s) / 2, (source.height - s) / 2, s, s, 20, 34, CARD_W - 40, CARD_W - 40)

    ctx.fillStyle = '#fff'
    ctx.textBaseline = 'alphabetic'
    ctx.font = '500 13px space_grotesk'
    ctx.textAlign = 'left'
    ctx.fillText('BLOB MIXER', pad, pad + 10)
    ctx.textAlign = 'right'
    ctx.fillText(`Nº ${number}`, CARD_W - pad, pad + 10)

    // blob name, as large as fits the width
    ctx.textAlign = 'left'
    const name = shownName()
    let size = 64
    ctx.font = `500 ${size}px space_grotesk`
    while (ctx.measureText(name).width > CARD_W - pad * 2 && size > 28) ctx.font = `500 ${--size}px space_grotesk`
    ctx.fillText(name, pad - 2, CARD_H - 150)

    ctx.globalAlpha = 0.5
    ctx.fillRect(pad, CARD_H - 128, CARD_W - pad * 2, 1)
    ctx.globalAlpha = 1

    ctx.font = '500 18px space_grotesk'
    ctx.fillText(cardOwner.name, pad, CARD_H - 98)
    ctx.globalAlpha = 0.75
    ctx.font = '14px space_grotesk'
    ctx.fillText(cardOwner.line, pad, CARD_H - 77)
    ctx.textAlign = 'right'
    ctx.fillText('Blob Mixer by Aayush Chouhan', CARD_W - pad, CARD_H - 98)
    ctx.fillText('github.com/aayushchouhan24', CARD_W - pad, CARD_H - 77)
    ctx.globalAlpha = 0.5
    ctx.textAlign = 'left'
    ctx.font = '11px space_grotesk'
    ctx.fillText('Clone of Blobmixer by 14islands', pad, CARD_H - pad)
    ctx.globalAlpha = 1
}

async function openCard() {
    if (carding) return
    carding = true
    await document.fonts.load('20px space_grotesk')
    document.getElementById('card').hidden = false
    titles.visible = false
    editorView(false)
    renderCard()
}

// record the frames again (also used when the name changes)
function renderCard() {
    const card = document.getElementById('card')
    card.classList.add('rendering')
    setRenderProgress(0)
    recording = { frames: [], number: blobNumber(), png: null }
    uniforms.uLoopLength.value = CARD_FRAMES * CARD_DELAY / 1000
}

// called from tick() right after render, while the WebGL buffer still holds the frame
function captureCardFrame() {
    if (!recording || recording.frames.length >= CARD_FRAMES) return
    drawCard(renderer.domElement, recording.number)
    if (!recording.frames.length) cardCanvas.toBlob(b => recording.png = b, 'image/png')
    recording.frames.push(cardCtx.getImageData(0, 0, CARD_W, CARD_H).data)
    setRenderProgress(recording.frames.length / CARD_FRAMES * 0.5)
    if (recording.frames.length == CARD_FRAMES) {
        uniforms.uLoopLength.value = 0   // back to live motion; the loop's start point is where it left off
        uniforms.uLoopPhase.value = 0
        encodeCard(recording)
    }
}

async function encodeCard(rec) {
    const gif = GIFEncoder()
    // GIF frames hold 256 colours, which bands smooth shading. One palette for every frame keeps the
    // colours steady through the loop; ordered dithering hides the steps without shimmering.
    const palette = quantize(paletteSample(rec.frames), 256)
    for (let i = 0; i < rec.frames.length; i++) {
        const index = applyPalette(dither(rec.frames[i]), palette)
        // frames already form a closed loop, so play them straight through, forever (repeat: 0)
        gif.writeFrame(index, CARD_W, CARD_H, i ? { delay: CARD_DELAY } : { palette, delay: CARD_DELAY, repeat: 0 })
        setRenderProgress(0.5 + (i + 1) / rec.frames.length * 0.5)
        await new Promise(r => setTimeout(r))
    }
    gif.finish()
    while (!rec.png) await new Promise(r => setTimeout(r, 20))

    const card = document.getElementById('card')
    const gifUrl = URL.createObjectURL(new Blob([gif.bytes()], { type: 'image/gif' }))
    card.querySelector('img').src = gifUrl
    const name = `aayush-blob-${rec.number}`
    Object.assign(card.querySelector('[data-act=gif]'), { href: gifUrl, download: name + '.gif' })
    const pngLink = card.querySelector('[data-act=png]')
    URL.revokeObjectURL(pngLink.href)
    Object.assign(pngLink, { href: URL.createObjectURL(rec.png), download: name + '.png' })
    card.classList.remove('rendering')
    recording = null
}

// every 6th frame, every 3rd pixel: enough to pick a palette that fits the whole loop
function paletteSample(frames) {
    const picked = frames.filter((_, i) => i % 6 == 0)
    const px = CARD_W * CARD_H
    const out = new Uint8ClampedArray(picked.length * Math.ceil(px / 3) * 4)
    let o = 0
    for (const f of picked) for (let p = 0; p < px; p += 3, o += 4) out.set(f.subarray(p * 4, p * 4 + 4), o)
    return out.subarray(0, o)
}

// 4x4 Bayer ordered dither: nudges each pixel by a fixed pattern before it snaps to the palette
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v / 16 - 0.47) * 14)
function dither(frame) {
    const out = new Uint8ClampedArray(frame.length)
    // the card's flat background (top-left pixel) stays clean: dither only shading
    const br = frame[0], bg = frame[1], bb = frame[2]
    for (let y = 0, p = 0; y < CARD_H; y++) {
        const row = (y & 3) * 4
        for (let x = 0; x < CARD_W; x++, p += 4) {
            const flat = frame[p] == br && frame[p + 1] == bg && frame[p + 2] == bb
            const d = flat ? 0 : BAYER[row + (x & 3)]
            out[p] = frame[p] + d
            out[p + 1] = frame[p + 1] + d
            out[p + 2] = frame[p + 2] + d
            out[p + 3] = 255
        }
    }
    return out
}

function setRenderProgress(p) {
    const ring = document.querySelector('#card .progress-ring circle')
    ring.style.strokeDashoffset = String(1 - p)
    document.querySelector('#card .percent').textContent = Math.round(p * 100) + '%'
}

// ---------- Loop ----------

function tick() {
    const dt = Math.min(clock.getDelta(), 1 / 20)
    if (!uniforms.uLoopLength.value) uniforms.uTime.value += dt
    if (recording) uniforms.uLoopPhase.value = Math.PI * 2 * recording.frames.length / CARD_FRAMES
    updateCarousel(dt)
    if (controls.enabled) controls.update()
    renderer.render(scene, camera)
    captureCardFrame()

    const loader = document.querySelector('#loader p')
    if (loader) loader.innerText = `Loading: ${Math.round(loadingProgress)}%`

    window.requestAnimationFrame(tick)
}

loaderSetup()
addLights()
envFolder = gui.addFolder('Environment').close()
envFolder.add(ambient, 'intensity', 0, 3, 0.01).name('Ambient')
lights.forEach(lightFolder)
setupScroll()
setupRing()
setupCard()
tick()
