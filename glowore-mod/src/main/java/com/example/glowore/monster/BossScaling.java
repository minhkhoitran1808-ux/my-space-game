package com.example.glowore.monster;

import com.example.glowore.GlowOreMod;
import com.example.glowore.config.LinhKhiConfig;
import com.example.glowore.core.LinhKhiWorldData;
import net.minecraft.resources.Identifier;
import net.minecraft.server.MinecraftServer;
import net.minecraft.world.entity.LivingEntity;

/**
 * Hệ số boss mốc: chốt theo n tại lúc boss xuất hiện lần đầu, không đổi về sau.
 * Modifier luôn được gắn (kể cả n=0, giá trị 0) để đánh dấu "đã chốt".
 */
public final class BossScaling {
	public static final Identifier MODIFIER_ID = GlowOreMod.id("linh_khi_boss");

	private BossScaling() {
	}

	/** Áp hệ số boss theo n hiện tại nếu chưa có. Phần 9 (Đại Ngục Hộ Vệ) dùng lại hàm này. */
	public static boolean apply(LivingEntity entity) {
		MinecraftServer server = entity.level().getServer();
		if (server == null || MobScaling.hasModifier(entity, MODIFIER_ID)) return false;
		double mult = LinhKhiConfig.get().bossMultiplier(LinhKhiWorldData.get(server).count());
		boolean applied = MobScaling.apply(entity, MODIFIER_ID, mult, mult);
		if (applied) {
			GlowOreMod.LOGGER.debug("Boss {} chốt hệ số x{}", entity.getType(), mult);
		}
		return applied;
	}
}
