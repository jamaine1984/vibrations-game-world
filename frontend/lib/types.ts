// User types
export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  createdAt: Date;
  lastLogin: Date;
}

// 3D World types
export interface World {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  worldData: WorldData;
  worldDataURL?: string;
  previewImageURL?: string;
  createdAt: Date;
  lastUpdated: Date;
  saveHistory: string[];
  isPublic: boolean;
}

export interface WorldData {
  metadata: WorldMetadata;
  terrain: TerrainData;
  objects: GameObject[];
  entities: EntityData[];
  lighting: LightingData;
  camera: CameraData;
  physics: PhysicsData;
}

export interface WorldMetadata {
  name: string;
  description: string;
  author: string;
  version: string;
  tags: string[];
  generatedWith: string;
}

export interface TerrainData {
  type: 'flat' | 'hills' | 'mountains' | 'custom';
  size: { width: number; depth: number };
  heightmap?: number[][];
  textures: {
    ground: string;
    path?: string;
    detail?: string;
  };
  elevation: { min: number; max: number };
}

export interface GameObject {
  id: string;
  name: string;
  type: 'building' | 'tree' | 'rock' | 'prop' | 'custom';
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
  modelURL?: string;
  color?: string;
  geometry?: string;
  material?: string;
}

export interface EntityData {
  id: string;
  name: string;
  type: 'npc' | 'enemy' | 'item' | 'collectible';
  position: { x: number; y: number; z: number };
  properties: Record<string, any>;
  aiType?: string;
  health?: number;
  speed?: number;
  dialogue?: string[];
}

export interface LightingData {
  ambient: {
    color: string;
    intensity: number;
  };
  directional: {
    color: string;
    intensity: number;
    position: { x: number; y: number; z: number };
    castShadow: boolean;
  }[];
  point: {
    color: string;
    intensity: number;
    position: { x: number; y: number; z: number };
    distance: number;
  }[];
}

export interface CameraData {
  type: 'perspective' | 'orthographic';
  position: { x: number; y: number; z: number };
  lookAt: { x: number; y: number; z: number };
  fov?: number;
  near: number;
  far: number;
}

export interface PhysicsData {
  enabled: boolean;
  gravity: { x: number; y: number; z: number };
  collisionGroups: string[];
}

// Save types
export interface Save {
  id: string;
  worldId: string;
  userId: string;
  worldData: WorldData;
  dataURL: string;
  timestamp: Date;
  metadata: {
    version: string;
    autoSave: boolean;
  };
}

// ML Kit types
export interface MLAnalysis {
  id: string;
  imageURL: string;
  labels: string[];
  objects: DetectedObject[];
  colors: string[];
  semanticDescription: string;
  timestamp: Date;
}

export interface DetectedObject {
  label: string;
  confidence: number;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

// AI Agent types
export interface AgentMessage {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  timestamp: Date;
  toolCalls?: ToolCall[];
  toolResults?: ToolResult[];
}

export interface ToolCall {
  id: string;
  name: string;
  parameters: Record<string, any>;
}

export interface ToolResult {
  toolCallId: string;
  result: any;
  success: boolean;
  error?: string;
}

// Download types
export interface WorldPackage {
  worldJSON: string;
  worldGLB?: Blob;
  metadata: string;
  readme: string;
  versionHistory: string;
  assets: File[];
}
