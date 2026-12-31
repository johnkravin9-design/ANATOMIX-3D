import React, { Suspense, useMemo, useRef, useState } from "react";
import { Canvas, useLoader } from "@react-three/fiber";
import { OrbitControls, Html, Bounds, Center } from "@react-three/drei";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "meshoptimizer";
import * as THREE from "three";

const MODEL_URL = `${import.meta.env.BASE_URL}models/ecorche.meshopt.glb`;

function AnatomyModel({ query, layer, onSelect }) {
  const gltf = useLoader(GLTFLoader, MODEL_URL, loader => {
    loader.setMeshoptDecoder(MeshoptDecoder);
  });
  const scene = gltf.scene;
  const meshes = useMemo(() => {
    const found = [];
    scene.traverse(object => {
      if (object.isMesh) found.push(object);
    });
    return found;
  }, [scene]);

  const q = query.trim().toLowerCase();
  return (
    <Center>
      <primitive object={scene} />
      {meshes.map((mesh, i) => {
        const name = (mesh.name || `Unnamed structure ${i + 1}`).replaceAll("_", " ");
        const matches = q && name.toLowerCase().includes(q);
        const visibleByLayer =
          layer === "all" ||
          (layer === "skeleton" && /bone|skull|vertebr|rib|stern|pelvi|femur|tibia|fibula|humer|radius|ulna|carpal|metacarp|phal|patella|clavicle|scapula/i.test(name)) ||
          (layer === "muscles" && /muscle|musculus/i.test(name));
        return (
          <mesh key={`${mesh.uuid}-${i}`} visible={visibleByLayer}
            geometry={mesh.geometry} position={mesh.position} rotation={mesh.rotation}
            scale={mesh.scale} onClick={e => { e.stopPropagation(); onSelect(name); }}>
            <meshStandardMaterial color={matches ? "#f3c969" : "#d8d5c9"}
              transparent={Boolean(q && !matches)} opacity={q && !matches ? 0.12 : 1}
              roughness={0.82} metalness={0.02} />
          </mesh>
        );
      })}
    </Center>
  );
}

function ModelScene(props) {
  return <Canvas camera={{ position: [0, 0, 5], fov: 42 }} dpr={[1, 1.5]}
    gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}>
    <color attach="background" args={["#0b1730"]} />
    <ambientLight intensity={1.25} />
    <directionalLight position={[4, 6, 5]} intensity={2.1} />
    <directionalLight position={[-4, 2, -3]} intensity={0.8} />
    <Suspense fallback={<Html center><div className="loading">Loading anatomical model…</div></Html>}>
      <Bounds fit clip observe margin={1.15}>
        <AnatomyModel {...props} />
      </Bounds>
    </Suspense>
    <OrbitControls makeDefault enableDamping dampingFactor={0.08}
      minDistance={1.2} maxDistance={15} />
  </Canvas>;
}

export default function App() {
  const [layer, setLayer] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [failed, setFailed] = useState(false);
  const [quiz, setQuiz] = useState(false);

  return <main className="app">
    <header className="topbar">
      <div><div className="brand">ANATOMIX <span>3D</span></div>
        <p>Explore the Human Body. Understand Medicine.</p></div>
      <button className="quiz" onClick={() => setQuiz(v => !v)}>{quiz ? "Close quiz" : "Start quiz"}</button>
    </header>
    <section className="viewer" aria-label="Interactive 3D anatomy viewer">
      {!failed && <ModelScene layer={layer} query={query} onSelect={setSelected} />}
      {failed && <div className="failure">
        <h2>The 3D model could not be loaded.</h2>
        <p>Check that <code>/models/ecorche.meshopt.glb</code> exists in the published site and that the model decoder is available.</p>
        <button onClick={() => { setFailed(false); window.location.reload(); }}>Retry</button>
      </div>}
      <ModelErrorBoundary onError={() => setFailed(true)} />
    </section>
    <section className="controls">
      <div className="tabs">
        <button className={layer === "all" ? "active" : ""} onClick={() => setLayer("all")}>All structures</button>
        <button className={layer === "skeleton" ? "active" : ""} onClick={() => setLayer("skeleton")}>Skeleton</button>
        <button className={layer === "muscles" ? "active" : ""} onClick={() => setLayer("muscles")}>Muscles</button>
      </div>
      <input value={query} onChange={e => setQuery(e.target.value)}
        placeholder="Search visible structure names…" aria-label="Search anatomical structures" />
      {selected && <div className="selected"><strong>Selected structure:</strong> {selected}
        <button onClick={() => setSelected("")}>Clear</button></div>}
      {quiz && <div className="quizbox"><strong>Identification practice</strong>
        <p>Select a structure on the 3D model. Use search to locate named meshes. Quiz questions and validated explanations will be added with the educational content release.</p></div>}
      <p className="notice">Educational model only. Mesh names and anatomical interpretation require expert review; not for clinical diagnosis.</p>
    </section>
  </main>;
}

class ModelErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: false }; }
  static getDerivedStateFromError() { return { error: true }; }
  componentDidCatch(error) { console.error("ANATOMIX 3D model error:", error); this.props.onError?.(error); }
  render() { return this.state.error ? null : this.props.children; }
}