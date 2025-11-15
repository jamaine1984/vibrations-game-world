"use client";

import { useEffect, useRef } from "react";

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
  };
  objects?: Array<{
    id?: string;
    name?: string;
    type?: string;
    position?: { x?: number; y?: number; z?: number };
    scale?: { x?: number; y?: number; z?: number };
    color?: string;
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
  };
}

interface WorldViewer2DProps {
  worldData: WorldData;
}

export default function WorldViewer2D({ worldData }: WorldViewer2DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw gradient sky
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, "#87CEEB");
    gradient.addColorStop(1, "#f0f8ff");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Camera settings for isometric view
    const cameraX = canvas.width / 2;
    const cameraY = canvas.height / 2;
    const scale = 3;

    // Helper function to convert 3D to isometric 2D
    function toIso(x: number, y: number, z: number) {
      const isoX = cameraX + (x - z) * scale;
      const isoY = cameraY + (x + z) * scale / 2 - y * scale;
      return { x: isoX, y: isoY };
    }

    // Draw terrain
    if (worldData.terrain) {
      const terrainWidth = worldData.terrain.size?.width || 100;
      const terrainDepth = worldData.terrain.size?.depth || 100;
      const terrainColor = worldData.terrain.color || "#3a8a3a";

      // Draw terrain as isometric plane
      const corners = [
        toIso(-terrainWidth / 2, 0, -terrainDepth / 2),
        toIso(terrainWidth / 2, 0, -terrainDepth / 2),
        toIso(terrainWidth / 2, 0, terrainDepth / 2),
        toIso(-terrainWidth / 2, 0, terrainDepth / 2),
      ];

      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      corners.forEach(c => ctx.lineTo(c.x, c.y));
      ctx.closePath();

      // Fill terrain
      ctx.fillStyle = terrainColor;
      ctx.fill();

      // Add grid lines
      ctx.strokeStyle = "rgba(0, 0, 0, 0.1)";
      ctx.lineWidth = 1;

      // Grid lines parallel to X axis
      for (let z = -terrainDepth / 2; z <= terrainDepth / 2; z += 10) {
        const start = toIso(-terrainWidth / 2, 0, z);
        const end = toIso(terrainWidth / 2, 0, z);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }

      // Grid lines parallel to Z axis
      for (let x = -terrainWidth / 2; x <= terrainWidth / 2; x += 10) {
        const start = toIso(x, 0, -terrainDepth / 2);
        const end = toIso(x, 0, terrainDepth / 2);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }
    }

    // Draw objects
    if (worldData.objects) {
      worldData.objects.forEach((obj) => {
        const pos = obj.position || { x: 0, y: 0, z: 0 };
        const scl = obj.scale || { x: 1, y: 1, z: 1 };
        const color = obj.color || "#808080";
        const type = obj.type?.toLowerCase() || "cube";

        const isoPos = toIso(pos.x || 0, pos.y || 0, pos.z || 0);

        // Draw different shapes based on type
        if (type.includes("tree") || type.includes("cylinder")) {
          // Draw as a simple tree (trunk + foliage)
          const height = (scl.y || 1) * 5;
          const width = (scl.x || 1) * 3;

          // Trunk
          ctx.fillStyle = "#8B4513";
          ctx.fillRect(isoPos.x - width / 4, isoPos.y - height, width / 2, height);

          // Foliage (circle on top)
          ctx.beginPath();
          ctx.arc(isoPos.x, isoPos.y - height, width, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        } else if (type.includes("sphere") || type.includes("ball")) {
          // Draw as circle
          const radius = (scl.x || 1) * 2;
          ctx.beginPath();
          ctx.arc(isoPos.x, isoPos.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = "rgba(0, 0, 0, 0.3)";
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          // Draw as isometric cube
          const w = (scl.x || 1) * 3;
          const h = (scl.y || 1) * 3;
          const d = (scl.z || 1) * 3;

          // Front face
          ctx.fillStyle = color;
          ctx.beginPath();
          const front = [
            toIso(pos.x - w, pos.y - h * 2, pos.z),
            toIso(pos.x + w, pos.y - h * 2, pos.z),
            toIso(pos.x + w, pos.y, pos.z),
            toIso(pos.x - w, pos.y, pos.z),
          ];
          ctx.moveTo(front[0].x, front[0].y);
          front.forEach(p => ctx.lineTo(p.x, p.y));
          ctx.closePath();
          ctx.fill();

          // Top face (lighter)
          const topColor = lightenColor(color, 30);
          ctx.fillStyle = topColor;
          ctx.beginPath();
          const top = [
            toIso(pos.x - w, pos.y - h * 2, pos.z),
            toIso(pos.x + w, pos.y - h * 2, pos.z),
            toIso(pos.x + w, pos.y - h * 2, pos.z + d),
            toIso(pos.x - w, pos.y - h * 2, pos.z + d),
          ];
          ctx.moveTo(top[0].x, top[0].y);
          top.forEach(p => ctx.lineTo(p.x, p.y));
          ctx.closePath();
          ctx.fill();

          // Right face (darker)
          const sideColor = darkenColor(color, 20);
          ctx.fillStyle = sideColor;
          ctx.beginPath();
          const side = [
            toIso(pos.x + w, pos.y - h * 2, pos.z),
            toIso(pos.x + w, pos.y, pos.z),
            toIso(pos.x + w, pos.y, pos.z + d),
            toIso(pos.x + w, pos.y - h * 2, pos.z + d),
          ];
          ctx.moveTo(side[0].x, side[0].y);
          side.forEach(p => ctx.lineTo(p.x, p.y));
          ctx.closePath();
          ctx.fill();

          // Outline
          ctx.strokeStyle = "rgba(0, 0, 0, 0.3)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });
    }

    // Draw entities as glowing orbs
    if (worldData.entities) {
      worldData.entities.forEach((entity) => {
        const pos = entity.position || { x: 0, y: 1, z: 0 };
        const isoPos = toIso(pos.x || 0, (pos.y || 1) * 5, pos.z || 0);

        // Glow effect
        const gradient = ctx.createRadialGradient(isoPos.x, isoPos.y, 0, isoPos.x, isoPos.y, 8);
        gradient.addColorStop(0, "rgba(255, 255, 0, 0.8)");
        gradient.addColorStop(1, "rgba(255, 255, 0, 0)");

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(isoPos.x, isoPos.y, 8, 0, Math.PI * 2);
        ctx.fill();

        // Core
        ctx.fillStyle = "#ffff00";
        ctx.beginPath();
        ctx.arc(isoPos.x, isoPos.y, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    }

  }, [worldData]);

  // Helper functions for color manipulation
  function lightenColor(color: string, percent: number): string {
    const num = parseInt(color.replace("#", ""), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.min(255, (num >> 16) + amt);
    const G = Math.min(255, ((num >> 8) & 0x00FF) + amt);
    const B = Math.min(255, (num & 0x0000FF) + amt);
    return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
  }

  function darkenColor(color: string, percent: number): string {
    const num = parseInt(color.replace("#", ""), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.max(0, (num >> 16) - amt);
    const G = Math.max(0, ((num >> 8) & 0x00FF) - amt);
    const B = Math.max(0, (num & 0x0000FF) - amt);
    return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
  }

  return (
    <div className="w-full h-full relative bg-gradient-to-b from-sky-300 to-sky-100">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ imageRendering: "auto" }}
      />

      {/* World Info Overlay */}
      <div className="absolute bottom-4 left-4 bg-black/70 text-white px-4 py-2 rounded-lg text-sm">
        <div className="font-bold">{worldData.metadata?.name || "Untitled World"}</div>
        <div className="text-xs opacity-80">
          {worldData.objects?.length || 0} objects • {worldData.entities?.length || 0} entities
        </div>
        <div className="text-xs opacity-60 mt-1">
          📊 Isometric View • Canvas-based Rendering
        </div>
      </div>

      {/* Legend */}
      <div className="absolute top-4 right-4 bg-black/70 text-white px-3 py-2 rounded-lg text-xs space-y-1">
        <div className="font-semibold mb-2">Legend:</div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-green-600 rounded"></div>
          <span>Terrain</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-gray-500 rounded"></div>
          <span>Objects</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
          <span>Entities</span>
        </div>
      </div>
    </div>
  );
}
