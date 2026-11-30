import React from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { ArrowRight, Sparkles, User } from 'lucide-react';
import {
  CHARACTER_OPTIONS,
  CharacterProfile,
  HairStyleId,
} from '../../data/processSteps';
import { CuteCharacter } from '../three/CuteCharacter';

interface CharacterCreatorProps {
  profile: CharacterProfile;
  isSoftwareGl: boolean;
  onChange: (next: CharacterProfile) => void;
  onStart: () => void;
}

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({
  profile,
  isSoftwareGl,
  onChange,
  onStart,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStart();
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-900 flex flex-col justify-center items-center p-4 md:p-8 overflow-y-auto">
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Live 3D Character Preview Stage */}
        <div className="lg:col-span-5 bg-gradient-to-b from-sky-50 to-slate-100 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between p-6 min-h-[300px] lg:min-h-[540px]">
          <div>
            <p className="text-xs font-semibold text-sky-700 tracking-tight">
              Semiconductor Fab Simulation · 3D Cleanroom Lab
            </p>
            <h1 className="mt-1.5 text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              클린룸 팹 체험 실습
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              방진복(Bunny Suit) 착용부터 에어샤워(Air Shower)까지, 직접 캐릭터를 움직이며 반도체 클린룸 입실 과정을 배워보세요.
            </p>
          </div>

          <div className="relative w-full h-[240px] md:h-[300px] my-2 rounded-xl overflow-hidden bg-sky-50/70 border border-sky-100">
            <Canvas
              shadows={!isSoftwareGl}
              dpr={isSoftwareGl ? [1, 1] : [1, 2]}
              camera={{ position: [0, 1.25, 2.85], fov: 42 }}
              gl={{
                antialias: !isSoftwareGl,
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.05,
              }}
            >
              <color attach="background" args={['#F0F9FF']} />
              <hemisphereLight args={['#E0F2FE', '#CBD5E1', 0.85]} />
              <directionalLight
                position={[3, 6, 4]}
                intensity={1.3}
                color="#FFF7ED"
                castShadow={!isSoftwareGl}
              />
              <directionalLight position={[-3, 3, -3]} intensity={0.4} color="#BAE6FD" />

              {/* Soft Circular Cleanroom Pedestal */}
              <mesh position={[0, -0.04, 0]} receiveShadow>
                <cylinderGeometry args={[0.82, 0.88, 0.08, 32]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.45} />
              </mesh>
              <mesh position={[0, -0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.72, 0.8, 32]} />
                <meshBasicMaterial color="#7DD3FC" />
              </mesh>

              <group position={[0, 0, 0]}>
                <CuteCharacter
                  profile={profile}
                  wornItems={[]}
                  previewSpin={true}
                />
              </group>
            </Canvas>

            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg bg-white/90 border border-slate-200 text-xs font-semibold text-slate-800 whitespace-nowrap">
              {profile.name.trim() || '신입 엔지니어'} · 예비 실습생
            </div>
          </div>

          <div className="text-xs text-slate-500 flex items-center justify-between pt-2 border-t border-slate-200/80">
            <span>실습 구역: 탈의실 → 에어샤워</span>
            <span>목표: 무분진 입실 완료</span>
          </div>
        </div>

        {/* Right: Character Customization Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 p-6 md:p-8 flex flex-col justify-between gap-6"
        >
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                캐릭터 만들기 (Character Setup)
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                이름과 외형을 고르고 클린룸 탈의실(Gowning Room)로 입장하세요.
              </p>
            </div>

            {/* Name Input */}
            <div>
              <label
                htmlFor="player-name"
                className="block text-sm font-semibold text-slate-800 mb-2"
              >
                실습생 이름 (Name)
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="player-name"
                  type="text"
                  maxLength={12}
                  value={profile.name}
                  onChange={(e) => onChange({ ...profile, name: e.target.value })}
                  placeholder="이름을 입력하세요 (예: 지수)"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors"
                />
              </div>
            </div>

            {/* Skin Tone (4 choices) */}
            <div>
              <span className="block text-sm font-semibold text-slate-800 mb-2.5">
                피부색 (Skin Tone · 4종)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {CHARACTER_OPTIONS.skinTones.map((tone) => {
                  const selected = profile.skinToneId === tone.id;
                  return (
                    <button
                      key={tone.id}
                      type="button"
                      onClick={() => onChange({ ...profile, skinToneId: tone.id })}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all min-h-[44px] ${
                        selected
                          ? 'border-sky-600 bg-sky-50 text-slate-900 ring-1 ring-sky-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-full border border-black/10 shrink-0"
                        style={{ backgroundColor: tone.color }}
                      />
                      <span className="text-xs font-semibold truncate">
                        {tone.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hair Style (3 choices) */}
            <div>
              <span className="block text-sm font-semibold text-slate-800 mb-2.5">
                머리 모양 (Hair Style · 3종)
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {CHARACTER_OPTIONS.hairStyles.map((style) => {
                  const selected = profile.hairStyle === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() =>
                        onChange({ ...profile, hairStyle: style.id as HairStyleId })
                      }
                      className={`px-3 py-2.5 rounded-xl border text-center transition-all min-h-[44px] ${
                        selected
                          ? 'border-sky-600 bg-sky-50 text-sky-900 ring-1 ring-sky-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs sm:text-sm font-semibold whitespace-nowrap">
                        {style.label}
                      </div>
                      <div className="text-[11px] text-slate-500 whitespace-nowrap">
                        {style.englishLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hair Color (5 choices) */}
            <div>
              <span className="block text-sm font-semibold text-slate-800 mb-2.5">
                머리색 (Hair Color · 5종)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {CHARACTER_OPTIONS.hairColors.map((hc) => {
                  const selected = profile.hairColorId === hc.id;
                  return (
                    <button
                      key={hc.id}
                      type="button"
                      onClick={() => onChange({ ...profile, hairColorId: hc.id })}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border transition-all min-h-[44px] ${
                        selected
                          ? 'border-sky-600 bg-sky-50 text-slate-900 ring-1 ring-sky-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: hc.color }}
                      />
                      <span className="text-xs font-medium truncate">
                        {hc.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Submit CTA */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              PC: WASD·방향키 이동 / 드래그 시점 회전 / E 상호작용
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-bold text-sm transition-colors shadow-sm whitespace-nowrap shrink-0 min-h-[46px]"
            >
              <Sparkles className="w-4 h-4" />
              <span>실습 시작하기</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
