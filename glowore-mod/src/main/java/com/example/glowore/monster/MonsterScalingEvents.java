package com.example.glowore.monster;

import com.example.glowore.core.LinhKhiWorldData;
import com.example.glowore.core.MilestoneService;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerEntityEvents;
import net.minecraft.world.entity.LivingEntity;

/** Gắn hệ số khi quái tải/spawn (gồm /summon) và khi n tăng. */
public final class MonsterScalingEvents {
	private MonsterScalingEvents() {
	}

	public static void register() {
		ServerEntityEvents.ENTITY_LOAD.register((entity, level) -> {
			if (!(entity instanceof LivingEntity living)) return;
			if (MobScaling.isBoss(entity)) {
				BossScaling.apply(living);
			} else if (MobScaling.isMinor(entity)) {
				MinorScaling.apply(living, LinhKhiWorldData.get(level.getServer()).count());
			}
		});
		// Boss đã spawn giữ nguyên hệ số; chỉ bổ sung cho quái phụ.
		MilestoneService.MILESTONE_CHANGED.register((server, milestone, newCount, granted) -> {
			if (granted) MinorScaling.rescanAll(server);
		});
	}
}
