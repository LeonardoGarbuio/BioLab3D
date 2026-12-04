import { useEffect, useMemo } from 'react'
import { SphereGeometry } from 'three'
import type { SpecimenId } from './content'

function OrganicShape({ position, scale, color, seed }: {
  position: [number, number, number]
  scale: [number, number, number]
  color: string
  seed: number
}) {
  const geometry = useMemo(() => {
    const shape = new SphereGeometry(1, 28, 20)
    const points = shape.attributes.position
    for (let index = 0; index < points.count; index++) {
      const x = points.getX(index)
      const y = points.getY(index)
      const z = points.getZ(index)
      const bump = Math.sin(x * 12 + y * 9 + seed) * Math.cos(z * 15 - y * 6) * 0.055
      points.setXYZ(index, x * (1 + bump), y * (1 + bump), z * (1 + bump))
    }
    shape.computeVertexNormals()
    return shape
  }, [seed])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh position={position} scale={scale} castShadow receiveShadow>
      <primitive object={geometry} attach="geometry" />
      <meshStandardMaterial color={color} roughness={0.91} />
    </mesh>
  )
}

const eyes: [number, number, number][] = [
  [-0.53, 0.29, 0.29], [0.12, 0.43, 0.26], [0.55, 0.21, 0.37], [-0.33, 0.12, 0.53],
  [0.39, -0.18, 0.49], [0.16, 0.5, -0.12], [-0.55, 0.28, -0.38], [0.62, 0.04, -0.35],
]

export function SpecimenModel({ id }: { id: SpecimenId }) {
  if (id === 'batata') return (
    <group rotation={[0.13, -0.28, -0.13]}>
      <OrganicShape position={[0, 0, 0]} scale={[0.85, 0.53, 0.56]} color="#bd8e45" seed={4} />
      {eyes.map(([x, y, z], index) => (
        <group key={index} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh scale={[1.12, 1, 1]}>
            <sphereGeometry args={[0.052, 9, 7]} />
            <meshStandardMaterial color="#72512e" roughness={1} />
          </mesh>
          <mesh position={[0.012, 0.023, 0.011]}>
            <sphereGeometry args={[0.022, 8, 6]} />
            <meshStandardMaterial color="#e3bc77" />
          </mesh>
        </group>
      ))}
    </group>
  )

  if (id === 'gengibre') return (
    <group rotation={[0, 0.12, -0.16]}>
      <OrganicShape position={[-0.24, 0, 0]} scale={[0.69, 0.28, 0.37]} color="#c19a6f" seed={2} />
      <OrganicShape position={[0.35, 0.05, 0.02]} scale={[0.46, 0.26, 0.35]} color="#d0a77b" seed={3} />
      <group position={[0.52, 0.04, -0.35]} rotation={[0, 0.68, 0.22]}>
        <OrganicShape position={[0, 0, 0]} scale={[0.59, 0.24, 0.26]} color="#b89068" seed={5} />
      </group>
      <group position={[-0.21, 0.12, 0.34]} rotation={[0, -0.85, 0.2]}>
        <OrganicShape position={[0, 0, 0]} scale={[0.48, 0.22, 0.21]} color="#d1ad81" seed={7} />
      </group>
      {[-0.73, -0.48, -0.1, 0.2, 0.53].map((x, index) => (
        <mesh key={x} position={[x, index === 4 ? 0.06 : 0.02, 0.002]} rotation={[0, Math.PI / 2, 0]} scale={index === 0 ? 0.66 : 1}>
          <torusGeometry args={[0.256, 0.009, 6, 32]} />
          <meshStandardMaterial color="#99704b" roughness={1} />
        </mesh>
      ))}
    </group>
  )

  return (
    <group rotation={[0.07, -0.19, -0.15]}>
      <OrganicShape position={[-0.11, 0, 0]} scale={[0.98, 0.3, 0.28]} color="#81543d" seed={11} />
      <OrganicShape position={[0.58, 0.014, 0]} scale={[0.49, 0.192, 0.183]} color="#865c45" seed={11} />
      <mesh position={[-0.98, 0.015, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.12, 0.17, 0.11, 18]} />
        <meshStandardMaterial color="#ebdfbe" roughness={0.83} />
      </mesh>
      {Array.from({ length: 28 }, (_, index) => {
        const x = -0.89 + (index % 14) * 0.126
        const angle = index * 2.39
        const radius = Math.sqrt(Math.max(0, 1 - ((x + 0.1) / 1.15) ** 2)) * 0.281
        return (
          <mesh key={index} position={[x, Math.cos(angle) * radius, Math.sin(angle) * radius]} scale={[3, 0.36, 1]}>
            <sphereGeometry args={[0.026, 6, 6]} />
            <meshStandardMaterial color={index % 3 ? '#9e6e52' : '#634333'} roughness={1} />
          </mesh>
        )
      })}
    </group>
  )
}
