precision highp float;

#include blobShape.glsl

void main() {
    // neighbours about a tenth of a 512-segment quad away: fine enough for sharp folds
    csm_Normal = blobNormal(normalize(csm_Position), 0.5 / 512.0);
    csm_Position = displace(csm_Position);
}
