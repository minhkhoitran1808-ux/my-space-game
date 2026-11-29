package com.example.glowore.network;

import com.example.glowore.config.LinhKhiConfig;
import com.example.glowore.core.LinhKhiWorldData;
import com.example.glowore.core.Milestone;
import com.example.glowore.core.MilestoneService;
import com.example.glowore.core.ModAttachments;
import com.example.glowore.core.PlayerCultivation;
import com.example.glowore.cultivation.CultivationMath;
import com.example.glowore.cultivation.CultivationService;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;

/** Phía server của menu: trả dữ liệu, kiểm tra quyền, thực hiện thao tác. */
public final class MenuNetworking {
	private MenuNetworking() {
	}

	public static void register() {

		ServerPlayNetworking.registerGlobalReceiver(MenuPayloads.Request.TYPE,
				(payload, ctx) -> sendData(ctx.player()));

		ServerPlayNetworking.registerGlobalReceiver(MenuPayloads.DoAction.TYPE, (payload, ctx) -> {
			ServerPlayer player = ctx.player();
			if (!canEdit(player)) {
				sendData(player);
				return;
			}
			handle(ctx.server(), player, payload);
			sendData(player);
		});

		// HUD tu luyện cần trạng thái ngay khi vào game và sau khi đổi chiều (client reset khi đổi chiều).
		net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents.JOIN.register(
				(handler, sender, server) -> sendData(handler.getPlayer()));
		net.fabricmc.fabric.api.entity.event.v1.ServerEntityLevelChangeEvents.AFTER_PLAYER_CHANGE_LEVEL.register(
				(player, origin, destination) -> sendData(player));

		// Mốc đổi (do giết boss, lệnh, hay menu) → cập nhật menu của mọi người đang chơi.
		MilestoneService.MILESTONE_CHANGED.register((server, milestone, newCount, granted) -> {
			for (ServerPlayer p : server.getPlayerList().getPlayers()) sendData(p);
		});
	}

	private static void handle(MinecraftServer server, ServerPlayer player, MenuPayloads.DoAction action) {
		Milestone[] all = Milestone.values();
		switch (action.action()) {
			case SET_COUNT -> {
				int n = Math.max(0, Math.min(LinhKhiConfig.MAX_MILESTONES, action.value()));
				for (int i = all.length - 1; i >= n; i--) MilestoneService.revoke(server, all[i]);
				for (int i = 0; i < n; i++) MilestoneService.grant(server, all[i]);
			}
			case TOGGLE_MILESTONE -> {
				if (action.value() < 0 || action.value() >= all.length) return;
				Milestone m = all[action.value()];
				if (LinhKhiWorldData.get(server).has(m)) MilestoneService.revoke(server, m);
				else MilestoneService.grant(server, m);
			}
			case RESET_CULTIVATION -> CultivationService.set(player, ModAttachments.get(player).withExtraHp(0).withExp(0));
			case ADD_EXP -> CultivationService.addExp(player, Math.max(0, Math.min(1_000_000, action.value())));
		}
	}

	/** Cùng quyền với các lệnh /linhkhi chỉnh sửa (op cấp 2, hoặc thế giới đơn bật cheat). */
	public static boolean canEdit(ServerPlayer player) {
		CommandSourceStack source = player.createCommandSourceStack();
		return Commands.<CommandSourceStack>hasPermission(Commands.LEVEL_GAMEMASTERS).test(source);
	}

	public static void sendData(ServerPlayer player) {
		LinhKhiWorldData world = LinhKhiWorldData.get(player.level().getServer());
		int mask = 0;
		for (Milestone m : Milestone.values()) {
			if (world.has(m)) mask |= 1 << m.ordinal();
		}
		PlayerCultivation c = ModAttachments.get(player);
		LinhKhiConfig cfg = LinhKhiConfig.get();
		int n = world.count();
		if (!ServerPlayNetworking.canSend(player, MenuPayloads.Data.TYPE)) return; // client không cài mod
		ServerPlayNetworking.send(player, new MenuPayloads.Data(mask, c.extraHp(), c.exp(), c.lossPercent(),
				cfg.baseHp() + CultivationMath.effectiveBonus(c.extraHp(), n, cfg), cfg.capHp(n),
				CultivationMath.expForNextStep(c.extraHp(), cfg), CultivationMath.atCap(c.extraHp(), n, cfg),
				c.keptSlot(), (int) Math.round(com.example.glowore.cultivation.FortuneService.getBonus(player) * 100),
				canEdit(player)));
	}
}
