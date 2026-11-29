package com.example.glowore.client.qi;

import com.example.glowore.vfx.QiTierVisual;
import com.example.glowore.vfx.QiVfxMath;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;

/**
 * Hiệu ứng thu hấp bùng nổ ("Thu hấp / nổ") — port của khối "Absorption Burst Explosion Pool" trong QiViewport.tsx:
 * vòng sốc nở ra (RingGeometry) + tia sao trung tâm (flash sprite) + 26 mảnh vỡ bay tỏa (InstancedMesh octahedron),
 * 6 mảnh đầu là mảnh "sao". Thời gian, đường bay, kích thước, độ đục lấy từ {@link QiVfxMath}.
 */
final class QiBurst {
	/** Mảnh nổ bản gốc là khối bát diện bán kính 0.055 — rất nhỏ; nhân lên để thấy rõ trong game. */
	private static final float SHARD_K = 2.2f;
	/** Vòng sốc: bán kính ngoài 0.22 × tỉ lệ (tối đa 5.15) ≈ 1.1 block ở bản gốc. */
	private static final float RING_K = 1.25f;
	/** Tia sao trung tâm 1.45 block quá lớn khi bay sát mặt người chơi → thu nhỏ. */
	private static final float FLASH_K = 0.45f;

	private final QiTierVisual tier;
	private final double ox;
	private final double oy;
	private final double oz;
	private final QiVfxMath.BurstFragment[] fragments;
	private final QiQuad ring;
	private final QiQuad flash;
	private final QiQuad[] shards;
	private int age;
	private boolean done;

	QiBurst(QiTierVisual tier, double[] origin, long burstId, ClientLevel level) {
		this.tier = tier;
		this.ox = origin[0];
		this.oy = origin[1];
		this.oz = origin[2];
		this.fragments = QiVfxMath.createBurstFragments(burstId, QiVfxMath.BURST_FRAGMENTS);
		this.ring = quad(level, QiSprites.RING);
		this.flash = quad(level, QiSprites.STAR);
		this.shards = new QiQuad[fragments.length];
		for (int i = 0; i < fragments.length; i++) {
			shards[i] = quad(level, fragments[i].isStar() ? QiSprites.STAR : QiSprites.SHARD);
		}
		tick(); // đặt trạng thái n = 0 ngay để không nháy khung đầu
	}

	private QiQuad quad(ClientLevel level, String sprite) {
		QiQuad q = new QiQuad(level, ox, oy, oz, QiSprites.get(sprite));
		Minecraft.getInstance().particleEngine.add(q);
		return q;
	}

	boolean isDone() {
		return done;
	}

	void tick() {
		if (done) return;
		double n = Math.min(1.0, age * 0.05 / QiVfxMath.BURST_DURATION);

		// vòng sốc hướng về camera
		ring.moveTo(ox, oy, oz);
		ring.style((float) (0.22 * QiVfxMath.ringScale(n) / 0.96) * RING_K,
				(float) QiVfxMath.ringOpacity(n) * QiVfx.nearFade(ox, oy, oz), tier.rimRgb(), 1.3f);

		// tia sao trung tâm
		double fs = QiVfxMath.flashScale(n);
		flash.moveTo(ox, oy, oz);
		if (fs > 0) flash.style((float) (fs * 0.5) * FLASH_K, (float) QiVfxMath.flashOpacity(n) * QiVfx.nearFade(ox, oy, oz), tier.coreRgb(), 1.2f);
		else flash.hide();

		// mảnh vỡ
		for (int i = 0; i < fragments.length; i++) {
			var f = fragments[i];
			double dist = QiVfxMath.fragmentDistance(f.speed(), n);
			double sx = ox + f.dx() * dist, sy = oy + f.dy() * dist - QiVfxMath.fragmentDrop(n), sz = oz + f.dz() * dist;
			shards[i].moveTo(sx, sy, sz);
			float s = (float) (0.055 * QiVfxMath.fragmentScale(f, n)) * SHARD_K;
			shards[i].style(s, 0.95f * QiVfx.nearFade(sx, sy, sz), f.isStar() ? tier.coreRgb() : tier.rimRgb(), 1.25f);
			shards[i].roll((float) (n * 6 + i));
		}

		age++;
		if (age * 0.05 >= QiVfxMath.BURST_DURATION) remove();
	}

	void remove() {
		if (done) return;
		done = true;
		ring.remove();
		flash.remove();
		for (QiQuad q : shards) q.remove();
	}
}
