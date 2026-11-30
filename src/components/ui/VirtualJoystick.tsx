import React, { useRef, useState } from 'react';
import { JoystickVector } from '../three/FabScene';

interface VirtualJoystickProps {
  joystickRef: React.MutableRefObject<JoystickVector>;
}

const MAX_RADIUS = 40;

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ joystickRef }) => {
  const baseRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });

  const updateVector = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }

    setKnobOffset({ x: dx, y: dy });
    // +y on joystickRef means forward (pushing stick up = negative screen Y)
    joystickRef.current.x = dx / MAX_RADIUS;
    joystickRef.current.y = -dy / MAX_RADIUS;
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    joystickRef.current.x = 0;
    joystickRef.current.y = 0;
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={(e) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        pointerIdRef.current = e.pointerId;
        updateVector(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        e.stopPropagation();
        if (pointerIdRef.current !== e.pointerId) return;
        updateVector(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        if (pointerIdRef.current === e.pointerId) {
          resetStick();
        }
      }}
      onPointerCancel={(e) => {
        e.stopPropagation();
        if (pointerIdRef.current === e.pointerId) {
          resetStick();
        }
      }}
      className="relative w-28 h-28 rounded-full bg-white/80 border-2 border-slate-300 shadow-md flex items-center justify-center touch-none select-none"
      aria-label="이동 조이스틱"
    >
      {/* Crosshair Guides */}
      <div className="absolute inset-3 rounded-full border border-dashed border-slate-300/90 pointer-events-none" />
      <div
        className="w-12 h-12 rounded-full bg-sky-600 shadow-sm border-2 border-white flex items-center justify-center pointer-events-none transition-transform duration-75"
        style={{
          transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
        }}
      >
        <div className="w-3.5 h-3.5 rounded-full bg-white/60" />
      </div>
    </div>
  );
};
