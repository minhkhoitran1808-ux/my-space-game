package com.example.glowore.client.qi;

import com.example.glowore.network.QiPayloads;
import com.example.glowore.vfx.QiTierVisual;
import com.example.glowore.vfx.QiVfxMath;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;

/**
 * Một hạt khí trên màn hình — port của "ParticleVisual" trong QiViewport.tsx:
 * lõi (coreMesh) + quầng (haloSprite) + lõi sao (starSprite) + đuôi (trailSprites) + tàn lửa (emberSprites).
 *
 * <p><b>Mô phỏng shader.</b> Shader lõi (createQiCoreShaderMaterial: fresnel, "sss", xung nhịp, caustic, nhiễu nhiệt) là GLSL
 * trên mặt cầu 3D, không chạy được trong hệ particle billboard của game. Thay bằng 3 lớp quầng cộng sáng chồng nhau
 * (quầng ngoài màu {@code halo} ≈ số hạng fresnel, rìa màu {@code rim}, lõi màu {@code core} ≈ mix(rim, core, sss)),
 * rồi lặp lại các hiệu ứng theo thời gian bằng code: xung nhịp 0.9 + 0.1·sin(2.8t + pha), caustic (khúc xạ) làm rìa nhấp nháy,
 * nhiễu nhiệt của hạt cam làm lõi "thở" + pha màu lửa.
 *
 * <p><b>Khác bản gốc:</b> hạt đứng yên quanh vị trí server gửi (chỉ lơ lửng lên xuống) chứ không quay quanh người,
 * vì vị trí do server quyết định (cần khớp với tia bấm). Dải đuôi vì thế chỉ hiện lúc bay thu hấp. Kích thước nhân
 * {@link #WORLD_SCALE}: bản gốc vẽ hạt rất nhỏ cho cảnh cận, trong Minecraft phải đủ to để ngắm trúng ở xa 6 block.
 */
public final class QiOrb {
	/** Đơn vị cảnh của bản TS → block. */
	static final float WORLD_SCALE = 2.2f;
	private static final int FADE_TICKS = 10; // mờ dần 0.5 giây cuối
	private static final double BOB_SCALE = 0.5; // biên độ lơ lửng thu nhỏ để gần vị trí server dùng khi ngắm
	private static final int TRAIL_BEADS = 4;
	private static final int EMBERS = 2;

	private final QiTierVisual tier;
	private final QiVfxMath.OrbLook look;
	private final boolean hasStar;
	private final int lifetime;
	private final QiQuad halo;
	private final QiQuad rim;
	private final QiQuad core;
	private final QiQuad star;
	private final QiQuad[] embers;
	private QiQuad[] trail;
	private final double[][] history = new double[TRAIL_BEADS + 1][3];
	private int historyCount;

	private final double baseX;
	private final double baseY;
	private final double baseZ;
	/** Vị trí đang hiển thị (dùng để ngắm trúng). */
	private double x;
	private double y;
	private double z;
	private int age;
	private boolean absorbing;
	private double progress;
	private final double[] start = new double[3];
	private final double[] tmp = new double[3];
	private boolean removed;

	private QiOrb(QiPayloads.Particle p, int lifetime, ClientLevel level) {
		this.tier = QiTierVisual.of(p.color());
		this.look = QiVfxMath.orbLook(p.id(), tier.id());
		this.lifetime = lifetime;
		this.baseX = p.x();
		this.baseY = p.y();
		this.baseZ = p.z();
		this.x = baseX;
		this.y = baseY;
		this.z = baseZ;
		this.hasStar = tier.hasStarCore() || look.sizeClass() == QiVfxMath.SizeClass.LARGE;

		this.halo = quad(level, QiSprites.GLOW);
		this.rim = quad(level, QiSprites.GLOW);
		this.core = quad(level, QiSprites.GLOW);
		this.star = hasStar ? quad(level, QiSprites.STAR) : null;
		this.embers = new QiQuad[tier.hasHeatDistortion() ? EMBERS : 0];
		for (int i = 0; i < embers.length; i++) embers[i] = quad(level, QiSprites.GLOW);
	}

	private QiQuad quad(ClientLevel level, String sprite) {
		QiQuad q = new QiQuad(level, baseX, baseY, baseZ, QiSprites.get(sprite));
		Minecraft.getInstance().particleEngine.add(q);
		return q;
	}

	/** @return null nếu chưa có thế giới. */
	public static QiOrb create(QiPayloads.Particle p, int lifetime) {
		ClientLevel level = Minecraft.getInstance().level;
		if (level == null) return null;
		return new QiOrb(p, lifetime, level);
	}

	public String tierId() {
		return tier.id();
	}

	public double x() {
		return x;
	}

	public double y() {
		return y;
	}

	public double z() {
		return z;
	}

	public boolean isAbsorbing() {
		return absorbing;
	}

	public boolean isRemoved() {
		return removed;
	}

	// ------------------------------------------------------------------ lơ lửng (idle)

	/** Gọi mỗi tick client khi hạt đang chờ người chơi bấm. */
	public void tickIdle(long clientTick) {
		if (removed || absorbing) return;
		double t = clientTick * 0.05;
		age++;
		y = QiVfxMath.bobY(baseY, look.bobAmp() * BOB_SCALE, look.bobPhase(), t);
		float fade = age >= lifetime - FADE_TICKS ? Math.max(0, lifetime - age) / (float) FADE_TICKS : 1f;
		layout(t, 1.0f, fade);
	}

	// ------------------------------------------------------------------ thu hấp (absorbing)

	/** Bắt đầu bay về tay người chơi theo đường xoắn ốc (stepParticles, nhánh 'absorbing'). */
	public void startAbsorb() {
		if (removed || absorbing) return;
		absorbing = true;
		progress = 0;
		start[0] = x;
		start[1] = y;
		start[2] = z;
		historyCount = 0;
		if (tier.hasTrail()) {
			ClientLevel level = Minecraft.getInstance().level;
			if (level != null) {
				trail = new QiQuad[TRAIL_BEADS];
				for (int i = 0; i < TRAIL_BEADS; i++) trail[i] = quad(level, QiSprites.GLOW);
			}
		}
		QiSounds.pull(tier.id(), x, y, z);
	}

	/** @return true khi đã tới tay (người gọi sinh vụ nổ rồi gỡ quả cầu). */
	public boolean tickAbsorb(long clientTick, double[] hand) {
		if (removed || !absorbing) return false;
		double t = clientTick * 0.05;
		progress = Math.min(1.0, progress + 0.05 * QiVfxMath.ABSORB_RATE);
		QiVfxMath.absorbPosition(start, hand, progress, tmp);
		x = tmp[0];
		y = tmp[1];
		z = tmp[2];

		// lịch sử vị trí (mới nhất ở chỉ số 0) cho các hạt đuôi
		for (int i = Math.min(historyCount, history.length - 1); i > 0; i--) {
			System.arraycopy(history[i - 1], 0, history[i], 0, 3);
		}
		history[0][0] = x;
		history[0][1] = y;
		history[0][2] = z;
		historyCount = Math.min(historyCount + 1, history.length);

		layout(t, (float) QiVfxMath.absorbShrink(progress), 1f);
		if (trail != null) {
			float r = radius(t) * (float) QiVfxMath.absorbShrink(progress);
			for (int i = 0; i < trail.length; i++) {
				double[] h = history[Math.min(i + 1, historyCount - 1)];
				float falloff = 1f - (i + 1) / (float) (TRAIL_BEADS + 1);
				trail[i].moveTo(h[0], h[1], h[2]);
				trail[i].style(r * 2.4f * falloff * 0.5f, 0.45f, tier.rimRgb(), 1.2f);
			}
		}
		return progress >= 1.0;
	}

	// ------------------------------------------------------------------ vẽ

	private float radius(double t) {
		float pulse = 1f + 0.08f * (float) Math.sin(t * 2.8 + look.phaseOffset());
		return tier.baseRadius() * (float) look.scaleMultiplier() * pulse * WORLD_SCALE;
	}

	/** Đặt vị trí, kích thước, độ đục của từng lớp theo thời gian. */
	private void layout(double t, float shrink, float fade) {
		float r = radius(t) * shrink;
		float phase = (float) look.phaseOffset();
		float pulseGlow = 0.9f + 0.1f * (float) Math.sin(t * 2.8 + phase);
		float glow = Math.min(1.2f, tier.glowStrength() * pulseGlow);
		float fadeSize = 0.6f + 0.4f * fade; // co nhẹ khi mờ dần

		// caustic (khúc xạ): rìa nhấp nháy; nhiễu nhiệt (hạt cam): lõi "thở" + pha màu lửa
		float caustic = 1f;
		if (tier.hasRefraction()) {
			double wave = Math.sin(-t * 2.6 + phase + Math.sin(t));
			caustic = 0.85f + 0.15f * (float) QiVfxMath.smoothstep(0.25, 0.95, wave);
		}
		float coreWobble = 1f;
		int rimRgb = tier.rimRgb();
		if (tier.hasHeatDistortion()) {
			coreWobble = 1f + 0.07f * (float) Math.sin(t * 5.0 + phase) + 0.04f * (float) Math.cos(t * 3.8);
			double ember = QiVfxMath.smoothstep(0.2, 0.95, Math.sin(-t * 5.2 + phase));
			rimRgb = mixRgb(rimRgb, 0xFF5C0A, (float) (0.35 * ember));
		}

		fade *= QiVfx.nearFade(x, y, z); // hạt sát camera (góc nhìn thứ nhất) mờ đi để khỏi che tầm nhìn
		halo.moveTo(x, y, z);
		halo.style(r * 4.5f * 0.5f * fadeSize, (tier.id().equals("white") ? 0.62f : 0.78f) * glow * fade, tier.haloRgb(), 1.0f);
		rim.moveTo(x, y, z);
		rim.style(r * 1.6f * fadeSize, 0.95f * glow * fade * caustic, rimRgb, 1.1f);
		core.moveTo(x, y, z);
		core.style(r * 0.95f * coreWobble * fadeSize, 1.0f * fade, tier.coreRgb(), 1.15f);

		if (star != null) {
			star.moveTo(x, y, z);
			star.style(r * (tier.hasStarCore() ? 4.8f : 3.2f) * 0.5f * fadeSize, 0.92f * fade * pulseGlow, tier.coreRgb(), 1.0f);
			star.roll((float) (t * 0.4 + phase));
		}
		for (int e = 0; e < embers.length; e++) {
			double cyc = (t * 1.4 + phase + e * 0.5) % 1.0;
			embers[e].moveTo(x + Math.sin(t * 5 + e * 3.1) * r * 1.3,
					y + r * 0.8 + cyc * r * 3.4,
					z + Math.cos(t * 4.5 + e * 2.2) * r * 1.3);
			embers[e].style(r * 0.9f * (float) (1 - cyc) * 0.5f, 0.78f * fade, tier.haloRgb(), 1.0f);
		}
	}

	private static int mixRgb(int a, int b, float k) {
		int r = Math.round(((a >> 16) & 0xFF) * (1 - k) + ((b >> 16) & 0xFF) * k);
		int g = Math.round(((a >> 8) & 0xFF) * (1 - k) + ((b >> 8) & 0xFF) * k);
		int bl = Math.round((a & 0xFF) * (1 - k) + (b & 0xFF) * k);
		return (r << 16) | (g << 8) | bl;
	}

	/** Gỡ mọi quad ngay. */
	public void remove() {
		if (removed) return;
		removed = true;
		halo.remove();
		rim.remove();
		core.remove();
		if (star != null) star.remove();
		for (QiQuad e : embers) e.remove();
		if (trail != null) for (QiQuad q : trail) q.remove();
	}
}
