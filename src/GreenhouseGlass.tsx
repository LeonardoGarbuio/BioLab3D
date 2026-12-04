import { useEffect, useMemo } from 'react'
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Vector2 } from 'three'
import type { Point } from './LabScene'

export type GlassPane = {
  at: Point
  width: number
  height: number
  rotate?: Point
  color?: string
  roof?: boolean
  panes?: readonly [number, number]
  top?: readonly [number, number]
}

const vertex = `
varying vec2 paneUV;
varying vec3 worldPosition;
varying vec3 worldNormal;
void main() {
  paneUV = uv;
  worldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
  worldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const fragment = `
uniform vec3 tint;
uniform vec2 panelCount;
uniform float roofing;
varying vec2 paneUV;
varying vec3 worldPosition;
varying vec3 worldNormal;

void main() {
  vec3 eye = normalize(cameraPosition - worldPosition);
  vec3 n = normalize(worldNormal);
  float facing = dot(n, eye);
  n *= facing < 0.0 ? -1.0 : 1.0;
  float grazing = pow(1.0 - abs(facing), 2.4);
  vec3 reflected = reflect(-eye, n);

  vec2 grid = paneUV * panelCount;
  vec2 panel = fract(grid);
  vec2 edgeDistance = min(panel, 1.0 - panel);
  vec2 softEdge = clamp(fwidth(grid), vec2(0.001), vec2(0.023));
  vec2 edgeMask = 1.0 - smoothstep(vec2(0.006), vec2(0.022) + softEdge, edgeDistance);
  float edge = max(edgeMask.x, edgeMask.y);

  vec3 reflectedSky = mix(vec3(0.39, 0.58, 0.69), vec3(0.79, 0.91, 0.96), smoothstep(-0.3, 0.65, reflected.y));
  float skyShape = 0.5 + 0.5 * sin(reflected.x * 13.0 + reflected.z * 9.0 + reflected.y * 2.5);
  float skyGlint = smoothstep(0.81, 1.0, skyShape) * (0.38 + 0.62 * grazing);
  float lean = panel.y + panel.x * 0.29 + reflected.x * 0.095;
  float sheen = exp(-pow((lean - 0.69) * 9.5, 2.0));
  float narrowSheen = exp(-pow((lean - 0.79) * 32.0, 2.0));
  float reflection = sheen * 0.10 + narrowSheen * 0.095 + skyGlint * 0.08;
  float facingTint = mix(0.16, 0.235, roofing);

  vec3 color = mix(tint, reflectedSky, 0.29 + grazing * 0.36);
  color = mix(color, vec3(0.87, 0.97, 1.0), clamp(edge * 0.42 + reflection * 3.0, 0.0, 0.72));
  float alpha = clamp(facingTint + grazing * 0.19 + reflection + edge * 0.15, 0.0, 0.55);
  gl_FragColor = vec4(color, alpha);
  #include <colorspace_fragment>
}
`

export function GreenhouseGlass({
  at, width, height, rotate, color = '#8bbdc4', roof = false, panes = [1, 1], top,
}: GlassPane) {
  const [columns, rows] = panes
  const left = top?.[0]
  const right = top?.[1]
  const uniforms = useMemo(() => ({
    tint: { value: new Color(color) },
    panelCount: { value: new Vector2(columns, rows) },
    roofing: { value: Number(roof) },
  }), [color, columns, rows, roof])
  const cutPane = useMemo(() => {
    if (left === undefined || right === undefined) return null
    const half = width / 2
    const pane = new BufferGeometry()
    pane.setAttribute('position', new Float32BufferAttribute([-half, 0, 0, half, 0, 0, half, right, 0, -half, left, 0], 3))
    pane.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
    pane.setIndex([0, 1, 2, 0, 2, 3])
    pane.computeVertexNormals()
    return pane
  }, [left, right, width])
  useEffect(() => () => cutPane?.dispose(), [cutPane])

  return (
    <mesh position={[...at]} rotation={rotate && [...rotate]} geometry={cutPane ?? undefined}>
      {!cutPane && <planeGeometry args={[width, height]} />}
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms}
        side={DoubleSide} transparent depthWrite={false} toneMapped={false} forceSinglePass />
    </mesh>
  )
}
