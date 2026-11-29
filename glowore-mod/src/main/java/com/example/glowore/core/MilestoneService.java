package com.example.glowore.core;

import net.fabricmc.fabric.api.event.Event;
import net.fabricmc.fabric.api.event.EventFactory;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;

/** Cấp / thu hồi mốc linh khí, thông báo và phát sự kiện cho các hệ thống khác (trần tim, hệ số quái...). */
public final class MilestoneService {
	@FunctionalInterface
	public interface Listener {
		/**
		 * @param newCount số mốc n sau thay đổi
		 * @param granted  true = vừa đạt, false = vừa bị xoá
		 */
		void onChanged(MinecraftServer server, Milestone milestone, int newCount, boolean granted);
	}

	public static final Event<Listener> MILESTONE_CHANGED = EventFactory.createArrayBacked(Listener.class,
			listeners -> (server, milestone, newCount, granted) -> {
				for (Listener l : listeners) l.onChanged(server, milestone, newCount, granted);
			});

	private MilestoneService() {
	}

	public static int count(MinecraftServer server) {
		return LinhKhiWorldData.get(server).count();
	}

	/** @return true nếu mốc là mới. */
	public static boolean grant(MinecraftServer server, Milestone milestone) {
		LinhKhiWorldData data = LinhKhiWorldData.get(server);
		if (!data.grant(milestone)) return false;
		int n = data.count();
		server.getPlayerList().broadcastSystemMessage(Component.translatable("glowore.milestone.reached",
				Component.translatable(milestone.translationKey()), n, com.example.glowore.config.LinhKhiConfig.MAX_MILESTONES), false);
		MILESTONE_CHANGED.invoker().onChanged(server, milestone, n, true);
		return true;
	}

	/** @return true nếu mốc đang có và đã bị xoá. */
	public static boolean revoke(MinecraftServer server, Milestone milestone) {
		LinhKhiWorldData data = LinhKhiWorldData.get(server);
		if (!data.revoke(milestone)) return false;
		int n = data.count();
		server.getPlayerList().broadcastSystemMessage(Component.translatable("glowore.milestone.revoked",
				Component.translatable(milestone.translationKey()), n, com.example.glowore.config.LinhKhiConfig.MAX_MILESTONES), false);
		MILESTONE_CHANGED.invoker().onChanged(server, milestone, n, false);
		return true;
	}
}
