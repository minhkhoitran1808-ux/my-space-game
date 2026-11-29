package com.example.glowore.client;

import com.example.glowore.network.QiPayloads;
import java.util.Map;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.core.particles.DustParticleOptions;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.RandomSource;

/** Hiệu ứng hình ảnh + âm thanh phía client cho hạt khí (chỉ để hiển thị; server mới là nguồn sự thật). */
public final class ClientQiEffects {
	/** Màu RGB (0xRRGGBB) theo khóa màu trong config. 26.3: DustParticleOptions nhận màu dạng int. */
	private static final Map<String, Integer> COLOR_RGB = Map.of(
			"white", 0xF2F2FA,
			"green", 0x40E659,
			"blue", 0x4D8CFF,
			"purple", 0xB340F2,
			"orange", 0xFF8C26);
	private static final int AURA_RGB = 0x73BFFF;
	private static final int RING_RGB = 0x99E6FF;
	/** Vẽ lại hạt mỗi bấy nhiêu tick khi hạt còn sống (hạt bụi vanilla tự tắt sau ~1 giây). */
	private static final int SUSTAIN_INTERVAL = 4;

	private ClientQiEffects() {
	}

	private static int colorOf(String color) {
		return COLOR_RGB.getOrDefault(color, COLOR_RGB.get("white"));
	}

	private static float sizeOf(String color) {
		return switch (color) {
			case "purple", "orange" -> 1.4f;
			case "blue" -> 1.15f;
			default -> 1.0f;
		};
	}

	private static boolean rare(String color) {
		return "purple".equals(color) || "orange".equals(color);
	}

	private static double jitter(RandomSource r, double amount) {
		return (r.nextDouble() - 0.5) * amount;
	}

	// ==================== Hạt sinh ra ====================
	public static void onParticleSpawn(QiPayloads.Particle p) {
		ClientLevel level = Minecraft.getInstance().level;
		if (level == null) return;
		RandomSource r = level.getRandom();
		int rgb = colorOf(p.color());
		float size = sizeOf(p.color());

		level.addParticle(new DustParticleOptions(rgb, size), p.x(), p.y(), p.z(), 0, 0.01, 0);
		for (int i = 0; i < 2; i++) {
			level.addParticle(new DustParticleOptions(rgb, size * 0.6f),
					p.x() + jitter(r, 0.15), p.y() + jitter(r, 0.15), p.z() + jitter(r, 0.15), 0, 0.008, 0);
		}
		if (rare(p.color())) {
			level.addParticle(ParticleTypes.END_ROD, p.x(), p.y(), p.z(), 0, 0.02, 0);
		}
	}

	/** Vẽ duy trì hạt đang sống (gọi mỗi tick; chỉ phát hạt mỗi {@link #SUSTAIN_INTERVAL} tick). */
	public static void sustain(QiPayloads.Particle p, long clientTick) {
		if ((clientTick + p.id()) % SUSTAIN_INTERVAL != 0) return;
		ClientLevel level = Minecraft.getInstance().level;
		if (level == null) return;
		level.addParticle(new DustParticleOptions(colorOf(p.color()), sizeOf(p.color())), p.x(), p.y(), p.z(), 0, 0, 0);
		if (rare(p.color()) && level.getRandom().nextInt(3) == 0) {
			level.addParticle(ParticleTypes.END_ROD, p.x(), p.y(), p.z(), 0, 0.01, 0);
		}
	}

	// ==================== Bấm trúng hạt ====================
	public static void onParticleClick(String color, double x, double y, double z) {
		Minecraft mc = Minecraft.getInstance();
		ClientLevel level = mc.level;
		if (level == null || mc.player == null) return;
		RandomSource r = level.getRandom();
		int rgb = colorOf(color);

		for (int i = 0; i < 12; i++) {
			level.addParticle(new DustParticleOptions(rgb, 1.3f), x, y, z, jitter(r, 0.35), jitter(r, 0.35), jitter(r, 0.35));
		}
		switch (color) {
			case "orange" -> {
				for (int i = 0; i < 6; i++) {
					level.addParticle(ParticleTypes.FLAME, x, y, z, jitter(r, 0.2), jitter(r, 0.2), jitter(r, 0.2));
				}
				level.playLocalSound(x, y, z, SoundEvents.AMETHYST_BLOCK_CHIME, SoundSource.PLAYERS, 0.7f, 1.4f, false);
			}
			case "purple" -> {
				for (int i = 0; i < 5; i++) {
					level.addParticle(ParticleTypes.WITCH, x, y, z, jitter(r, 0.15), jitter(r, 0.15), jitter(r, 0.15));
				}
				level.playLocalSound(x, y, z, SoundEvents.AMETHYST_BLOCK_HIT, SoundSource.PLAYERS, 0.6f, 1.6f, false);
			}
			case "blue" -> level.playLocalSound(x, y, z, SoundEvents.EXPERIENCE_ORB_PICKUP, SoundSource.PLAYERS, 0.45f, 1.3f, false);
			default -> level.playLocalSound(x, y, z, SoundEvents.EXPERIENCE_ORB_PICKUP, SoundSource.PLAYERS, 0.35f, 1.1f, false);
		}
	}

	// ==================== Hào quang khi đang tu luyện ====================
	public static void tickAura() {
		if (!CultivationClientState.active()) return;
		Minecraft mc = Minecraft.getInstance();
		LocalPlayer player = mc.player;
		ClientLevel level = mc.level;
		if (player == null || level == null) return;

		double time = player.tickCount * 0.12;
		double radius = 1.1;
		for (int i = 0; i < 3; i++) {
			double angle = time + i * (Math.PI * 2 / 3);
			double x = player.getX() + Math.cos(angle) * radius;
			double y = player.getY() + 0.9 + Math.sin(time * 0.7 + i) * 0.25;
			double z = player.getZ() + Math.sin(angle) * radius;
			level.addParticle(new DustParticleOptions(AURA_RGB, 0.7f), x, y, z, 0, 0.01, 0);
		}
		if (player.tickCount % 8 == 0) {
			RandomSource r = level.getRandom();
			level.addParticle(ParticleTypes.END_ROD, player.getX() + jitter(r, 0.6), player.getY() + 1.2,
					player.getZ() + jitter(r, 0.6), 0, 0.04, 0);
		}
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
		level.playLocalSound(p.getX(), p.getY(), p.getZ(), SoundEvents.BEACON_ACTIVATE, SoundSource.PLAYERS, 0.5f, 1.4f, false);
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
			level.playLocalSound(p.getX(), p.getY(), p.getZ(), SoundEvents.BEACON_DEACTIVATE, SoundSource.PLAYERS, 0.35f, 1.2f, false);
		}
	}
}
