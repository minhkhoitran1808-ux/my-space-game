package com.example.glowore.client;

import com.example.glowore.GlowOreMod;
import com.example.glowore.config.LinhKhiConfig;
import com.example.glowore.cultivation.QiMath;
import net.fabricmc.fabric.api.event.client.player.ClientPreAttackCallback;
import net.minecraft.client.Minecraft;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.world.phys.Vec3;

/**
 * Bấm hạt bằng tâm màn hình + chuột trái (Phần 6C).
 *
 * <p>Chặn đánh/đào: {@link ClientPreAttackCallback} — Fabric gọi trong {@code Minecraft.handleKeybinds}; trả {@code true}
 * thì hủy cả {@code startAttack} (một lần bấm) lẫn {@code continueAttack} (giữ chuột để đào). Xem API_NOTES.md.
 *
 * <p>Mỗi lần bấm: tia từ mắt theo hướng nhìn, dài {@code clickRange}, cắt quả cầu bán kính {@code clickRadius} quanh vị trí
 * server gửi của từng hạt; lấy hạt gần nhất trúng. Trúng → gửi qi_click, hiệu ứng, xóa hạt ngay (server kiểm tra lại).
 * Trượt → không làm gì. Tối đa {@code clientMaxClicksPerSecond} lần bấm/giây phía client.
 */
public final class QiClickHandler {
	private static QiMath.RateLimiter limiter;
	private static int limiterMax = -1;
	private static long clientTick;

	private QiClickHandler() {
	}

	public static void register() {
		ClientPreAttackCallback.EVENT.register((client, player, clicks) -> {
			if (!CultivationClientState.active()) return false; // không tu luyện: đánh/đào bình thường
			if (clicks > 0) {
				for (int i = 0; i < clicks; i++) clickFromCrosshair(player);
			}
			return true; // đang tu luyện: không đánh, không đào
		});
	}

	static void tick() {
		clientTick++;
	}

	/** @return id hạt vừa bấm trúng, hoặc -1 nếu trượt / bị giới hạn tốc độ. */
	public static int clickFromCrosshair(LocalPlayer player) {
		LinhKhiConfig.QiParticles cfg = LinhKhiConfig.get().qiParticles;
		if (limiter == null || limiterMax != cfg.clientMaxClicksPerSecond) {
			limiterMax = cfg.clientMaxClicksPerSecond;
			limiter = new QiMath.RateLimiter(limiterMax);
		}
		if (!limiter.tryAcquire(clientTick)) return -1;

		Vec3 eye = player.getEyePosition(1.0f);
		Vec3 look = player.getViewVector(1.0f);
		int bestId = -1;
		double bestT = Double.MAX_VALUE;
		for (CultivationClientState.Shown s : CultivationClientState.particles()) {
			var p = s.particle();
			// vị trí đang hiển thị (hạt lơ lửng lên xuống) để bấm đúng chỗ người chơi thấy
			double t = QiMath.raySphere(eye.x, eye.y, eye.z, look.x, look.y, look.z, s.x(), s.y(), s.z(),
					cfg.clickRadius, cfg.clickRange);
			if (t >= 0 && t < bestT) {
				bestT = t;
				bestId = p.id();
			}
		}
		if (bestId >= 0) CultivationClientState.click(bestId);
		return bestId;
	}

	// ------------------------------------------------------------------ debug: tự ngắm (chỉ để test)

	/**
	 * Bật bằng biến môi trường GLOWORE_DEBUG_AUTOAIM. Không có ở bản chơi thường.
	 * "1" = tự xoay góc nhìn vào hạt rồi bấm bằng tia ngắm thật; "2" = chỉ bấm hạt đầu tiên, KHÔNG xoay camera
	 * (để quay video kiểm tra hình ảnh thu hấp / nổ với camera đứng yên).
	 */
	private static final String AUTO_AIM_MODE = System.getenv("GLOWORE_DEBUG_AUTOAIM");
	private static final boolean AUTO_AIM = "1".equals(AUTO_AIM_MODE) || "2".equals(AUTO_AIM_MODE);
	private static int autoAimStep;

	/**
	 * Mỗi 8 tick: 3 lần nhắm vào một hạt rồi bấm, 1 lần nhắm lên trời rồi bấm (thử trượt).
	 * Đi qua đúng {@link #clickFromCrosshair} như chuột thật.
	 */
	static void debugAutoAim(Minecraft client) {
		if (!AUTO_AIM || !CultivationClientState.active() || client.player == null || clientTick % 8 != 0) return;
		LocalPlayer player = client.player;
		if ("2".equals(AUTO_AIM_MODE)) {
			var first = CultivationClientState.particles().iterator();
			if (first.hasNext()) CultivationClientState.click(first.next().particle().id());
			return;
		}
		autoAimStep++;
		if (autoAimStep % 4 == 0) {
			player.setXRot(-90f); // nhìn thẳng lên trời
			int hit = clickFromCrosshair(player);
			GlowOreMod.LOGGER.info("DEBUG tự ngắm: nhắm lên trời → {}", hit < 0 ? "trượt" : "TRÚNG #" + hit);
			return;
		}
		var it = CultivationClientState.particles().iterator();
		if (!it.hasNext()) return;
		var p = it.next().particle();
		Vec3 eye = player.getEyePosition(1.0f);
		double dx = p.x() - eye.x, dy = p.y() - eye.y, dz = p.z() - eye.z;
		float yaw = (float) Math.toDegrees(Math.atan2(-dx, dz));
		float pitch = (float) -Math.toDegrees(Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)));
		player.setYRot(yaw);
		player.setXRot(pitch);
		int hit = clickFromCrosshair(player);
		GlowOreMod.LOGGER.info("DEBUG tự ngắm: nhắm hạt #{} ({}) → {}", p.id(), p.color(), hit < 0 ? "trượt" : "trúng #" + hit);
	}
}
