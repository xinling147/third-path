'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Hotspot, type InteractionProps } from '../../lib/types';
import { useGameStore } from '../../store/gameStore';
import { Stage, Layer, Image as KonvaImage } from 'react-konva';
import useImage from 'use-image';

// ============================================================================
// Types (local to this file)
// ============================================================================

interface ZoomState {
  isActive: boolean;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
}

interface IdleState {
  isHovering: boolean;
  hoveredHotspot: Hotspot | null;
  hoverStartTime: number | null;
}

interface MagnifierProps {
  zoomState: ZoomState;
  backgroundRef: React.RefObject<HTMLDivElement | null>;
  zoomLevel?: number;
  lensRadius?: number;
  onDismiss: () => void;
}

// ============================================================================
// Custom Hooks
// ============================================================================

export function useZoomState() {
  const [zoomState, setZoomState] = useState<ZoomState>({
    isActive: false,
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
  });

  const activateZoom = useCallback((clientX: number, clientY: number, targetX: number, targetY: number) => {
    setZoomState({
      isActive: true,
      x: clientX,
      y: clientY,
      targetX,
      targetY,
    });
    useGameStore.getState().incrementBehavior('zoom_count');
  }, []);

  const deactivateZoom = useCallback(() => {
    setZoomState(prev => ({
      ...prev,
      isActive: false,
    }));
  }, []);

  return { zoomState, activateZoom, deactivateZoom };
}

export function useIdleDetection(
  thresholdMs: number,
  onIdle: () => void,
  isHovering: boolean,
  hoveredHotspot: Hotspot | null
) {
  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hoverStartTimeRef = useRef<number | null>(null);

  useEffect(() => {
    if (isHovering && hoveredHotspot) {
      hoverStartTimeRef.current = Date.now();
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      const randomDelay = thresholdMs + Math.random() * 2000;
      idleTimerRef.current = setTimeout(() => {
        onIdle();
        useGameStore.getState().incrementBehavior('idle_trigger_count');
      }, randomDelay);
    } else {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      hoverStartTimeRef.current = null;
    }
  }, [isHovering, hoveredHotspot, thresholdMs, onIdle]);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, []);

  return { hoverDuration: hoverStartTimeRef.current ? Date.now() - hoverStartTimeRef.current : 0 };
}

// ============================================================================
// Magnifier Overlay Component
// ============================================================================

function Magnifier({ zoomState, backgroundRef, zoomLevel = 2, lensRadius = 100, onDismiss }: MagnifierProps) {
  const [zoomImageUrl, setZoomImageUrl] = useState<string>('');

  useEffect(() => {
    if (zoomState.isActive && backgroundRef.current) {
      const bg = backgroundRef.current;
      const computedStyle = window.getComputedStyle(bg);
      const bgImage = computedStyle.backgroundImage;
      if (bgImage && bgImage !== 'none') {
        const urlMatch = bgImage.match(/url\(["']?([^"']+)["']?\)/);
        if (urlMatch) setZoomImageUrl(urlMatch[1]);
      }
    }
  }, [zoomState.isActive, backgroundRef]);

  if (!zoomState.isActive) return null;

  return (
    <div
      onClick={onDismiss}
      style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, cursor: 'zoom-out' }}
    >
      <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0, 0, 0, 0.3)' }} />
      <div
        style={{
          position: 'absolute',
          left: zoomState.x - lensRadius,
          top: zoomState.y - lensRadius,
          width: lensRadius * 2,
          height: lensRadius * 2,
          borderRadius: '50%',
          border: '3px solid rgba(255, 255, 255, 0.8)',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5)',
          overflow: 'hidden',
          backgroundColor: '#1a1a1a',
          backgroundImage: zoomImageUrl ? `url(${zoomImageUrl})` : undefined,
          backgroundSize: `${zoomLevel * 100}%`,
          backgroundPosition: `${-zoomState.targetX * zoomLevel + lensRadius}px ${-zoomState.targetY * zoomLevel + lensRadius}px`,
          backgroundRepeat: 'no-repeat',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 40,
          left: '50%',
          transform: 'translateX(-50%)',
          color: 'white',
          fontSize: 14,
          fontFamily: 'sans-serif',
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          padding: '8px 16px',
          borderRadius: 4,
        }}
      >
        点击任意位置关闭放大镜
      </div>
    </div>
  );
}

// ============================================================================
// HotspotUI Component - Renders hotspot visual overlays with hints
// ============================================================================

interface HotspotUIProps {
  x: number;
  y: number;
  width: number;
  height: number;
  icon?: React.ReactNode;
  label?: string;
  type: string;
  image_overlay?: string;
}

function HotspotUI({ x, y, width, height, icon, label, type, image_overlay }: HotspotUIProps) {
  const [overlayImage] = useImage(image_overlay || '', 'anonymous');
  const [isHovered, setIsHovered] = useState(false);

  // Convert relative coords (0-1) to absolute for Konva
  // We'll use percentage-based positioning via a container ref
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const parent = containerRef.current.parentElement;
        if (parent) {
          setDimensions({
            width: parent.clientWidth,
            height: parent.clientHeight,
          });
        }
      }
    };
    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  const posX = x * dimensions.width;
  const posY = y * dimensions.height;
  const w = width * dimensions.width;
  const h = height * dimensions.height;

  // Determine hotspot color based on type
  const hotspotColor = type === 'choice_a' ? '#4a90d9' : type === 'choice_b' ? '#d94a4a' : '#d4a574';
  const isClickable = type === 'choice_a' || type === 'choice_b';

  return (
    <div
      ref={containerRef}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Pulsing glow effect behind hotspot - only for clickable hotspots */}
      {isClickable && (
        <div
          className="hotspot-glow"
          style={{
            position: 'absolute',
            left: posX - 4,
            top: posY - 4,
            width: w + 8,
            height: h + 8,
            borderRadius: 8,
            backgroundColor: hotspotColor,
            opacity: isHovered ? 0.4 : 0.2,
            filter: 'blur(8px)',
            transition: 'opacity 0.3s ease',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Hotspot border highlight */}
      {isClickable && (
        <div
          style={{
            position: 'absolute',
            left: posX - 2,
            top: posY - 2,
            width: w + 4,
            height: h + 4,
            borderRadius: 6,
            border: `2px solid ${hotspotColor}`,
            opacity: isHovered ? 0.8 : 0.4,
            transition: 'opacity 0.3s ease',
            pointerEvents: 'none',
            boxShadow: isHovered ? `0 0 12px ${hotspotColor}` : 'none',
          }}
        />
      )}

      {/* Arrow indicator for A/B choices */}
      {isClickable && label && (
        <div
          style={{
            position: 'absolute',
            left: posX + w + 8,
            top: posY + h / 2 - 10,
            color: '#fff',
            fontSize: 14,
            fontWeight: 500,
            textShadow: '0 1px 4px rgba(0,0,0,0.8), 0 0 8px rgba(0,0,0,0.5)',
            opacity: isHovered ? 1 : 0.7,
            transition: 'opacity 0.3s ease',
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          → {label}
        </div>
      )}

      {image_overlay && overlayImage && (
        <img
          src={overlayImage}
          alt=""
          style={{
            position: 'absolute',
            left: posX,
            top: posY,
            width: w,
            height: h,
            opacity: isHovered ? 1 : 0.85,
            pointerEvents: 'none',
            transition: 'opacity 0.3s ease',
          }}
        />
      )}

      <style jsx>{`
        .hotspot-glow {
          animation: pulse 2s ease-in-out infinite;
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.15; transform: scale(1); }
          50% { opacity: 0.3; transform: scale(1.02); }
        }
      `}</style>
    </div>
  );
}

// ============================================================================
// Main Interaction Component
// ============================================================================

const InteractionComponent: React.FC<InteractionProps> = ({
  hotspots,
  onHotspotClick,
  onThirdPathTrigger,
  onIdleTrigger,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const backgroundRef = useRef<HTMLDivElement>(null);
  const observationTimerRef = useRef<NodeJS.Timeout | null>(null);

  const { zoomState, activateZoom, deactivateZoom } = useZoomState();
  const [idleState, setIdleState] = useState<IdleState>({ isHovering: false, hoveredHotspot: null, hoverStartTime: null });
  const [isObserving, setIsObserving] = useState(false);
  const isObservingRef = useRef(isObserving);
  useEffect(() => { isObservingRef.current = isObserving; }, [isObserving]);

  useIdleDetection(
    2000,
    () => {
      if (idleState.hoveredHotspot && idleState.isHovering) {
        onIdleTrigger?.();
        onThirdPathTrigger?.('hesitation', idleState.hoveredHotspot);
      }
    },
    idleState.isHovering,
    idleState.hoveredHotspot
  );

  const isPointInHotspot = useCallback((pointX: number, pointY: number, hotspot: Hotspot): boolean => {
    return pointX >= hotspot.x && pointX <= hotspot.x + hotspot.width &&
           pointY >= hotspot.y && pointY <= hotspot.y + hotspot.height;
  }, []);

  const findHotspotAtPoint = useCallback((pointX: number, pointY: number): Hotspot | null => {
    for (let i = hotspots.length - 1; i >= 0; i--) {
      if (isPointInHotspot(pointX, pointY, hotspots[i])) return hotspots[i];
    }
    return null;
  }, [hotspots, isPointInHotspot]);

  const detectGapTrigger = useCallback((pointX: number, pointY: number): Hotspot | null => {
    let nearest: Hotspot | null = null;
    let minDist = Infinity;
    hotspots.forEach(h => {
      const cx = h.x + h.width / 2, cy = h.y + h.height / 2;
      const dist = Math.sqrt(Math.pow(pointX - cx, 2) + Math.pow(pointY - cy, 2));
      if (dist < minDist) { minDist = dist; nearest = h; }
    });
    if (nearest && minDist < 50 && !findHotspotAtPoint(pointX, pointY)) return nearest;
    return null;
  }, [hotspots, findHotspotAtPoint]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    const hotspot = findHotspotAtPoint(x, y);
    setIdleState(prev => {
      if (hotspot && !prev.isHovering) return { isHovering: true, hoveredHotspot: hotspot, hoverStartTime: Date.now() };
      if (!hotspot && prev.isHovering) return { isHovering: false, hoveredHotspot: null, hoverStartTime: null };
      if (hotspot && prev.hoveredHotspot?.id !== hotspot.id) return { isHovering: true, hoveredHotspot: hotspot, hoverStartTime: Date.now() };
      return prev;
    });
  }, [findHotspotAtPoint]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (zoomState.isActive) { deactivateZoom(); return; }
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    const hotspot = findHotspotAtPoint(x, y);

    if (hotspot) {
      if (observationTimerRef.current) { clearTimeout(observationTimerRef.current); setIsObserving(false); }
      switch (hotspot.type) {
        case 'choice_a':
        case 'choice_b':
          onHotspotClick(hotspot);
          break;
        case 'third_path':
          onThirdPathTrigger?.('gap', hotspot);
          break;
        case 'zoom':
          activateZoom(e.clientX, e.clientY, x, y);
          setIsObserving(true);
          observationTimerRef.current = setTimeout(() => {
            if (isObservingRef.current) onThirdPathTrigger?.('observation', hotspot);
          }, 3000);
          break;
        case 'edge':
          useGameStore.getState().incrementBehavior('edge_click_count');
          break;
        default:
          onHotspotClick(hotspot);
      }
    } else {
      useGameStore.getState().incrementBehavior('edge_click_count');
      const gapHotspot = detectGapTrigger(x, y);
      if (gapHotspot) onThirdPathTrigger?.('gap', gapHotspot);
    }
  }, [zoomState.isActive, deactivateZoom, findHotspotAtPoint, onHotspotClick, onThirdPathTrigger, activateZoom, detectGapTrigger]);

  const handleMouseLeave = useCallback(() => {
    setIdleState({ isHovering: false, hoveredHotspot: null, hoverStartTime: null });
    if (observationTimerRef.current) { clearTimeout(observationTimerRef.current); setIsObserving(false); }
  }, []);

  useEffect(() => {
    return () => { if (observationTimerRef.current) clearTimeout(observationTimerRef.current); };
  }, []);

  return (
    <>
      <div
        ref={containerRef}
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ position: 'absolute', inset: 0, cursor: idleState.isHovering ? 'pointer' : 'default' }}
      >
        <div ref={backgroundRef} style={{ position: 'absolute', inset: 0 }} />
        {/* Hotspot image overlays - rendered above background, below debug borders */}
        {hotspots.filter(h => h.image_overlay).map(hotspot => (
          <HotspotUI
            key={`overlay-${hotspot.id}`}
            x={hotspot.x}
            y={hotspot.y}
            width={hotspot.width}
            height={hotspot.height}
            type={hotspot.type}
            image_overlay={hotspot.image_overlay}
          />
        ))}
        {process.env.NODE_ENV === 'development' && hotspots.map(hotspot => (
          <div
            key={hotspot.id}
            style={{
              position: 'absolute',
              left: `${hotspot.x * 100}%`,
              top: `${hotspot.y * 100}%`,
              width: `${hotspot.width * 100}%`,
              height: `${hotspot.height * 100}%`,
              border: '1px dashed rgba(255,255,255,0.3)',
              backgroundColor: hotspot.type === 'zoom' ? 'rgba(100,200,255,0.1)' :
                              hotspot.type === 'third_path' ? 'rgba(255,200,100,0.1)' : 'rgba(100,255,100,0.05)',
              pointerEvents: 'none',
            }}
          >
            {hotspot.label && (
              <div style={{ position: 'absolute', top: -20, left: 0, fontSize: 10, color: 'rgba(255,255,255,0.5)', whiteSpace: 'nowrap' }}>
                {hotspot.label} ({hotspot.type})
              </div>
            )}
          </div>
        ))}
      </div>
      <Magnifier zoomState={zoomState} backgroundRef={backgroundRef} onDismiss={deactivateZoom} />
    </>
  );
};

export default InteractionComponent;
