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

	static int colorOf(String color) {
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

	// ==================== Hạt sinh ra (Phần 6B) ====================

	/** Một hạt khí trên màn hình: lõi sáng + quầng mờ (+ sao lấp lánh nếu là hạt cam). Sống suốt đời hạt. */
	public record Orb(QiOrbParticle core, QiOrbParticle halo, QiOrbParticle star) {
		public void remove() {
			core.remove();
			halo.remove();
			if (star != null) star.remove();
		}
	}

	/** Tạo quả cầu sáng cho hạt (đưa thẳng vào ParticleEngine). Hạt cam: sáng hơn, lấp lánh, âm thanh riêng. */
	public static Orb spawnOrb(QiPayloads.Particle p, int lifetime) {
		// Lỗi hiển thị không được làm hỏng bộ xử lý gói tin (ném lỗi ở đó = client bị ngắt kết nối).
		try {
			return createOrb(p, lifetime);
		} catch (RuntimeException e) {
			if (!orbErrorLogged) {
				orbErrorLogged = true;
				com.example.glowore.GlowOreMod.LOGGER.error("Không vẽ được hạt khí (chỉ báo một lần)", e);
			}
			return null;
		}
	}

	private static boolean orbErrorLogged;

	private static Orb createOrb(QiPayloads.Particle p, int lifetime) {
		Minecraft mc = Minecraft.getInstance();
		ClientLevel level = mc.level;
		if (level == null) return null;
		int rgb = colorOf(p.color());
		boolean orange = "orange".equals(p.color());
		float core = switch (p.color()) {
			case "orange" -> 0.30f;
			case "purple" -> 0.27f;
			case "blue" -> 0.24f;
			default -> 0.22f;
		};
		float phase = (p.id() * 37) % 40;
		QiOrbParticle coreP = new QiOrbParticle(level, p.x(), p.y(), p.z(), "flash", rgb, core, 1.0f, lifetime, phase, orange);
		QiOrbParticle haloP = new QiOrbParticle(level, p.x(), p.y(), p.z(), "flash", rgb, core * 2.4f,
				orange ? 0.45f : 0.3f, lifetime, phase, orange);
		QiOrbParticle starP = orange
				? new QiOrbParticle(level, p.x(), p.y(), p.z(), "glow", 0xFFF2C0, core * 1.3f, 0.9f, lifetime, phase + 7, true)
				: null;
		mc.particleEngine.add(haloP);
		mc.particleEngine.add(coreP);
		if (starP != null) mc.particleEngine.add(starP);

		if (rare(p.color())) {
			level.addParticle(ParticleTypes.END_ROD, p.x(), p.y(), p.z(), 0, 0.02, 0);
		}
		if (orange) {
			level.playLocalSound(p.x(), p.y(), p.z(), SoundEvents.AMETHYST_BLOCK_RESONATE, SoundSource.PLAYERS, 0.8f, 1.5f, false);
		}
		return new Orb(coreP, haloP, starP);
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
