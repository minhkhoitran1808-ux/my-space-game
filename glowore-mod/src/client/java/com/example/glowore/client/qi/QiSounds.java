package com.example.glowore.client.qi;

import com.example.glowore.GlowOreMod;
import java.util.HashMap;
import java.util.Map;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.resources.Identifier;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundSource;

/**
 * Âm thanh của hệ thống hạt khí: các file ogg trong assets/glowore/sounds/qi (dựng từ qiAudioSpec.ts bởi
 * tools/gen_qi_assets.py), khai báo trong sounds.json là {@code glowore:qi.pull.<màu>}, {@code qi.burst.<màu>},
 * {@code qi.shift.start/stop}. Chỉ phát ở client nên SoundEvent không cần đăng ký vào registry (tránh bắt buộc đồng bộ
 * registry với server).
 */
public final class QiSounds {
	/** Hệ số âm lượng chung của nhóm âm này (1.0 = đúng như file). */
	private static final float VOLUME = 0.9f;
	private static final Map<String, SoundEvent> EVENTS = new HashMap<>();

	private QiSounds() {
	}

	private static SoundEvent event(String path) {
		return EVENTS.computeIfAbsent(path,
				p -> SoundEvent.createVariableRangeEvent(Identifier.fromNamespaceAndPath(GlowOreMod.MOD_ID, p)));
	}

	private static void play(String path, double x, double y, double z, float volume) {
		ClientLevel level = Minecraft.getInstance().level;
		if (level == null) return;
		level.playLocalSound(x, y, z, event(path), SoundSource.PLAYERS, volume * VOLUME, 1.0f, false);
	}

	/** playPullSound: lúc hạt bắt đầu bị hút. */
	public static void pull(String tierId, double x, double y, double z) {
		play("qi.pull." + tierId, x, y, z, 1.0f);
	}

	/** playBurstSound: lúc hạt chạm tay và nổ. */
	public static void burst(String tierId, double x, double y, double z) {
		play("qi.burst." + tierId, x, y, z, 1.0f);
	}

	/** playPoseShiftSound('meditating'): bắt đầu tu luyện. */
	public static void shiftStart(double x, double y, double z) {
		play("qi.shift.start", x, y, z, 0.8f);
	}

	private static QiAmbientSound ambient;

	/**
	 * Âm nền khi tu luyện. {@code audible} = đang tu luyện và không mở màn hình khác; false → giảm dần rồi dừng.
	 * Âm lượng lấy từ config (0 = tắt hẳn).
	 */
	public static void ambient(boolean audible) {
		float volume = (float) com.example.glowore.config.LinhKhiConfig.get().qiParticles.ambientSoundVolume;
		if (audible && volume > 0f) {
			if (ambient == null || ambient.isStopped() || ambient.isEnding()) {
				ambient = new QiAmbientSound(volume);
				Minecraft.getInstance().getSoundManager().play(ambient);
			} else {
				ambient.setTarget(volume);
			}
		} else if (ambient != null) {
			ambient.fadeOut();
			if (ambient.isStopped()) ambient = null;
		}
	}

	/** Ngắt kết nối: bỏ tham chiếu (game tự dọn âm thanh). */
	static void resetAmbient() {
		if (ambient != null && !ambient.isStopped()) ambient.fadeOut();
		ambient = null;
	}

	/** playPoseShiftSound('standing'): dừng tu luyện. */
	public static void shiftStop(double x, double y, double z) {
		play("qi.shift.stop", x, y, z, 0.8f);
	}
}
