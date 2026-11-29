package com.example.glowore.cultivation;

import com.example.glowore.config.LinhKhiConfig;
import com.example.glowore.core.LinhKhiWorldData;
import com.example.glowore.core.MilestoneService;
import com.example.glowore.core.ModAttachments;
import com.example.glowore.core.PlayerCultivation;
import com.example.glowore.network.MenuNetworking;
import net.fabricmc.fabric.api.entity.event.v1.ServerPlayerEvents;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;

/** Cộng kinh nghiệm tu luyện, đột phá tim, giữ máu tối đa đúng khi vào game / hồi sinh / đổi mốc. */
public final class CultivationService {
	private CultivationService() {
	}

	public static void register() {
		ServerPlayerEvents.JOIN.register(player -> PlayerHealth.apply(player, false));
		ServerPlayerEvents.AFTER_RESPAWN.register((oldPlayer, newPlayer, alive) -> {
			PlayerHealth.apply(newPlayer, false);
			if (!alive) newPlayer.setHealth(newPlayer.getMaxHealth());
		});
		// Trần tim đổi theo n: xử lý kinh nghiệm đang chờ (đột phá nếu trần vừa nâng) và cập nhật máu.
		MilestoneService.MILESTONE_CHANGED.register((server, milestone, newCount, granted) -> {
			for (ServerPlayer player : server.getPlayerList().getPlayers()) addExp(player, 0);
		});
	}

	/** Cộng kinh nghiệm (có thể 0 để xử lý lại). @return số bước tu vi vừa đạt. */
	public static int addExp(ServerPlayer player, int amount) {
		LinhKhiConfig cfg = LinhKhiConfig.get();
		int n = LinhKhiWorldData.get(player.level().getServer()).count();
		PlayerCultivation before = ModAttachments.get(player);
		CultivationMath.Result result = CultivationMath.addExp(before, amount, n, cfg);
		ModAttachments.set(player, result.state());
		PlayerHealth.apply(player, true);

		if (result.stepsGained() > 0) {
			player.sendOverlayMessage(Component.translatable("glowore.cultivation.step",
					hearts(cfg.baseHp() + CultivationMath.effectiveBonus(result.state().extraHp(), n, cfg), cfg),
					hearts(cfg.capHp(n), cfg)));
		} else if (amount > 0 && CultivationMath.atCap(result.state().extraHp(), n, cfg)
				&& CultivationMath.expForNextStep(result.state().extraHp(), cfg) > 0) {
			player.sendOverlayMessage(Component.translatable("glowore.cultivation.capped", hearts(cfg.capHp(n), cfg)));
		}
		MenuNetworking.sendData(player);
		return result.stepsGained();
	}

	/** Đặt thẳng tu vi (lệnh / menu), rồi cập nhật máu. */
	public static void set(ServerPlayer player, PlayerCultivation value) {
		ModAttachments.set(player, value);
		PlayerHealth.apply(player, true);
		MenuNetworking.sendData(player);
	}

	/** HP → chuỗi số tim ("18" hoặc "18.5"). */
	public static String hearts(int hp, LinhKhiConfig cfg) {
		int per = cfg.hearts.hpPerHeart;
		return hp % per == 0 ? String.valueOf(hp / per) : String.valueOf((double) hp / per);
	}
}
