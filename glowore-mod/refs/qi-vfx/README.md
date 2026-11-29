# refs/qi-vfx — mã nguồn tham chiếu (chỉ đọc)

Bản sao các file văn bản của app AI Studio "Linh Khí Tu Tiên — 3D Spiritual Qi VFX Studio"
(repo `minhkhoitran1808-ux/mod`, commit `4cc0828`), dùng làm nguồn để port sang mod Minecraft.
KHÔNG biên dịch / không phải một phần của mod. Không có ảnh, không có `node_modules`.

Ánh xạ sang mod:

| Nguồn | Mod |
|---|---|
| `src/qi/qiSystem.ts` (phẩm chất, quỹ đạo, thu hấp, mảnh nổ) | `vfx/QiTierVisual`, `vfx/QiVfxMath` (main) + `client/qi/*` |
| `src/three/qiMaterials.ts` (texture, shader lõi, dải hào quang) | `tools/gen_qi_assets.py` (texture) + `client/qi/QiOrb`, `QiAura` (mô phỏng shader) |
| `src/audio/qiAudioSpec.ts`, `qiAudio.ts` | `tools/gen_qi_assets.py` (âm thanh) → `assets/glowore/sounds/qi/*.ogg` |
| `src/three/QiViewport.tsx` (dựng quả cầu, đuôi, mảnh nổ, vòng sốc) | `client/qi/QiOrb`, `QiBurst` |
