'use client';

import { useCallback, useEffect, useState } from 'react';
import { Stage, Layer, Image as KonvaImage, Rect, Group } from 'react-konva';
import { motion } from 'framer-motion';
import useImage from 'use-image';
import { Hotspot, GhostElement } from '../../lib/types';

export interface SceneEngineProps {
  sceneUrl: string; // current scene image URL
  hotspots: Hotspot[]; // clickable regions (relative coords)
  ghostElements?: GhostElement[]; // ghost overlay layers
  onHotspotClick: (hotspot: Hotspot) => void;
  onNodeTransition?: (from: number, to: number) => void;
}

interface SceneDimension {
  width: number;
  height: number;
}

// Convert relative coordinate (0.0-1.0) to absolute pixels
const relToAbs = (value: number, dimension: number): number => {
  return value * dimension;
};

export default function SceneEngine({
  sceneUrl,
  hotspots,
  ghostElements = [],
  onHotspotClick,
  onNodeTransition,
}: SceneEngineProps) {
  const [dimensions, setDimensions] = useState<SceneDimension>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1920,
    height: typeof window !== 'undefined' ? window.innerHeight : 1080,
  });
  const [sceneImage, sceneStatus] = useImage(sceneUrl, 'anonymous');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [currentSceneUrl, setCurrentSceneUrl] = useState(sceneUrl);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setDimensions({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Handle scene transition with Framer Motion opacity animation
  useEffect(() => {
    if (sceneUrl === currentSceneUrl || !sceneUrl) return;

    const performTransition = async () => {
      setIsTransitioning(true);

      // Wait for fade out (300ms)
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Extract node numbers for transition callback
      const fromMatch = currentSceneUrl.match(/node_(\d+)/);
      const toMatch = sceneUrl.match(/node_(\d+)/);
      if (fromMatch && toMatch && onNodeTransition) {
        onNodeTransition(parseInt(fromMatch[1], 10), parseInt(toMatch[1], 10));
      }

      setCurrentSceneUrl(sceneUrl);
      setIsTransitioning(false);
    };

    performTransition();
  }, [sceneUrl, currentSceneUrl, onNodeTransition]);

  // Handle hotspot click
  const handleHotspotClick = useCallback(
    (hotspot: Hotspot) => {
      onHotspotClick(hotspot);
    },
    [onHotspotClick]
  );

  // Render ghost element with useImage hook
  const GhostLayer = ({ ghost }: { ghost: GhostElement }) => {
    const [ghostImage, status] = useImage(ghost.imageUrl, 'anonymous');
    const isLoaded = status === 'loaded';

    if (!isLoaded || !ghostImage) return null;

    return (
      <KonvaImage
        image={ghostImage}
        x={relToAbs(ghost.x, dimensions.width)}
        y={relToAbs(ghost.y, dimensions.height)}
        width={ghostImage.width * (ghost.scale || 1)}
        height={ghostImage.height * (ghost.scale || 1)}
        opacity={ghost.opacity}
        listening={false}
      />
    );
  };

  // Loading state
  if (!sceneUrl) {
    return (
      <div
        style={{
          width: '100vw',
          height: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#1a1a1a',
          color: '#fff',
        }}
      >
        No scene loaded
      </div>
    );
  }

  const isSceneLoaded = sceneStatus === 'loaded';

  return (
    <motion.div
      style={{
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        position: 'relative',
      }}
      animate={{ opacity: isTransitioning ? 0 : 1 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
    >
      <Stage width={dimensions.width} height={dimensions.height}>
        {/* Background Layer */}
        <Layer>
          {isSceneLoaded && sceneImage ? (
            <KonvaImage
              image={sceneImage}
              x={0}
              y={0}
              width={dimensions.width}
              height={dimensions.height}
              listening={false}
            />
          ) : (
            <Rect
              x={0}
              y={0}
              width={dimensions.width}
              height={dimensions.height}
              fill="#2a2a2a"
            />
          )}
        </Layer>

        {/* Ghost Elements Layer */}
        {ghostElements.length > 0 && (
          <Layer>
            {ghostElements.map((ghost) => (
              <GhostLayer key={ghost.id} ghost={ghost} />
            ))}
          </Layer>
        )}

        {/* Hotspots Layer */}
        <Layer>
          {hotspots.map((hotspot) => (
            <Group
              key={hotspot.id}
              x={relToAbs(hotspot.x, dimensions.width)}
              y={relToAbs(hotspot.y, dimensions.height)}
              width={relToAbs(hotspot.width, dimensions.width)}
              height={relToAbs(hotspot.height, dimensions.height)}
              onClick={() => handleHotspotClick(hotspot)}
              onTap={() => handleHotspotClick(hotspot)}
            >
              {/* Transparent rect for hit detection */}
              <Rect
                x={0}
                y={0}
                width={relToAbs(hotspot.width, dimensions.width)}
                height={relToAbs(hotspot.height, dimensions.height)}
                fill="transparent"
                stroke={process.env.NODE_ENV === 'development' ? 'rgba(255,255,255,0.3)' : 'transparent'}
                strokeWidth={1}
              />
            </Group>
          ))}
        </Layer>
      </Stage>

      {/* Loading overlay */}
      {!isSceneLoaded && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0,0,0,0.7)',
            color: '#fff',
            pointerEvents: 'none',
          }}
        >
          Loading scene...
        </div>
      )}
    </motion.div>
  );
}
