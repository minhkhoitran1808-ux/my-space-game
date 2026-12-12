package com.example.glowore.client.qi;

import com.example.glowore.vfx.QiVfxMath;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.player.LocalPlayer;

/**
 * Hào quang xoáy quanh người tu luyện — port của "Swirling Volumetric Qi Aura Ribbons" (buildCultivatorScene.ts)
 * với shader {@code createAuraRibbonMaterial}: 3 dải xoắn ốc, mỗi dải có dải sáng chạy dọc
 * (flow = fract(2u − t·speed), band = smoothstep…), mờ hai đầu sin(uπ), màu trộn A→B theo sin(2πu − 1.6t).
 *
 * <p>Bản gốc là ống 3D tô shader; ở đây mỗi dải là một chuỗi {@link #BEADS} quầng sáng nhỏ rải trên đường xoắn, độ đục
 * và màu từng hạt tính đúng theo công thức shader. Cả nhóm quay quanh trục y với tốc độ 0.24 rad/s như {@code auraGroup.rotation.y}.
 */
final class QiAura {
	private static final int BEADS = 44;
	/** Bán kính ống 0.018–0.032 ở bản gốc quá mảnh để thấy bằng quầng sáng → nhân lên. */
	private static final float TUBE_K = 5.0f;
	/** Độ đục 0.4–0.55 của shader gốc áp lên ống 3D; với quầng sáng nhỏ cần nhân thêm mới thấy rõ. */
	private static final float GAIN = 2.2f;

	private final QiQuad[][] beads = new QiQuad[QiVfxMath.AURA_HELIXES.length][BEADS];
	private final double[] p = new double[3];
	private boolean removed;

	QiAura(ClientLevel level) {
		for (int h = 0; h < beads.length; h++) {
			for (int i = 0; i < BEADS; i++) {
				QiQuad q = new QiQuad(level, 0, 0, 0, QiSprites.get(QiSprites.GLOW));
				Minecraft.getInstance().particleEngine.add(q);
				beads[h][i] = q;
			}
		}
	}

	void tick(long clientTick, LocalPlayer player) {
		if (removed || player == null) return;
		double t = clientTick * 0.05;
		double spin = t * 0.24;
		double cos = Math.cos(spin);
		double sin = Math.sin(spin);
		for (int h = 0; h < beads.length; h++) {
			var helix = QiVfxMath.AURA_HELIXES[h];
			for (int i = 0; i < BEADS; i++) {
				double u = (i + 0.5) / BEADS;
				QiVfxMath.helixPoint(helix, u, p);
				// quay nhóm quanh trục y
				double wx = player.getX() + p[0] * cos + p[2] * sin;
				double wz = player.getZ() - p[0] * sin + p[2] * cos;
				double wy = player.getY() + p[1];

				double band = QiVfxMath.ribbonBand(u, t, helix.speed());
				double fade = QiVfxMath.ribbonEndFade(u);
				double mix = QiVfxMath.ribbonColorMix(u, t);
				int rgb = mix(helix.colorA(), helix.colorB(), (float) mix);
				float alpha = (float) (band * fade * helix.opacity()) * GAIN;
				alpha *= QiVfx.nearFade(wx, wy, wz); // sát camera làm che tầm nhìn → mờ dần

				QiQuad q = beads[h][i];
				q.moveTo(wx, wy, wz);
				q.style((float) helix.tubeR() * TUBE_K, alpha, rgb, (float) (1.15 + band * 0.6));
			}
		}
	}

	private static int mix(int a, int b, float k) {
		int r = Math.round(((a >> 16) & 0xFF) * (1 - k) + ((b >> 16) & 0xFF) * k);
		int g = Math.round(((a >> 8) & 0xFF) * (1 - k) + ((b >> 8) & 0xFF) * k);
		int bl = Math.round((a & 0xFF) * (1 - k) + (b & 0xFF) * k);
		return (r << 16) | (g << 8) | bl;
	}

	/** Mở / đóng màn hình khác: ẩn hết dải ngay khi mở (không tick nữa), tick lại khi đóng. */
	void setSuspended(boolean suspended) {
		if (!suspended || removed) return;
		for (QiQuad[] row : beads) for (QiQuad q : row) q.hide();
	}

	void remove() {
		if (removed) return;
		removed = true;
		for (QiQuad[] row : beads) for (QiQuad q : row) q.remove();
	}
}
