import { Component, Suspense, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import Model from './Model.jsx'
import { BONES } from './bones.js'
import './style.css'

// Match a mesh name to a group of study notes. Order matters.
const RULES = [
  ['mandible', /mandible/], ['cervical', /cervical vertebra|^atlas$|^axis$/], ['thoracic', /thoracic vertebra/],
  ['lumbar', /lumbar vertebra/], ['sacrum', /sacrum|coccyx/], ['sternum', /sternum|manubrium|xiphoid/],
  ['ribs', /\brib\b/], ['clavicle', /clavicle/], ['scapula', /scapula/], ['humerus', /humerus/],
  ['radius', /radius/], ['ulna', /\bulna\b/],
  ['foot', /talus|calcaneus|navicular|cuboid|cuneiform|metatarsal|toe/],
  ['hand', /scaphoid|lunate|triquetr|pisiform|trapezi|capitate|hamate|metacarpal|finger|thumb/],
  ['hip', /hip bone/], ['femur', /femur/], ['patella', /patella/], ['tibia', /tibia/], ['fibula', /fibula/],
  ['skull', /frontal|parietal|occipital|temporal|sphenoid|ethmoid|maxilla|zygomatic|nasal bone|lacrimal|palatine|vomer|concha/],
]
const keyOf = (info) => info && info.layer === 'skeleton' && info.tissue === 'bone'
  ? RULES.find(([, re]) => re.test(info.name.toLowerCase()))?.[0] : undefined

const LAYERS = ['skeleton', 'deep muscles', 'superficial muscles']
const ROWS = [['location', 'Location'], ['fn', 'Function'], ['blood', 'Blood supply'], ['nerve', 'Nerve supply'], ['clinical', 'Clinical significance'], ['nursing', 'Nursing considerations']]

class Catch extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error: String(error?.message || error) } }
  componentDidCatch() { this.props.onError() }
  render() {
    return this.state.error
      ? <p className="status">The 3D view failed.<br /><small>{this.state.error}</small></p>
      : this.props.children
  }
}

function App() {
  const [parts, setParts] = useState([])
  const [failed, setFailed] = useState(false)
  const [layers, setLayers] = useState({ skeleton: true, 'deep muscles': false, 'superficial muscles': false })
  const [selected, setSelected] = useState(null)
  const [isolate, setIsolate] = useState(false)
  const [hidden, setHidden] = useState([])
  const [query, setQuery] = useState('')
  const [quiz, setQuiz] = useState(null) // { target, right, total, msg }

  const info = parts.find((p) => p.name === selected)
  const notes = BONES[keyOf(info)]
  const keys = [...new Set(parts.map(keyOf).filter(Boolean))]
  const next = (not) => { let k; do k = keys[Math.floor(Math.random() * keys.length)]; while (k === not && keys.length > 1); return k }
  const matches = query.length > 1
    ? [...new Set(parts.filter((p) => p.name.toLowerCase().includes(query.toLowerCase())).map((p) => p.name))].slice(0, 8) : []

  const show = (name) => {
    const p = parts.find((x) => x.name === name)
    setLayers((l) => ({ ...l, [p.layer]: true }))
    setHidden((h) => h.filter((n) => n !== name))
    setSelected(name); setQuery('')
  }
  const onPick = (name) => {
    if (!quiz) return setSelected(name)
    const k = keyOf(parts.find((p) => p.name === name))
    const ok = k === quiz.target
    setQuiz({
      target: next(quiz.target), right: quiz.right + (ok ? 1 : 0), total: quiz.total + 1,
      msg: ok ? `Correct: ${name}.` : `Not quite: you tapped ${name}.`,
    })
  }
  const toggleQuiz = () => {
    setSelected(null); setIsolate(false); setHidden([])
    if (quiz) return setQuiz(null)
    setLayers({ skeleton: true, 'deep muscles': false, 'superficial muscles': false })
    setQuiz({ target: next(), right: 0, total: 0, msg: '' })
  }

  return (
    <main>
      <header>
        <h1>Anatomix 3D</h1>
        <button onClick={toggleQuiz} disabled={!keys.length}>{quiz ? 'End quiz' : 'Start quiz'}</button>
      </header>
      <div className="stage">
        {!parts.length && !failed && <p className="status">Loading model…</p>}
        <Catch onError={() => setFailed(true)}>
          <Canvas frameloop="demand" dpr={[1, 1.5]} camera={{ position: [0, 0, 2.8], fov: 40 }}>
            <hemisphereLight args={['#ffffff', '#33415c', 1.6]} />
            <directionalLight position={[3, 4, 5]} intensity={1.4} />
            <Suspense fallback={null}>
              <Model layers={layers} selected={quiz ? null : selected} isolate={isolate} hidden={hidden} onPick={onPick} onReady={setParts} />
            </Suspense>
            <OrbitControls minDistance={0.25} maxDistance={5} zoomToCursor />
          </Canvas>
        </Catch>
      </div>
      <section aria-live="polite">
        {quiz ? <>
          <p>{quiz.msg}</p>
          <h2>Tap: {BONES[quiz.target].name}</h2>
          <p>Score {quiz.right} of {quiz.total}</p>
        </> : <>
          <div className="row">
            {LAYERS.map((l) => <button key={l} aria-pressed={layers[l]} onClick={() => setLayers({ ...layers, [l]: !layers[l] })}>{l}</button>)}
          </div>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search bones and muscles" aria-label="Search bones and muscles" />
          <div className="row">{matches.map((n) => <button key={n} onClick={() => show(n)}>{n}</button>)}</div>
          {info && <>
            <h2>{info.name}</h2>
            <div className="row">
              <button aria-pressed={isolate} onClick={() => setIsolate(!isolate)}>Isolate</button>
              <button onClick={() => { setHidden([...hidden, selected]); setSelected(null); setIsolate(false) }}>Hide</button>
              <button onClick={() => { setSelected(null); setIsolate(false) }}>Clear</button>
            </div>
            {notes
              ? <><p>Notes for: {notes.name}</p><dl>{ROWS.map(([k, label]) => <div key={k}><dt>{label}</dt><dd>{notes[k]}</dd></div>)}</dl></>
              : <p>No study notes for this structure yet.</p>}
          </>}
          {hidden.length > 0 && <button onClick={() => setHidden([])}>Show hidden ({hidden.length})</button>}
          <p className="note">Model: <a href="https://github.com/Charleeh/ecorche">Écorché</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Based on BodyParts3D, © The Database Center for Life Science, CC BY 4.0, and Z-Anatomy by Gauthier Kervyn, CC BY-SA 4.0. For learning, not clinical use.</p>
        </>}
      </section>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<App />)
