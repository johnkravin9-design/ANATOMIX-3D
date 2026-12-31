import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

export const URL = `${import.meta.env.BASE_URL}models/ecorche.meshopt.glb`
const HIGHLIGHT = new THREE.MeshStandardMaterial({ color: '#ffab1f', emissive: '#5a3500' })

export default function Model({ layers, selected, isolate, hidden, onPick, onReady }) {
  const { scene } = useGLTF(URL, true, true) // enable Draco and Meshopt support
  const invalidate = useThree((s) => s.invalidate)

  const parts = useMemo(() => {
    const list = []
    scene.traverse((o) => {
      if (!o.isMesh) return
      // details sit on the mesh or on a parent node
      let n = o
      while (n && !n.userData.layer) n = n.parent
      if (!n) return
      o.userData.info = n.userData
      o.userData.original ??= o.material
      list.push(o)
    })
    return list
  }, [scene])

  if (!parts.length) throw new Error('The 3D file loaded, but no tagged anatomical meshes were found. Check the GLB asset and its metadata.')

  useEffect(() => { onReady(parts.map((p) => p.userData.info)) }, [parts, onReady])

  useEffect(() => {
    for (const p of parts) {
      const { name, layer } = p.userData.info
      const on = name === selected
      p.visible = isolate && selected ? on : layers[layer] && !hidden.includes(name)
      p.material = on ? HIGHLIGHT : p.userData.original
    }
    invalidate()
  }, [parts, layers, selected, isolate, hidden])

  return (
    <primitive
      object={scene}
      position={[0, -0.87, 0]}
      onClick={(e) => {
        e.stopPropagation()
        if (e.delta > 8) return
        // the ray also hits hidden meshes, so take the first visible one
        const hit = e.intersections.find((i) => i.object.visible && i.object.userData.info)
        if (hit) onPick(hit.object.userData.info.name)
      }}
    />
  )
}
