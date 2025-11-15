"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls, Grid, Sky, Environment } from "@react-three/drei";
import { Suspense } from "react";

interface WorldData {
  metadata?: {
    name?: string;
    description?: string;
  };
  terrain?: {
    type?: string;
    size?: {
      width?: number;
      depth?: number;
      height?: number;
    };
    color?: string;
    material?: string;
  };
  objects?: Array<{
    id?: string;
    name?: string;
    type?: string;
    position?: { x?: number; y?: number; z?: number };
    scale?: { x?: number; y?: number; z?: number };
    rotation?: { x?: number; y?: number; z?: number };
    color?: string;
    material?: string;
  }>;
  entities?: Array<{
    id?: string;
    name?: string;
    position?: { x?: number; y?: number; z?: number };
  }>;
  lighting?: {
    ambient?: {
      color?: string;
      intensity?: number;
    };
    directional?: Array<{
      color?: string;
      intensity?: number;
      position?: { x?: number; y?: number; z?: number };
    }>;
    point?: Array<{
      color?: string;
      intensity?: number;
      position?: { x?: number; y?: number; z?: number };
    }>;
  };
  camera?: {
    position?: { x?: number; y?: number; z?: number };
    target?: { x?: number; y?: number; z?: number };
    fov?: number;
  };
}

interface WorldViewer3DProps {
  worldData: WorldData;
}

// Helper to convert hex color to RGB array
function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? [
        parseInt(result[1], 16) / 255,
        parseInt(result[2], 16) / 255,
        parseInt(result[3], 16) / 255,
      ]
    : [1, 1, 1];
}

// Terrain Component
function Terrain({ terrain }: { terrain: WorldData["terrain"] }) {
  if (!terrain) return null;

  const width = terrain.size?.width || 100;
  const depth = terrain.size?.depth || 100;
  const height = terrain.size?.height || 1;
  const color = terrain.color || "#3a8a3a";

  return (
    <mesh position={[0, -height / 2, 0]} receiveShadow>
      <boxGeometry args={[width, height, depth]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

// World Object Component
function WorldObject({ obj }: { obj: NonNullable<WorldData["objects"]>[0] }) {
  const pos = obj.position || { x: 0, y: 0, z: 0 };
  const scale = obj.scale || { x: 1, y: 1, z: 1 };
  const rot = obj.rotation || { x: 0, y: 0, z: 0 };
  const color = obj.color || "#808080";

  // Choose geometry based on object type
  const getGeometry = () => {
    const type = obj.type?.toLowerCase() || "cube";

    if (type.includes("tree") || type.includes("cylinder")) {
      return <cylinderGeometry args={[scale.x, scale.x, scale.y * 2, 8]} />;
    } else if (type.includes("sphere") || type.includes("ball")) {
      return <sphereGeometry args={[scale.x, 16, 16]} />;
    } else if (type.includes("cone") || type.includes("pyramid")) {
      return <coneGeometry args={[scale.x, scale.y * 2, 8]} />;
    } else {
      return <boxGeometry args={[scale.x * 2, scale.y * 2, scale.z * 2]} />;
    }
  };

  return (
    <mesh
      position={[pos.x || 0, pos.y || 0, pos.z || 0]}
      rotation={[rot.x || 0, rot.y || 0, rot.z || 0]}
      castShadow
      receiveShadow
    >
      {getGeometry()}
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

// Entity Component (rendered as glowing spheres)
function Entity({ entity }: { entity: NonNullable<WorldData["entities"]>[0] }) {
  const pos = entity.position || { x: 0, y: 0, z: 0 };

  return (
    <mesh position={[pos.x || 0, pos.y || 1, pos.z || 0]}>
      <sphereGeometry args={[0.5, 16, 16]} />
      <meshStandardMaterial color="#ffff00" emissive="#ffff00" emissiveIntensity={0.5} />
    </mesh>
  );
}

// Lighting Component
function WorldLighting({ lighting }: { lighting: WorldData["lighting"] }) {
  return (
    <>
      {/* Ambient Light */}
      <ambientLight
        color={lighting?.ambient?.color || "#ffffff"}
        intensity={lighting?.ambient?.intensity || 0.3}
      />

      {/* Directional Lights */}
      {lighting?.directional?.map((light, index) => {
        const pos = light.position || { x: 10, y: 10, z: 10 };
        return (
          <directionalLight
            key={`dir-${index}`}
            position={[pos.x || 10, pos.y || 10, pos.z || 10]}
            color={light.color || "#ffffff"}
            intensity={light.intensity || 1}
            castShadow
          />
        );
      })}

      {/* Point Lights */}
      {lighting?.point?.map((light, index) => {
        const pos = light.position || { x: 0, y: 5, z: 0 };
        return (
          <pointLight
            key={`point-${index}`}
            position={[pos.x || 0, pos.y || 5, pos.z || 0]}
            color={light.color || "#ffffff"}
            intensity={light.intensity || 1}
            distance={50}
          />
        );
      })}

      {/* Default directional light if none specified */}
      {(!lighting?.directional || lighting.directional.length === 0) && (
        <directionalLight position={[10, 10, 10]} intensity={1} castShadow />
      )}
    </>
  );
}

// Main Scene Component
function Scene({ worldData }: WorldViewer3DProps) {
  const cameraPos = worldData.camera?.position || { x: 20, y: 15, z: 20 };

  return (
    <>
      {/* Lighting */}
      <WorldLighting lighting={worldData.lighting} />

      {/* Environment */}
      <Sky sunPosition={[100, 20, 100]} />
      <fog attach="fog" args={["#f0f0f0", 50, 200]} />

      {/* Terrain */}
      <Terrain terrain={worldData.terrain} />

      {/* Grid Helper */}
      <Grid
        args={[100, 100]}
        cellSize={5}
        cellThickness={0.5}
        cellColor="#6e6e6e"
        sectionSize={10}
        sectionThickness={1}
        sectionColor="#9d9d9d"
        fadeDistance={100}
        fadeStrength={1}
        position={[0, -0.01, 0]}
      />

      {/* World Objects */}
      {worldData.objects?.map((obj, index) => (
        <WorldObject key={obj.id || `obj-${index}`} obj={obj} />
      ))}

      {/* Entities */}
      {worldData.entities?.map((entity, index) => (
        <Entity key={entity.id || `entity-${index}`} entity={entity} />
      ))}

      {/* Camera Controls */}
      <OrbitControls
        makeDefault
        target={[0, 0, 0]}
        minDistance={5}
        maxDistance={100}
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
      />
    </>
  );
}

// Loading Fallback
function Loader() {
  return (
    <mesh>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#4080ff" />
    </mesh>
  );
}

// Main Component
export default function WorldViewer3D({ worldData }: WorldViewer3DProps) {
  const cameraPos = worldData.camera?.position || { x: 20, y: 15, z: 20 };

  return (
    <div className="w-full h-full bg-gradient-to-b from-sky-400 to-sky-200">
      <Canvas
        camera={{
          position: [cameraPos.x || 20, cameraPos.y || 15, cameraPos.z || 20],
          fov: worldData.camera?.fov || 75,
        }}
        shadows
        gl={{ antialias: true }}
      >
        <Suspense fallback={<Loader />}>
          <Scene worldData={worldData} />
        </Suspense>
      </Canvas>

      {/* World Info Overlay */}
      <div className="absolute bottom-4 left-4 bg-black/70 text-white px-4 py-2 rounded-lg text-sm">
        <div className="font-bold">{worldData.metadata?.name || "Untitled World"}</div>
        <div className="text-xs opacity-80">
          {worldData.objects?.length || 0} objects • {worldData.entities?.length || 0} entities
        </div>
        <div className="text-xs opacity-60 mt-1">
          🖱️ Drag to rotate • Scroll to zoom • Right-click to pan
        </div>
      </div>
    </div>
  );
}
