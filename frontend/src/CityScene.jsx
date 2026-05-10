import { useRef, useMemo, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Html } from '@react-three/drei'
import * as THREE from 'three'

const EXT_COLORS = {
  py: '#3b82f6',
  js: '#eab308', jsx: '#eab308', ts: '#3b82f6', tsx: '#3b82f6',
  md: '#f1f5f9', txt: '#f1f5f9',
  png: '#22c55e', jpg: '#22c55e', jpeg: '#22c55e', gif: '#22c55e', svg: '#22c55e', webp: '#22c55e',
  mp4: '#ef4444', mov: '#ef4444', avi: '#ef4444', mkv: '#ef4444',
  pdf: '#f97316',
  zip: '#a855f7', tar: '#a855f7', gz: '#a855f7',
  json: '#06b6d4', yaml: '#06b6d4', yml: '#06b6d4', toml: '#06b6d4',
  html: '#f97316', css: '#818cf8',
}

function fileColor(ext) {
  return EXT_COLORS[ext] || '#6b7280'
}

function buildHeight(size) {
  return Math.max(0.2, Math.log2((size || 1) + 1) * 0.4)
}

function Building({ node, isHighlighted, onClick }) {
  const meshRef = useRef()
  const height = buildHeight(node.size)
  const color = fileColor(node.extension)

  useFrame((_, delta) => {
    if (!meshRef.current) return
    const mat = meshRef.current.material
    if (isHighlighted) {
      mat.emissiveIntensity = 0.6 + Math.sin(Date.now() * 0.004) * 0.4
    } else {
      mat.emissiveIntensity = 0
    }
  })

  return (
    <mesh
      ref={meshRef}
      position={[node._x, height / 2, node._z]}
      onClick={(e) => { e.stopPropagation(); onClick(node) }}
      castShadow
    >
      <boxGeometry args={[0.6, height, 0.6]} />
      <meshStandardMaterial
        color={color}
        emissive={isHighlighted ? color : '#000000'}
        emissiveIntensity={0}
        roughness={0.4}
        metalness={0.3}
      />
    </mesh>
  )
}

function Platform({ node, onClick }) {
  const size = Math.max(2, Math.sqrt(node.child_count || 1) * 1.2)
  return (
    <mesh
      position={[node._x, -0.05, node._z]}
      onClick={(e) => { e.stopPropagation(); onClick(node) }}
      receiveShadow
    >
      <boxGeometry args={[size, 0.1, size]} />
      <meshStandardMaterial color="#1e293b" roughness={0.9} metalness={0.1} />
    </mesh>
  )
}

function City({ nodes, edges, highlightedIds, onNodeClick }) {
  const positioned = useMemo(() => {
    if (!nodes.length) return []

    const dirs = nodes.filter(n => n.type === 'Directory')
    const files = nodes.filter(n => n.type === 'File')

    // Position directories in a spiral
    const dirMap = {}
    dirs.forEach((d, i) => {
      const angle = i * 2.5
      const radius = Math.sqrt(i) * 5
      dirMap[d.id] = { x: Math.cos(angle) * radius, z: Math.sin(angle) * radius }
    })

    // Build parent map from edges
    const parentOf = {}
    edges.forEach(e => { parentOf[e.target] = e.source })

    return nodes.map(n => {
      if (n.type === 'Directory') {
        const pos = dirMap[n.id] || { x: 0, z: 0 }
        return { ...n, _x: pos.x, _z: pos.z }
      }
      // File: offset near parent dir
      const parentId = parentOf[n.id]
      const parentPos = dirMap[parentId] || { x: 0, z: 0 }
      const angle = Math.random() * Math.PI * 2
      const r = Math.random() * 1.5 + 0.4
      return {
        ...n,
        _x: parentPos.x + Math.cos(angle) * r,
        _z: parentPos.z + Math.sin(angle) * r,
      }
    })
  }, [nodes, edges])

  const highlightSet = useMemo(() => new Set(highlightedIds), [highlightedIds])

  return (
    <>
      {positioned.filter(n => n.type === 'Directory').map(n => (
        <Platform key={n.id} node={n} onClick={onNodeClick} />
      ))}
      {positioned.filter(n => n.type === 'File').map(n => (
        <Building
          key={n.id}
          node={n}
          isHighlighted={highlightSet.has(n.id)}
          onClick={onNodeClick}
        />
      ))}
    </>
  )
}

function SceneSetup() {
  const { camera } = useThree()
  useEffect(() => {
    camera.position.set(20, 20, 20)
    camera.lookAt(0, 0, 0)
  }, [camera])
  return null
}

export default function CityScene({ nodes, edges, highlightedIds, onNodeClick }) {
  return (
    <Canvas shadows camera={{ fov: 60, near: 0.1, far: 1000 }}>
      <SceneSetup />
      <ambientLight intensity={0.4} />
      <directionalLight position={[20, 40, 20]} intensity={1.2} castShadow />
      <pointLight position={[-10, 10, -10]} intensity={0.5} color="#6366f1" />
      <fog attach="fog" args={['#0a0a0f', 60, 200]} />

      <City
        nodes={nodes}
        edges={edges}
        highlightedIds={highlightedIds}
        onNodeClick={onNodeClick}
      />

      <OrbitControls
        makeDefault
        enablePan
        enableZoom
        enableRotate
        minDistance={2}
        maxDistance={150}
      />

      {/* Ground grid */}
      <gridHelper args={[200, 80, '#1e293b', '#0f172a']} position={[0, -0.12, 0]} />
    </Canvas>
  )
}
