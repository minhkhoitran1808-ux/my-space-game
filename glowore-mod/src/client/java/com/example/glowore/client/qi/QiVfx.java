package com.example.glowore.client.qi;

import com.example.glowore.GlowOreMod;
import com.example.glowore.client.CultivationClientState;
import com.example.glowore.network.QiPayloads;
import com.example.glowore.vfx.QiTierVisual;
import java.util.ArrayList;
import java.util.List;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.world.phys.Vec3;

/**
 * Điều phối hiệu ứng hạt khí phía client: quả cầu (idle + đang bị hút), vụ nổ thu hấp, hào quang. Tick mỗi tick client.
 * Lỗi hiển thị không được làm hỏng bộ xử lý gói tin / vòng lặp game (ném lỗi ở đó = client bị ngắt kết nối) → bọc try/catch,
 * chỉ ghi log lần đầu.
 */
public final class QiVfx {
	/** Số vụ nổ tối đa cùng lúc (bản gốc: 4; client cho bấm tới 10 lần/giây nên cho nhiều hơn một chút). */
	private static final int MAX_BURSTS = 6;

	private static final List<QiOrb> ABSORBING = new ArrayList<>();
	private static final List<QiBurst> BURSTS = new ArrayList<>();
	private static final double[] HAND = new double[3];
	private static final double[] CAMERA = new double[3];
	private static QiAura aura;
	private static long clientTick;
	private static long nextBurstId = 1;
	private static boolean errorLogged;
	/** Đang mở màn hình khác (túi đồ, menu...): tắt hiệu ứng, bật lại khi đóng nếu vẫn đang tu luyện. */
	private static boolean suspended;

	private QiVfx() {
	}

	// ------------------------------------------------------------------ vòng đời hạt

	/** Tạo quả cầu cho hạt mới từ server. Trả null nếu không vẽ được (không ảnh hưởng gameplay). */
	public static QiOrb spawnOrb(QiPayloads.Particle p, int lifetime) {
		try {
			return QiOrb.create(p, lifetime);
		} catch (RuntimeException e) {
			logOnce("Không vẽ được hạt khí", e);
			return null;
		}
	}

	/** Người chơi bấm trúng hạt: hạt bay về tay rồi nổ. Client vẫn đã xóa hạt khỏi danh sách có thể bấm. */
	public static void absorb(QiOrb orb) {
		if (orb == null || orb.isRemoved()) return;
		try {
			orb.startAbsorb();
			ABSORBING.add(orb);
		} catch (RuntimeException e) {
			orb.remove();
			logOnce("Không thu hấp được hạt khí", e);
		}
	}

	// ------------------------------------------------------------------ hào quang

	public static void setAura(boolean on) {
		try {
			ClientLevel level = Minecraft.getInstance().level;
			if (on && aura == null && level != null) {
				aura = new QiAura(level);
			} else if (!on && aura != null) {
				aura.remove();
				aura = null;
			}
		} catch (RuntimeException e) {
			logOnce("Không dựng được hào quang", e);
		}
	}

	// ------------------------------------------------------------------ tick

	/** Hiệu ứng đang bật: đang tu luyện và không mở màn hình khác. */
	public static boolean effectsOn() {
		return CultivationClientState.active() && !suspended;
	}

	public static void tick() {
		clientTick++;
		Minecraft mc = Minecraft.getInstance();
		LocalPlayer player = mc.player;
		if (player == null || mc.level == null) return;
		try {
			boolean wasSuspended = suspended;
			suspended = mc.gui.screen() != null;
			if (suspended != wasSuspended && aura != null) aura.setSuspended(suspended);
			boolean on = effectsOn();
			QiDimOverlay.tick(on);
			QiSounds.ambient(on);

			updateHand(player);
			Vec3 cam = mc.gameRenderer.mainCamera().position();
			CAMERA[0] = cam.x;
			CAMERA[1] = cam.y;
			CAMERA[2] = cam.z;

			for (CultivationClientState.Shown s : CultivationClientState.particles()) {
				if (s.orb() != null) s.orb().tickIdle(clientTick);
			}

			for (int i = ABSORBING.size() - 1; i >= 0; i--) {
				QiOrb orb = ABSORBING.get(i);
				if (orb.isRemoved()) {
					ABSORBING.remove(i);
				} else if (orb.tickAbsorb(clientTick, HAND)) {
					spawnBurst(orb.tierId());
					orb.remove();
					ABSORBING.remove(i);
				}
			}

			for (int i = BURSTS.size() - 1; i >= 0; i--) {
				QiBurst b = BURSTS.get(i);
				b.tick();
				if (b.isDone()) BURSTS.remove(i);
			}

			if (aura != null && !suspended) aura.tick(clientTick, player);
		} catch (RuntimeException e) {
			logOnce("Lỗi khi cập nhật hiệu ứng hạt khí", e);
		}
	}

	private static void spawnBurst(String tierId) {
		ClientLevel level = Minecraft.getInstance().level;
		if (level == null) return;
		while (BURSTS.size() >= MAX_BURSTS) BURSTS.remove(0).remove();
		BURSTS.add(new QiBurst(QiTierVisual.of(tierId), HAND, nextBurstId++, level));
		QiSounds.burst(tierId, HAND[0], HAND[1], HAND[2]);
	}

	/**
	 * Hệ số mờ theo khoảng cách tới CAMERA THẬT (góc nhìn thứ nhất: mắt; thứ ba: sau lưng): hiệu ứng sát camera quá to và che
	 * tầm nhìn nên biến mất hẳn dưới 0.45 block và hiện đủ từ 1.6 block.
	 */
	public static float nearFade(double x, double y, double z) {
		if (suspended) return 0f; // mở màn hình khác → ẩn mọi hiệu ứng
		double dx = x - CAMERA[0], dy = y - CAMERA[1], dz = z - CAMERA[2];
		return (float) com.example.glowore.vfx.QiVfxMath.smoothstep(0.45, 1.6, Math.sqrt(dx * dx + dy * dy + dz * dz));
	}

	/**
	 * Vị trí "bàn tay thu hấp" (handAnchor trong bản gốc): trước mặt, hơi lệch phải và thấp hơn mắt.
	 * Trong góc nhìn thứ nhất hạt bay về phía dưới-phải màn hình như đang nắm lấy.
	 */
	private static void updateHand(LocalPlayer player) {
		Vec3 eye = player.getEyePosition(1.0f);
		Vec3 look = player.getViewVector(1.0f);
		Vec3 right = look.cross(new Vec3(0, 1, 0));
		if (right.lengthSqr() < 1.0e-4) { // nhìn thẳng lên/xuống: lấy phải theo hướng quay thân
			double yaw = Math.toRadians(player.getYRot());
			right = new Vec3(-Math.cos(yaw), 0, -Math.sin(yaw));
		}
		right = right.normalize();
		HAND[0] = eye.x + look.x * 0.9 + right.x * 0.35;
		HAND[1] = eye.y + look.y * 0.9 - 0.38;
		HAND[2] = eye.z + look.z * 0.9 + right.z * 0.35;
	}

	// ------------------------------------------------------------------ dọn dẹp

	/** Dọn mọi thứ đang bay / nổ / hào quang (ngắt kết nối, đổi chiều). */
	public static void clearAll() {
		QiDimOverlay.reset();
		QiSounds.resetAmbient();
		for (QiOrb orb : ABSORBING) orb.remove();
		ABSORBING.clear();
		for (QiBurst b : BURSTS) b.remove();
		BURSTS.clear();
		if (aura != null) {
			aura.remove();
			aura = null;
		}
	}

	private static void logOnce(String message, RuntimeException e) {
		if (!errorLogged) {
			errorLogged = true;
			GlowOreMod.LOGGER.error(message + " (chỉ báo một lần)", e);
		}
	}
}
