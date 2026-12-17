// Title roll. uPhase is this title's place in the strip, lagging behind the scroll:
// 0.5 = centred and flat, 0 / 1 = one slot left / right. Between them the word rolls one full
// turn around its horizontal axis, with a twist along the word that peaks a quarter of the way.
// Away from the centre the word also shrinks and drops a little.
uniform float uPhase;
uniform float uDrop;   // how far a side title sinks, in world units

#define PI 3.1415926538

vec3 rotateAxis(vec3 p, vec3 axis, float angle) {
    return mix(dot(axis, p) * axis, p, cos(angle)) + cross(axis, p) * sin(angle);
}

void main() {
    float t = clamp(uPhase, 0.0, 1.0);
    float side = cos(PI * t);   // +1 at the left slot, 0 centred, -1 at the right slot

    float roll = -sign(side) * pow(sin(PI * t), 1.5) * 2.0 * PI;
    float twirl = sin(uv.x - 0.5) * pow(sin(2.0 * PI * t), 2.0) * 4.0;
    vec3 pos = rotateAxis(position, vec3(1.0, 0.0, 0.0), roll + twirl);

    float shrink = side * side * 0.33;
    pos *= 1.0 - shrink;
    pos.y -= shrink * uDrop;
    pos.x -= side * 0.02;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
