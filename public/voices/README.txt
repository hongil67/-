이 폴더(public/voices/)에 챔피언 및 아나운서 음성 .wav 파일을 넣으면 게임에서 자동으로 최우선 재생됩니다.
파일이 없는 대사만 기존 Gemini TTS 및 브라우저 음성으로 폴백됩니다.

[챔피언 파일 이름 규칙: 챔피언이름_상황.wav]
- 선택 대사: {id}_select.wav (예: lumen_select.wav, argon_select.wav)
- 스킬 대사: {id}_skill.wav (예: lumen_skill.wav, argon_skill.wav)
- 장비 접근: {id}_approach_1.wav ~ _3.wav (또는 단일 {id}_approach.wav)
- 공정 성공: {id}_success_1.wav ~ _3.wav (또는 단일 {id}_success.wav)
- 실수/경고: {id}_fail_1.wav ~ _3.wav (또는 단일 {id}_fail.wav)

챔피언 ID 목록: lumen, argon, sputty, ground, dopan, hepa

[아나운서 파일 이름 규칙 (선택)]
- announcer_welcome.wav
- announcer_particle_spawn.wav
- announcer_first_layer.wav
- announcer_triple_clear.wav
- announcer_quadra_clear.wav
- announcer_penta_clear.wav
- announcer_particle_slain.wav
- announcer_multi_clean.wav
- announcer_wafer_contaminated.wav
- announcer_victory.wav
