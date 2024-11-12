import * as THREE from 'three'
import GUI from 'lil-gui'

import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

import { Text } from 'troika-three-text'

import CustomShaderMaterial from 'three-custom-shader-material/vanilla'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

import blobVertex from './shaders/blob/vertex.glsl'
import textVertex from './shaders/text/vertex.glsl'

import gsap from 'gsap'


const blobs = [
    {
        name: 'Color Fusion',
        config: { "positionFrequency": 1, "timeFrequency": 0.4, "strength": 0.3, "wrappedPositionFrequency": 0.5, "wrappedTimeFrequency": 0.12, "wrappedStrength": 0.7, "roughness": 1, "metalness": 0, "envMapIntensity": 0.5, "clearcoat": 0, "clearcoatRoughness": 0, "transmission": 0, "flatShading": false, "wireframe": false, "map": "cosmicFusion" },
    },
    {
        name: 'Purple Mirror',
        config: { "positionFrequency": 0.584, "timeFrequency": 0.519, "strength": 0.276, "wrappedPositionFrequency": 0.899, "wrappedTimeFrequency": 0.455, "wrappedStrength": 1.266, "roughness": 0, "metalness": 1, "envMapIntensity": 2, "clearcoat": 0, "clearcoatRoughness": 0, "transmission": 0, "flatShading": false, "wireframe": false, "map": "purpleRain" },
    },
    {
        name: 'Alien Goo',
        config: { "positionFrequency": 1.022, "timeFrequency": 0.341, "strength": 0.99, "wrappedPositionFrequency": 0.378, "wrappedTimeFrequency": 0.227, "wrappedStrength": 0.341, "roughness": 0.292, "metalness": 0.73, "envMapIntensity": 0.86, "clearcoat": 1, "clearcoatRoughness": 0, "transmission": 0, "flatShading": false, "wireframe": false, "map": "rainbow" },
    },
]


class Experience {
    constructor() {
        this.current = 0
        this.isAnimating = false
        this.activeGradient = 'cd'

        this.clock = new THREE.Clock()
        this.scene = new THREE.Scene()
        this.scene.background = new THREE.Color('#8D5CFF')
        this.camera = this.createCamera()
        this.renderer = this.createRenderer()
        this.controls = this.createControls()

        this.spotLights = this.addLights()

        this.uniforms = this.createUniforms()
        this.gradients = this.loadGradients()
        this.material = this.createBlobMaterial()
        this.blob = this.createBlob()

        this.textMaterial = this.createTextMaterial()
        this.textObjects = this.createTextObjects()


        this.setupGUI()
        this.updateBlob(blobs[this.current].config)

        this.tick()
        this.wheelMove()
        this.windowResize()
    }

    createCamera = () => {
        const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 1000)
        camera.position.set(0, 0, 5)
        this.scene.add(camera)
        return camera
    }

    createRenderer = () => {
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1
        renderer.setSize(innerWidth, innerHeight)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        document.body.appendChild(renderer.domElement)
        return renderer
    }

    createControls = () => {
        const controls = new OrbitControls(this.camera, this.renderer.domElement)
        controls.enableZoom = false
        controls.enablePan = false
        controls.enableDamping = true
        return controls
    }

    addLights = () => {
        new RGBELoader().load('./peppermint_powerplants_1k.hdr', environmentMap => {
            environmentMap.mapping = THREE.EquirectangularReflectionMapping
            this.material.envMap = environmentMap
            this.material.envMapIntensity = .5
        })

        const spotLight1 = this.createSpotLight('#0000FF', 5.00, 20, .22, new THREE.Vector3(1.33, -.27, 7.13))
        const spotLight2 = this.createSpotLight('#FFFF00', 0.70, 9.53, 0.31, new THREE.Vector3(-2.80, -6.67, 5.73))
        const spotLight3 = this.createSpotLight('#7600FF', 5.00, 8.20, 1.57, new THREE.Vector3(1.33, -0.27, 7.13))

        return [spotLight1, spotLight2, spotLight3]
    }

    createSpotLight = (color, intensity, distance, angle, position, helper = false) => {
        const spotLight = new THREE.SpotLight(color, intensity, distance, angle, 1, 0)
        spotLight.position.copy(position)
        this.scene.add(spotLight)
        if (helper) this.scene.add(new THREE.SpotLightHelper(spotLight, color))
        return spotLight
    }

    createUniforms = () => ({
        uTime: { value: 0 },
        uPositionFrequency: { value: 1 },
        uTimeFrequency: { value: 0.4 },
        uStrength: { value: 0.3 },
        uWrappedPositionFrequency: { value: 0.5 },
        uWrappedTimeFrequency: { value: 0.12 },
        uWrappedStrength: { value: .7 },
    })

    loadGradients = () => {
        const textureLoader = new THREE.TextureLoader()
        return {
            cd: textureLoader.load('./gradients/cd.png'),
            cosmicFusion: textureLoader.load('./gradients/cosmic-fusion.png'),
            deepOcean: textureLoader.load('./gradients/deep-ocean.png'),
            foil: textureLoader.load('./gradients/foil.png'),
            halloween: textureLoader.load('./gradients/halloween.png'),
            hologram: textureLoader.load('./gradients/hologram.png'),
            imaginarium: textureLoader.load('./gradients/imaginarium.png'),
            iridescent: textureLoader.load('./gradients/iridescent.png'),
            luckyDay: textureLoader.load('./gradients/lucky-day.png'),
            passion: textureLoader.load('./gradients/passion.png'),
            pinkFloyd: textureLoader.load('./gradients/pink-floyd.png'),
            purpleRain: textureLoader.load('./gradients/purple-rain.png'),
            rainbow: textureLoader.load('./gradients/rainbow.png'),
            sirens: textureLoader.load('./gradients/sirens.png'),
            sunsetVibes: textureLoader.load('./gradients/sunset-vibes.png'),
            synthwave: textureLoader.load('./gradients/synthwave.png'),
            white: textureLoader.load('./gradients/white.png'),
        }
    }

    createBlobMaterial = () => new CustomShaderMaterial({
        baseMaterial: THREE.MeshPhysicalMaterial,
        vertexShader: blobVertex,
        uniforms: this.uniforms,
    })

    createBlob = () => {
        const geometry = mergeVertices(new THREE.IcosahedronGeometry(1, 128))
        geometry.computeTangents()
        const blob = new THREE.Mesh(geometry, this.material)
        this.scene.add(blob)
        return blob
    }

    createTextObjects = () => {

        return blobs.map((blob, index) => {
            const myText = new Text()
            myText.text = blob.name
            myText.font = 'aften_screen.woff'
            myText.anchorX = "center"
            myText.anchorY = "middle"
            myText.color = "white"
            myText.fontSize = innerWidth / 4000
            myText.letterSpacing = -0.06
            myText.position.set(index * (innerWidth / 2), 0, 2)
            myText.material = this.textMaterial.clone()
            myText.glyphGeometryDetail = 20
            myText.transparent = true
            this.scene.add(myText)
            return myText
        })
    }

    createTextMaterial = () => new THREE.ShaderMaterial({
        fragmentShader: 'void main(){gl_FragColor = vec4(1.0);}',
        vertexShader: textVertex,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
            direction: { value: 1 },
            progress: { value: 0.0 },
            color: { value: new THREE.Color(0xffffff) },
            opacity: { value: 1.0 }
        },

    })

    setupGUI = () => {
        const gui = new GUI({ width: 325 })

        gui.add(this, 'copyConfig').name('Copy Config')

        const wobbleFolder = gui.addFolder('Wobble').close()
        wobbleFolder.add(this.uniforms.uPositionFrequency, 'value', 0, 2, 0.001).name('Position Frequency')
        wobbleFolder.add(this.uniforms.uTimeFrequency, 'value', 0, 2, 0.001).name('Time Frequency')
        wobbleFolder.add(this.uniforms.uStrength, 'value', 0, 2, 0.001).name('Strength')

        const wrappedWobbleFolder = gui.addFolder('Wrapped Wobble').close()
        wrappedWobbleFolder.add(this.uniforms.uWrappedPositionFrequency, 'value', 0, 2, 0.001).name('Wrapped Position Frequency')
        wrappedWobbleFolder.add(this.uniforms.uWrappedTimeFrequency, 'value', 0, 2, 0.001).name('Wrapped Time Frequency')
        wrappedWobbleFolder.add(this.uniforms.uWrappedStrength, 'value', 0, 2, 0.001).name('Wrapped Strength')

        const materialFolder = gui.addFolder('Material').close()
        materialFolder.add({ map: 'white' }, 'map', Object.keys(this.gradients)).name('Texture').onChange(value => {
            this.material.map = this.gradients[value]
            this.activeGradient = value
            this.material.needsUpdate = true
        })
        materialFolder.add(this.material, 'roughness', 0, 1, 0.001).name('Roughness')
        materialFolder.add(this.material, 'metalness', 0, 1, 0.001).name('Metalness')
        materialFolder.add(this.material, 'envMapIntensity', 0, 2, 0.001).name('Env Map')
        materialFolder.add(this.material, 'clearcoat', 0, 1, 0.001).name('Clearcoat')
        materialFolder.add(this.material, 'clearcoatRoughness', 0, 1, 0.001).name('Clearcoat Roughness')
        materialFolder.add(this.material, 'transmission', 0, 1, 0.001).name('Transmission')
        materialFolder.add(this.material, 'flatShading').name('Flat Shading')
        materialFolder.add(this.material, 'wireframe').name('Wireframe')

    }

    tick = () => {
        const elapsedTime = this.clock.getElapsedTime()
        this.uniforms.uTime.value = elapsedTime
        this.controls.update()
        this.renderer.render(this.scene, this.camera)
        window.requestAnimationFrame(this.tick)
    }

    wheelMove = (event) => {
        window.addEventListener('wheel', (event) => {
            if (this.isAnimating) return
            this.isAnimating = true
            const direction = Math.sign(event.deltaY)
            const next = (this.current + direction + this.textObjects.length) % this.textObjects.length

            const updateTextUniforms = (text, dir, progress) => {
                text.material.uniforms.progress.value = progress
                text.material.uniforms.direction.value = dir
            }

            const animateText = (text, xPosition, progressValue, duration) => {
                gsap.to(text.material.uniforms.progress, { value: progressValue, duration })
                gsap.to(text.position, { x: xPosition, duration })
            }

            const nextText = this.textObjects[next]
            const currentText = this.textObjects[this.current]

            updateTextUniforms(nextText, direction, 0)
            nextText.position.x = direction * 3

            updateTextUniforms(currentText, direction, 0)

            animateText(currentText, -direction * 3, 0.5, 1)
            animateText(nextText, 0, 0.5, 1)

            gsap.to(currentText.material.uniforms.progress, {
                value: 0.5,
                duration: 1,
                onComplete: () => this.isAnimating = false
            })

            gsap.to(this.blob.rotation, {
                y: this.blob.rotation.y + Math.PI * 4 * -direction,
                ease: 'expo',
                duration: 1,
            })

            this.updateBlob(blobs[next].config)

            this.current = next
        })
    }

    windowResize = () => {
        window.addEventListener('resize', () => {
            this.textObjects.forEach(text => {
                text.fontSize = innerWidth / 4000
            })
            this.camera.aspect = innerWidth / innerHeight
            this.camera.updateProjectionMatrix()
            this.renderer.setSize(innerWidth, innerHeight)
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        })
    }

    updateBlob = (config) => {
        gsap.to(this.material.uniforms.uPositionFrequency, { value: config.positionFrequency, duration: 1 })
        gsap.to(this.material.uniforms.uTimeFrequency, { value: config.timeFrequency, duration: 1 })
        gsap.to(this.material.uniforms.uStrength, { value: config.strength, duration: 1 })
        gsap.to(this.material.uniforms.uWrappedPositionFrequency, { value: config.wrappedPositionFrequency, duration: 1 })
        gsap.to(this.material.uniforms.uWrappedTimeFrequency, { value: config.wrappedTimeFrequency, duration: 1 })
        gsap.to(this.material.uniforms.uWrappedStrength, { value: config.wrappedStrength, duration: 1 })

        gsap.to(this.material, { roughness: config.roughness, duration: 1 })
        gsap.to(this.material, { metalness: config.metalness, duration: 1 })
        gsap.to(this.material, { envMapIntensity: config.envMapIntensity, duration: 1 })
        gsap.to(this.material, { clearcoat: config.clearcoat, duration: 1 })
        gsap.to(this.material, { clearcoatRoughness: config.clearcoatRoughness, duration: 1 })
        gsap.to(this.material, { transmission: config.transmission, duration: 1 })

        setTimeout(() => {
            this.material.flatShading = config.flatShading
            this.material.wireframe = config.wireframe
            this.material.map = this.gradients[config.map]
            this.activeGradient = config.map
            this.material.needsUpdate = true
        }, .4)
    }

    copyConfig = () => {
        const config = {
            positionFrequency: this.material.uniforms.uPositionFrequency.value,
            timeFrequency: this.material.uniforms.uTimeFrequency.value,
            strength: this.material.uniforms.uStrength.value,
            wrappedPositionFrequency: this.material.uniforms.uWrappedPositionFrequency.value,
            wrappedTimeFrequency: this.material.uniforms.uWrappedTimeFrequency.value,
            wrappedStrength: this.material.uniforms.uWrappedStrength.value,

            roughness: this.material.roughness,
            metalness: this.material.metalness,
            envMapIntensity: this.material.envMapIntensity,
            clearcoat: this.material.clearcoat,
            clearcoatRoughness: this.material.clearcoatRoughness,
            transmission: this.material.transmission,
            flatShading: this.material.flatShading,
            wireframe: this.material.wireframe,
            map: this.activeGradient,
        }

        navigator.clipboard.writeText(JSON.stringify(config))
    }
}

new Experience()