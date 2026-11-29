package com.example.glowore.core;

import com.example.glowore.config.LinhKhiConfig;
import net.fabricmc.fabric.api.entity.event.v1.ServerLivingEntityEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.OwnableEntity;
import net.minecraft.world.entity.boss.enderdragon.EnderDragon;
import net.minecraft.world.entity.boss.wither.WitherBoss;
import net.minecraft.world.entity.monster.warden.Warden;

/** Tự phát hiện các mốc dựa trên việc giết boss. (Mốc raid pháo đài do phần Raid cấp.) */
public final class MilestoneTracker {
	private static final int TICKS_PER_SECOND = 20;
	private static WitherKillWindow witherWindow;

	private MilestoneTracker() {
	}

	public static void register() {
		ServerLivingEntityEvents.AFTER_DEATH.register(MilestoneTracker::onDeath);
		ServerLifecycleEvents.SERVER_STOPPED.register(server -> witherWindow = null);
	}

	private static void onDeath(LivingEntity entity, DamageSource source) {
		if (!(entity.level() instanceof ServerLevel level)) return;
		boolean dragon = entity instanceof EnderDragon;
		boolean wither = entity instanceof WitherBoss;
		boolean warden = entity instanceof Warden;
		if (!dragon && !wither && !warden) return;

		LinhKhiConfig cfg = LinhKhiConfig.get();
		if (cfg.milestones.requirePlayerKill && !killedByPlayer(source)) return;

		MinecraftServer server = level.getServer();
		if (dragon) {
			MilestoneService.grant(server, Milestone.ENDER_DRAGON);
		} else if (warden) {
			MilestoneService.grant(server, Milestone.WARDEN);
		} else {
			if (witherWindow == null) {
				witherWindow = new WitherKillWindow(cfg.milestones.witherKillCount,
						(long) cfg.milestones.witherKillWindowSeconds * TICKS_PER_SECOND);
			}
			if (witherWindow.record(server.getTickCount())) {
				MilestoneService.grant(server, Milestone.WITHER_TRIO);
			}
		}
	}

	/** Do người chơi giết: đòn kết liễu đến từ người chơi, hoặc thú nuôi có chủ là người chơi. */
	private static boolean killedByPlayer(DamageSource source) {
		Entity attacker = source.getEntity();
		if (attacker instanceof ServerPlayer) return true;
		return attacker instanceof OwnableEntity pet && pet.getOwner() instanceof ServerPlayer;
	}
}
