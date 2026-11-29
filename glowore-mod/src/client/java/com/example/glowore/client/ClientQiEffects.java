package com.example.glowore.client;

import com.example.glowore.client.qi.QiSounds;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.core.particles.DustParticleOptions;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.RandomSource;

/**
 * Hiệu ứng lúc bắt đầu / dừng tu luyện (vòng hạt bốc lên, khói tan) — giữ từ bản của người dùng.
 * Âm thanh bắt đầu / dừng dùng âm "đổi tư thế" ported từ playPoseShiftSound (QiSounds); riêng bị đánh / chết giữ tiếng kính vỡ.
 * Hạt khí, hiệu ứng thu hấp bùng nổ và hào quang nằm ở {@code client.qi} (port từ refs/qi-vfx).
 */
public final class ClientQiEffects {
	private static final int RING_RGB = 0x99E6FF;

	private ClientQiEffects() {
	}

	private static double jitter(RandomSource r, double amount) {
		return (r.nextDouble() - 0.5) * amount;
	}

	// ==================== Bắt đầu / dừng ====================
	public static void onStartCultivation() {
		Minecraft mc = Minecraft.getInstance();
		LocalPlayer p = mc.player;
		ClientLevel level = mc.level;
		if (p == null || level == null) return;
		for (int i = 0; i < 24; i++) {
			double angle = i * Math.PI * 2 / 24;
			level.addParticle(new DustParticleOptions(RING_RGB, 1.2f),
					p.getX() + Math.cos(angle) * 1.4, p.getY() + 0.2, p.getZ() + Math.sin(angle) * 1.4, 0, 0.08, 0);
		}
		QiSounds.shiftStart(p.getX(), p.getY(), p.getZ());
	}

	/** @param reason khóa lý do server gửi (manual, damaged, died, dimension, cap, no_milestone...) */
	public static void onStopCultivation(String reason) {
		Minecraft mc = Minecraft.getInstance();
		LocalPlayer p = mc.player;
		ClientLevel level = mc.level;
		if (p == null || level == null) return;
		RandomSource r = level.getRandom();
		for (int i = 0; i < 15; i++) {
			level.addParticle(ParticleTypes.POOF, p.getX() + jitter(r, 1.0), p.getY() + 1.0 + r.nextDouble() * 0.5,
					p.getZ() + jitter(r, 1.0), 0, 0.02, 0);
		}
		if ("damaged".equals(reason) || "died".equals(reason)) {
			level.playLocalSound(p.getX(), p.getY(), p.getZ(), SoundEvents.GLASS_BREAK, SoundSource.PLAYERS, 0.4f, 0.8f, false);
		} else {
			QiSounds.shiftStop(p.getX(), p.getY(), p.getZ());
		}
	}
}
