package com.example.glowore.monster;

import com.example.glowore.GlowOreMod;
import com.example.glowore.config.LinhKhiConfig;
import com.example.glowore.core.LinhKhiWorldData;
import net.minecraft.resources.Identifier;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;

/** Quái phụ: x1.5 máu và sát thương khi n >= minorMinMilestones. */
public final class MinorScaling {
	public static final Identifier MODIFIER_ID = GlowOreMod.id("linh_khi_minor");

	private MinorScaling() {
	}

	public static boolean shouldApply(int milestones) {
		return milestones >= LinhKhiConfig.get().monsters.minorMinMilestones;
	}

	public static boolean apply(LivingEntity entity, int milestones) {
		if (!shouldApply(milestones)) return false;
		LinhKhiConfig.Monsters m = LinhKhiConfig.get().monsters;
		return MobScaling.apply(entity, MODIFIER_ID, m.minorHealthMultiplier, m.minorDamageMultiplier);
	}

	/** Khi n tăng: quét mọi thực thể đang tải trong mọi chiều, áp cho quái phụ còn thiếu. */
	public static int rescanAll(MinecraftServer server) {
		int n = LinhKhiWorldData.get(server).count();
		if (!shouldApply(n)) return 0;
		int count = 0;
		for (ServerLevel level : server.getAllLevels()) {
			for (Entity entity : level.getAllEntities()) {
				if (MobScaling.isMinor(entity) && apply((LivingEntity) entity, n)) count++;
			}
		}
		GlowOreMod.LOGGER.info("Linh khí n={}: tăng sức mạnh cho {} quái phụ đang tải", n, count);
		return count;
	}
}
