// Shared by the blob's vertex and fragment shaders: one definition of the shape.
uniform float uTime;
uniform float uPositionFrequency;
uniform float uTimeFrequency;
uniform float uStrength;

uniform float uWrappedPositionFrequency;
uniform float uWrappedTimeFrequency;
uniform float uWrappedStrength;

uniform float uTwist;            // radians of twist around Y per unit of height

// surface waves: rings that wrap round the blob, bent by noise
uniform float uWaveDistort;      // strength (squared, so small values stay subtle)
uniform float uWaveCount;        // rings from pole to pole
uniform float uWaveScale;        // size of the noise that bends the rings
uniform float uWaveTime;         // advanced from JS by the wave speed
uniform float uWavePole;         // 1 = waves reach the poles, 0 = only round the middle
uniform float uGooPole;          // same for the main noise


#include perlinNoise3d.glsl

// Card GIF loop: time stands still and the noise is sampled round a circle instead, so the
// last frame flows into the first. The circle is as long as `rate` would travel in uLoopLength.
uniform float uLoopLength;   // seconds; 0 = live
uniform float uLoopPhase;    // 0..2pi over the loop
uniform float uWaveRate;     // wave time per second

vec3 loopOffset(float rate) {
    float r = rate * 1.7320508 * uLoopLength / 6.2831853;   // time moves along (1,1,1): sqrt(3) per unit
    return r * vec3(cos(uLoopPhase) - 1.0, sin(uLoopPhase), 0.0);
}

float getBlob(vec3 position) {

    vec3 wrappedPosition = position;
    wrappedPosition += perlinNoise3d(position * uWrappedPositionFrequency + uTime * uWrappedTimeFrequency + loopOffset(uWrappedTimeFrequency)) * uWrappedStrength;

    return perlinNoise3d(wrappedPosition * uPositionFrequency + uTime * uTimeFrequency + loopOffset(uTimeFrequency)) * uStrength;
}



// 1 round the middle, 0 at the poles
float band(float y) {
    return sin(smoothstep(-1.0, 1.0, y) * 3.1415926538);
}

// Every displacement lives here, so the neighbour points used for the normal see the same shape.
vec3 displace(vec3 p) {
    float a = p.y * uTwist;
    float c = cos(a), s = sin(a);
    vec3 q = vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);

    float b = band(q.y);
    float goo = getBlob(q) * mix(b, 1.0, uGooPole);

    // the ring phase climbs with height; noise bends it, and x/z pick sin/cos so rings spiral round
    float bend = perlinNoise3d(q * uWaveScale + uWaveTime + loopOffset(uWaveRate));
    float phase = (q.y + bend) * 3.1415926538 * uWaveCount;
    float waves = (q.x * sin(phase) + q.z * cos(phase)) * 0.01 * uWaveDistort * uWaveDistort;

    return p + normalize(p) * (goo + waves * mix(b, 1.0, uWavePole));
}

// surface normal of the displaced blob at rest-sphere point p.
// Centred differences: the result does not depend on which helper axis builds the tangent,
// so there is no crease where that choice flips.
vec3 blobNormal(vec3 p, float shift) {
    vec3 t = normalize(abs(p.x) > abs(p.z) ? vec3(-p.y, p.x, 0.0) : vec3(0.0, -p.z, p.y));
    vec3 b = cross(p, t);
    vec3 du = displace(p + shift * t) - displace(p - shift * t);
    vec3 dv = displace(p + shift * b) - displace(p - shift * b);
    // b = p x t makes t x b = p, so this already faces outward; flipping it by dot(n, p)
    // would crease every fold that leans past vertical
    return normalize(cross(du, dv));
}
