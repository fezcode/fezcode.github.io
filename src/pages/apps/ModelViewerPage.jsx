import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment';
import { TeapotGeometry } from 'three/examples/jsm/geometries/TeapotGeometry';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader';
import {
  ArrowLeftIcon,
  UploadSimpleIcon,
  DownloadSimpleIcon,
  ArrowsClockwiseIcon,
  SunIcon,
  MoonIcon,
  GridFourIcon,
  CrosshairIcon,
  ShuffleIcon,
  ArrowCounterClockwiseIcon,
} from '@phosphor-icons/react';
import Seo from '../../components/Seo';
import StudioSurface from '../../components/studio/StudioSurface';
import StudioFlow from '../../components/studio/StudioFlow';
import StudioShapes from '../../components/studio/StudioShapes';
import { useToast } from '../../hooks/useToast';
import '../../styles/StudioApp.css';
import './ModelViewer.css';

const BACKDROPS = [
  { id: 'daylight', label: 'Daylight', hex: '#f2f0eb', dark: false },
  { id: 'paper', label: 'Warm paper', hex: '#faf9f6', dark: false },
  { id: 'slate', label: 'Warm slate', hex: '#2a2622', dark: true },
  { id: 'darkroom', label: 'Dark studio', hex: '#141210', dark: true },
];

const MODEL_SWATCHES = [
  { name: 'Sage', hex: '#3f7a5c' },
  { name: 'Terracotta', hex: '#c96442' },
  { name: 'Brass', hex: '#d8aa4a' },
  { name: 'Charcoal', hex: '#2e2924' },
  { name: 'Porcelain', hex: '#ece7dd' },
];

const BUILTIN_SHAPES = [
  { id: 'teapot', label: 'Utah teapot' },
  { id: 'torus', label: 'Torus knot' },
  { id: 'gem', label: 'Faceted solid' },
];

const SUPPORTED_EXT = ['.glb', '.gltf', '.obj', '.stl'];

function computeMeshStats(root) {
  let triangles = 0;
  let vertices = 0;
  let meshes = 0;

  root.traverse((child) => {
    if (child.isMesh && child.geometry) {
      meshes += 1;
      const pos = child.geometry.attributes.position;
      if (pos) vertices += pos.count;
      if (child.geometry.index) {
        triangles += Math.floor(child.geometry.index.count / 3);
      } else if (pos) {
        triangles += Math.floor(pos.count / 3);
      }
    }
  });

  return { triangles, vertices, meshes };
}

function disposeObject3D(root) {
  root.traverse((child) => {
    if (child.isMesh) {
      if (child.geometry) child.geometry.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else if (child.material) {
        child.material.dispose();
      }
    }
  });
}

function buildBuiltinMesh(shapeId, material) {
  let geometry;
  if (shapeId === 'torus') {
    geometry = new THREE.TorusKnotGeometry(0.95, 0.3, 180, 32);
  } else if (shapeId === 'gem') {
    geometry = new THREE.IcosahedronGeometry(1.25, 1);
  } else {
    geometry = new TeapotGeometry(1.05, 16);
  }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function normalizeAndCenter(object) {
  const wrapper = new THREE.Group();
  wrapper.add(object);

  const box = new THREE.Box3().setFromObject(object);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = 2.6 / maxDim;
  object.scale.multiplyScalar(scale);

  // Recenter after scaling so the object sits cleanly at the origin
  const scaledBox = new THREE.Box3().setFromObject(object);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  object.position.sub(scaledCenter);

  return wrapper;
}

const ModelViewerPage = () => {
  const { addToast } = useToast();

  const [builtinShape, setBuiltinShape] = useState('teapot');
  const [customModel, setCustomModel] = useState(null); // { url, name, ext }
  const [color, setColor] = useState('#3f7a5c');
  const [bgColor, setBgColor] = useState('#f2f0eb');
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [rotationSpeed, setRotationSpeed] = useState(0.5);
  const [intensity, setIntensity] = useState(1.2);
  const [roughness, setRoughness] = useState(0.32);
  const [metalness, setMetalness] = useState(0.25);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [webglError, setWebglError] = useState(null);
  const [stats, setStats] = useState({ triangles: 0, vertices: 0, meshes: 1 });

  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const modelHolderRef = useRef(null);
  const keyLightRef = useRef(null);
  const fillLightRef = useRef(null);
  const ambientLightRef = useRef(null);
  const floorShadowRef = useRef(null);

  const autoRotateRef = useRef(autoRotate);
  const rotationSpeedRef = useRef(rotationSpeed);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    rotationSpeedRef.current = rotationSpeed;
  }, [rotationSpeed]);

  const isDarkBackdrop = (() => {
    const hex = bgColor.replace('#', '');
    if (hex.length !== 6) return false;
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 < 128;
  })();

  // Initialize Three.js Scene once
  useEffect(() => {
    const host = containerRef.current;
    if (!host) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser.');
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth || 640, host.clientHeight || 420);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f2f0eb');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(
      45,
      (host.clientWidth || 640) / (host.clientHeight || 420),
      0.05,
      100,
    );
    camera.position.set(0, 1.3, 4.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.4;
    controls.maxDistance = 16;
    controls.target.set(0, 0, 0);
    controls.update();

    const ambientLight = new THREE.AmbientLight('#ffffff', 0.45);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight('#fffbf2', 1.4);
    keyLight.position.set(4, 6, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#dfe9e4', 0.65);
    fillLight.position.set(-4, 2, -4);
    scene.add(fillLight);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.ShadowMaterial({ opacity: 0.16 }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.35;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    const modelHolder = new THREE.Group();
    scene.add(modelHolder);

    sceneRef.current = scene;
    rendererRef.current = renderer;
    cameraRef.current = camera;
    controlsRef.current = controls;
    modelHolderRef.current = modelHolder;
    keyLightRef.current = keyLight;
    fillLightRef.current = fillLight;
    ambientLightRef.current = ambientLight;
    floorShadowRef.current = shadowPlane;

    const resizeObserver = new ResizeObserver(() => {
      if (!host) return;
      const w = host.clientWidth || 640;
      const h = host.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(host);

    const clock = new THREE.Clock();
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.1);
      if (autoRotateRef.current && modelHolderRef.current) {
        modelHolderRef.current.rotation.y += delta * rotationSpeedRef.current;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      disposeObject3D(modelHolder);
      shadowPlane.geometry.dispose();
      shadowPlane.material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update background & shadow subtlety
  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.background = new THREE.Color(bgColor);
    if (floorShadowRef.current) {
      floorShadowRef.current.material.opacity = isDarkBackdrop ? 0.32 : 0.14;
    }
  }, [bgColor, isDarkBackdrop]);

  // Update lighting intensity
  useEffect(() => {
    if (keyLightRef.current) keyLightRef.current.intensity = intensity * 1.2;
    if (fillLightRef.current) fillLightRef.current.intensity = intensity * 0.55;
    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = 0.25 + intensity * 0.25;
    }
  }, [intensity]);

  // Load built-in or uploaded model whenever source changes
  useEffect(() => {
    const holder = modelHolderRef.current;
    if (!holder) return undefined;

    let cancelled = false;

    const clearHolder = () => {
      while (holder.children.length > 0) {
        const child = holder.children[0];
        holder.remove(child);
        disposeObject3D(child);
      }
      holder.rotation.set(0, 0, 0);
    };

    const mountModel = (obj) => {
      if (cancelled) {
        disposeObject3D(obj);
        return;
      }
      clearHolder();
      const wrapped = normalizeAndCenter(obj);
      holder.add(wrapped);

      // Update floor plane right beneath the normalized model
      const box = new THREE.Box3().setFromObject(wrapped);
      if (floorShadowRef.current) {
        floorShadowRef.current.position.y = box.min.y - 0.02;
      }

      setStats(computeMeshStats(wrapped));
    };

    if (!customModel) {
      const mat = new THREE.MeshStandardMaterial({
        color,
        wireframe,
        roughness,
        metalness,
      });
      const mesh = buildBuiltinMesh(builtinShape, mat);
      mountModel(mesh);
      setIsLoading(false);
      return () => {
        cancelled = true;
      };
    }

    setIsLoading(true);
    const { url, ext, name } = customModel;

    const handleError = () => {
      if (cancelled) return;
      setIsLoading(false);
      addToast({
        title: 'Could not read model',
        message: `${name} failed to parse. Try a .glb, .gltf, .obj, or .stl file.`,
        type: 'error',
      });
      setCustomModel(null);
    };

    if (ext === '.glb' || ext === '.gltf') {
      const loader = new GLTFLoader();
      loader.load(
        url,
        (gltf) => {
          gltf.scene.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
              if (child.material) {
                const mats = Array.isArray(child.material)
                  ? child.material
                  : [child.material];
                mats.forEach((m) => {
                  m.wireframe = wireframe;
                });
              }
            }
          });
          mountModel(gltf.scene);
          setIsLoading(false);
        },
        undefined,
        handleError,
      );
    } else if (ext === '.obj') {
      const loader = new OBJLoader();
      loader.load(
        url,
        (obj) => {
          obj.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
              child.material = new THREE.MeshStandardMaterial({
                color,
                wireframe,
                roughness,
                metalness,
              });
            }
          });
          mountModel(obj);
          setIsLoading(false);
        },
        undefined,
        handleError,
      );
    } else if (ext === '.stl') {
      const loader = new STLLoader();
      loader.load(
        url,
        (geometry) => {
          geometry.computeVertexNormals();
          const mesh = new THREE.Mesh(
            geometry,
            new THREE.MeshStandardMaterial({
              color,
              wireframe,
              roughness,
              metalness,
            }),
          );
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mountModel(mesh);
          setIsLoading(false);
        },
        undefined,
        handleError,
      );
    }

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [builtinShape, customModel]);

  // Apply live material tweaks (color, wireframe, roughness, metalness)
  useEffect(() => {
    const holder = modelHolderRef.current;
    if (!holder) return;
    const isGlb =
      customModel &&
      (customModel.ext === '.glb' || customModel.ext === '.gltf');

    holder.traverse((child) => {
      if (child.isMesh && child.material) {
        const mats = Array.isArray(child.material)
          ? child.material
          : [child.material];
        mats.forEach((m) => {
          m.wireframe = wireframe;
          if (!isGlb) {
            if (m.color) m.color.set(color);
            if ('roughness' in m) m.roughness = roughness;
            if ('metalness' in m) m.metalness = metalness;
          }
          m.needsUpdate = true;
        });
      }
    });
  }, [color, wireframe, roughness, metalness, customModel]);

  // Revoke object URLs when custom model changes or unmounts
  useEffect(() => {
    const activeUrl = customModel?.url;
    return () => {
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [customModel]);

  const loadFile = useCallback(
    (file) => {
      if (!file) return;
      const lower = file.name.toLowerCase();
      const matchedExt = SUPPORTED_EXT.find((ext) => lower.endsWith(ext));
      if (!matchedExt) {
        addToast({
          title: 'Unsupported file',
          message: 'Please drop a .glb, .gltf, .obj, or .stl 3D model.',
          type: 'error',
        });
        return;
      }

      const url = URL.createObjectURL(file);
      setCustomModel({ url, name: file.name, ext: matchedExt });
      addToast({
        title: 'Model loaded',
        message: `${file.name} is ready to inspect.`,
        duration: 2800,
      });
    },
    [addToast],
  );

  const handleModelUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isDraggingFile) setIsDraggingFile(true);
  };

  const handleDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDraggingFile(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) loadFile(file);
  };

  const handleResetCamera = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(0, 1.3, 4.6);
    controlsRef.current.target.set(0, 0, 0);
    controlsRef.current.update();
    if (modelHolderRef.current) {
      modelHolderRef.current.rotation.set(0, 0, 0);
    }
  };

  const toggleBackdropMode = () => {
    setBgColor(isDarkBackdrop ? '#f2f0eb' : '#141210');
  };

  const handleDownloadSnapshot = () => {
    const renderer = rendererRef.current;
    if (!renderer || !sceneRef.current || !cameraRef.current) return;
    renderer.render(sceneRef.current, cameraRef.current);
    const link = document.createElement('a');
    link.download = customModel
      ? `${customModel.name.replace(/\.[^.]+$/, '')}-snapshot.png`
      : `${builtinShape}-snapshot.png`;
    link.href = renderer.domElement.toDataURL('image/png');
    link.click();
    addToast({
      title: 'Snapshot saved',
      message: 'Your 3D viewport frame was downloaded as PNG.',
      duration: 2600,
    });
  };

  const randomize = () => {
    const swatch =
      MODEL_SWATCHES[Math.floor(Math.random() * MODEL_SWATCHES.length)];
    const backdrop = BACKDROPS[Math.floor(Math.random() * BACKDROPS.length)];
    setColor(swatch.hex);
    setBgColor(backdrop.hex);
    setRotationSpeed(Number((0.2 + Math.random() * 1.4).toFixed(1)));
    setIntensity(Number((0.7 + Math.random() * 1.4).toFixed(1)));
    setRoughness(Number((0.15 + Math.random() * 0.65).toFixed(2)));
    setMetalness(Number((Math.random() * 0.7).toFixed(2)));
  };

  const activeModelTitle = customModel
    ? customModel.name
    : BUILTIN_SHAPES.find((s) => s.id === builtinShape)?.label || 'Utah teapot';

  return (
    <StudioSurface>
      <Seo
        title="3D Model Viewer | Fezcodex"
        description="Inspect and interact with 3D models in your browser."
        keywords={[
          '3d',
          'model',
          'viewer',
          'webgl',
          'threejs',
          'gltf',
        ]}
      />
      <div className="std-page sapp">
        <Link to="/apps" className="sapp-back">
          <ArrowLeftIcon weight="bold" aria-hidden="true" /> All apps
        </Link>

        <header className="sapp-head">
          <div>
            <p className="std-eyebrow">GRAPHICS · 3D VIEWPORT</p>
            <h1 className="std-title">3D model viewer</h1>
            <p className="std-intro">
              Drop in a GLB, GLTF, OBJ, or STL mesh to inspect its topology,
              lighting, and silhouette inside a quiet studio stage.
            </p>
          </div>

          <div className="sapp-head-actions">
            <button
              type="button"
              className="sapp-btn-soft"
              onClick={randomize}
            >
              <ShuffleIcon weight="bold" size={16} aria-hidden="true" />
              Randomize look
            </button>
            <button
              type="button"
              className="sapp-btn-main"
              onClick={handleDownloadSnapshot}
            >
              <DownloadSimpleIcon weight="bold" size={16} aria-hidden="true" />
              Save snapshot
            </button>
          </div>
        </header>

        <div className="mv-layout">
          {/* Framed Studio 3D Stage */}
          <section
            className="sapp-stage std-flow mv-stage"
            aria-labelledby="mv-stage-title"
          >
            <StudioFlow />
            <StudioShapes />
            <h2 id="mv-stage-title" className="sapp-sr">
              Interactive 3D viewport
            </h2>

            <div className="mv-toolbar">
              <div className="mv-toolbar-group">
                <button
                  type="button"
                  className="mv-tool-btn"
                  aria-pressed={isDarkBackdrop}
                  onClick={toggleBackdropMode}
                >
                  {isDarkBackdrop ? (
                    <>
                      <SunIcon weight="bold" size={15} aria-hidden="true" />
                      Light backdrop
                    </>
                  ) : (
                    <>
                      <MoonIcon weight="bold" size={15} aria-hidden="true" />
                      Dark backdrop
                    </>
                  )}
                </button>

                <button
                  type="button"
                  className="mv-tool-btn"
                  aria-pressed={wireframe}
                  onClick={() => setWireframe((v) => !v)}
                >
                  <GridFourIcon weight="bold" size={15} aria-hidden="true" />
                  Wireframe
                </button>

                <button
                  type="button"
                  className="mv-tool-btn"
                  aria-pressed={autoRotate}
                  onClick={() => setAutoRotate((v) => !v)}
                >
                  <ArrowsClockwiseIcon
                    weight="bold"
                    size={15}
                    aria-hidden="true"
                  />
                  Auto-rotate
                </button>
              </div>

              <button
                type="button"
                className="mv-tool-btn"
                onClick={handleResetCamera}
              >
                <CrosshairIcon weight="bold" size={15} aria-hidden="true" />
                Reset camera
              </button>
            </div>

            <div
              className={`mv-viewport-frame${isDraggingFile ? ' is-dragging' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              {webglError ? (
                <div className="mv-fallback">
                  <strong>Viewport unavailable</strong>
                  <span>{webglError}</span>
                </div>
              ) : (
                <div
                  ref={containerRef}
                  className="mv-canvas-host"
                  aria-label="3D model canvas"
                />
              )}

              {isDraggingFile && (
                <div className="mv-drop-overlay">
                  <UploadSimpleIcon weight="duotone" size={34} />
                  <strong>Drop your 3D model here</strong>
                  <span>Supports .glb, .gltf, .obj, and .stl files</span>
                </div>
              )}

              <div className="mv-viewport-meta">
                <span className="mv-badge-glass">
                  {isLoading ? 'Loading mesh…' : activeModelTitle}
                </span>
                {wireframe && (
                  <span className="mv-badge-glass">Wireframe</span>
                )}
              </div>
            </div>

            <div className="mv-viewport-hint">
              <span>Drag to orbit · Scroll to zoom · Right-drag to pan</span>
              <span>Drop a .glb / .gltf / .obj / .stl file onto the canvas</span>
            </div>
          </section>

          {/* Right Sidebar: Model Source, Appearance, Lighting & Stats */}
          <aside className="mv-side" aria-label="Model controls">
            <section className="sapp-card">
              <div className="mv-section">
                <h2>Model source</h2>
                <label className="mv-upload-zone" htmlFor="mv-file-upload">
                  <UploadSimpleIcon weight="bold" size={20} aria-hidden="true" />
                  <span className="mv-upload-title">
                    Upload 3D file
                  </span>
                  <span className="mv-upload-sub">
                    .glb, .gltf, .obj, or .stl
                  </span>
                  <input
                    id="mv-file-upload"
                    type="file"
                    accept=".glb,.gltf,.obj,.stl"
                    onChange={handleModelUpload}
                  />
                </label>

                {customModel ? (
                  <button
                    type="button"
                    className="sapp-btn-soft"
                    onClick={() => setCustomModel(null)}
                  >
                    <ArrowCounterClockwiseIcon
                      weight="bold"
                      size={15}
                      aria-hidden="true"
                    />
                    Back to built-in shapes
                  </button>
                ) : (
                  <div className="mv-sample-pills">
                    {BUILTIN_SHAPES.map((shape) => (
                      <button
                        key={shape.id}
                        type="button"
                        className="sapp-pill"
                        aria-pressed={builtinShape === shape.id}
                        onClick={() => setBuiltinShape(shape.id)}
                      >
                        {shape.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="mv-section">
                <h3>Surface &amp; backdrop</h3>

                <div>
                  <span className="sapp-label">Model finish</span>
                  <div className="mv-swatches">
                    {MODEL_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        className="mv-swatch"
                        style={{ backgroundColor: sw.hex }}
                        aria-label={`Model color ${sw.name}`}
                        aria-pressed={
                          color.toLowerCase() === sw.hex.toLowerCase()
                        }
                        onClick={() => setColor(sw.hex)}
                      />
                    ))}
                    <input
                      type="color"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      className="mv-color-native"
                      aria-label="Custom model color"
                      title="Custom model color"
                    />
                  </div>
                </div>

                <div>
                  <span className="sapp-label">Studio backdrop</span>
                  <div className="mv-sample-pills">
                    {BACKDROPS.map((bp) => (
                      <button
                        key={bp.id}
                        type="button"
                        className="sapp-pill"
                        aria-pressed={
                          bgColor.toLowerCase() === bp.hex.toLowerCase()
                        }
                        onClick={() => setBgColor(bp.hex)}
                      >
                        {bp.label}
                      </button>
                    ))}
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="mv-color-native"
                      aria-label="Custom backdrop color"
                      title="Custom backdrop color"
                    />
                  </div>
                </div>
              </div>

              <div className="mv-section">
                <h3>Lighting &amp; motion</h3>

                <div className="mv-slider-row">
                  <div className="mv-slider-head">
                    <label htmlFor="mv-speed" className="sapp-label">
                      Turntable speed
                    </label>
                    <span className="mv-val">{rotationSpeed.toFixed(1)}x</span>
                  </div>
                  <input
                    id="mv-speed"
                    type="range"
                    min="0"
                    max="3"
                    step="0.1"
                    value={rotationSpeed}
                    onChange={(e) => setRotationSpeed(parseFloat(e.target.value))}
                    className="sapp-range"
                  />
                </div>

                <div className="mv-slider-row">
                  <div className="mv-slider-head">
                    <label htmlFor="mv-light" className="sapp-label">
                      Key light
                    </label>
                    <span className="mv-val">{intensity.toFixed(1)}</span>
                  </div>
                  <input
                    id="mv-light"
                    type="range"
                    min="0.2"
                    max="2.6"
                    step="0.1"
                    value={intensity}
                    onChange={(e) => setIntensity(parseFloat(e.target.value))}
                    className="sapp-range"
                  />
                </div>

                <div className="mv-slider-row">
                  <div className="mv-slider-head">
                    <label htmlFor="mv-roughness" className="sapp-label">
                      Roughness
                    </label>
                    <span className="mv-val">
                      {Math.round(roughness * 100)}%
                    </span>
                  </div>
                  <input
                    id="mv-roughness"
                    type="range"
                    min="0.05"
                    max="1"
                    step="0.05"
                    value={roughness}
                    onChange={(e) => setRoughness(parseFloat(e.target.value))}
                    className="sapp-range"
                  />
                </div>

                <div className="mv-slider-row">
                  <div className="mv-slider-head">
                    <label htmlFor="mv-metalness" className="sapp-label">
                      Metalness
                    </label>
                    <span className="mv-val">
                      {Math.round(metalness * 100)}%
                    </span>
                  </div>
                  <input
                    id="mv-metalness"
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={metalness}
                    onChange={(e) => setMetalness(parseFloat(e.target.value))}
                    className="sapp-range"
                  />
                </div>
              </div>
            </section>

            <section className="sapp-card" aria-labelledby="mv-stats-title">
              <h3 id="mv-stats-title">Geometry</h3>
              <dl className="sapp-stats">
                <div>
                  <dt>Triangles</dt>
                  <dd>{stats.triangles.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Vertices</dt>
                  <dd>{stats.vertices.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Meshes</dt>
                  <dd>{stats.meshes.toLocaleString()}</dd>
                </div>
              </dl>
            </section>
          </aside>
        </div>
      </div>
    </StudioSurface>
  );
};

export default ModelViewerPage;
