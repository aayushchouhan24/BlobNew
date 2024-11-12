import gsap from 'gsap'
import * as THREE from 'three'
import { Text } from 'troika-three-text'

class App {
    scene = new THREE.Scene()
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100000)
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    
    material = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        uniforms: {
            direction: { value: 1 },
            progress: { value: 0.0 },
            color: { value: new THREE.Color(0xffffff) },
            opacity: { value: 1.0 }
        },
        vertexShader: `
            uniform float progress;
            uniform float direction;

            #define PI 3.1415926538

            vec3 rotateAxis(vec3 p, vec3 axis, float angle) {
                return mix(dot(axis, p) * axis, p, cos(angle)) + cross(axis, p) * sin(angle);
            }

            void main() {
                vec3 pos = position;

                float twirlPeriod = sin(progress * PI * 2.);

                float rotateAngle = -direction * pow(sin(progress * PI), 1.5) * PI * 2.;

                float twirlAngle = -sin(uv.x - 0.5) * pow(twirlPeriod, 2.0) * -4.;

                float twirlRotate = rotateAngle + twirlAngle;

                pos = rotateAxis(pos, vec3(1.0, 0.0, 0.0), twirlRotate);

                gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
            }
        `,
        fragmentShader: `
            uniform float progress;
            uniform vec3 color;
            uniform float opacity;
            #define PI 3.1415926538
            void main() {
                gl_FragColor.rgba = vec4(color, opacity);
            }
        `
    })
    texts = ['Fomosphere', 'Discobrain', 'Cyberfly', 'TwisterToy']
    textObjects = this.texts.map((text, index) => {
        const myText = new Text()
        myText.text = text
        myText.font = 'aften_screen.woff'
        myText.anchorX = 'center'
        myText.anchorY = 'middle'
        myText.color = 'white'
        myText.fontSize = 100
        myText.letterSpacing = -0.06
        myText.position.set(index * (innerWidth / 2), 0, 100)
        myText.material = this.material.clone()
        myText.glyphGeometryDetail = 20
        myText.transparent = true
        this.scene.add(myText)
        return myText
    })
    current = 0
    isAnimating = false

    constructor() {
        this.camera.position.z = 2
        this.renderer.setSize(window.innerWidth, window.innerHeight)
        document.body.appendChild(this.renderer.domElement)
        
        window.addEventListener('wheel', this.handleWheel)
        this.cubeGeometry = new THREE.BoxGeometry(300, 300, 300)
        this.cubeMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00 })
        this.newCube = new THREE.Mesh(this.cubeGeometry, this.cubeMaterial)
        this.newCube.position.set(0, 0, -200)
        this.scene.add(this.newCube)
        this.animate()
        window.addEventListener('resize', this.onWindowResize)
        this.onWindowResize()
    }

    handleWheel = (event) => {
        if (this.isAnimating) return
        this.isAnimating = true
        const direction = Math.sign(event.deltaY)
        const next = (this.current + direction + this.textObjects.length) % this.textObjects.length

        const nextText = this.textObjects[next]
        const currentText = this.textObjects[this.current]

        nextText.material.uniforms.opacity.value = 1
        nextText.material.uniforms.progress.value = 0
        nextText.material.uniforms.direction.value = direction
        nextText.position.x = direction * (innerWidth / 2) + direction * 100

        currentText.material.uniforms.progress.value = 0
        currentText.material.uniforms.direction.value = direction

        gsap.to(currentText.material.uniforms.progress, {
            value: 0.5,
            duration: 1,
            onComplete: () => {
                this.isAnimating = false
            }
        })

        gsap.to(nextText.material.uniforms.progress, {
            value: 0.5,
            duration: 1,
        })

        gsap.to(nextText.position, { x: 0, duration: 1 })
        gsap.to(currentText.position, { x: (innerWidth / 2) * -direction, duration: 1 })

        this.current = next
    }

    onWindowResize = () => {
        const width = window.innerWidth
        const height = window.innerHeight
        this.renderer.setSize(width, height)
        this.camera.aspect = width / height
        this.camera.fov = (180 * (2 * Math.atan(height / 2 / 800))) / Math.PI
        this.camera.position.set(0, 0, 800)
        this.camera.updateProjectionMatrix()
    }

    animate = () => {
        this.newCube.rotation.x += 0.01
        this.newCube.rotation.y += 0.01
        requestAnimationFrame(this.animate)
        this.renderer.render(this.scene, this.camera)
    }
}

new App()