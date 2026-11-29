package com.example.glowore.cultivation;

import com.example.glowore.GlowOreMod;
import com.example.glowore.config.LinhKhiConfig;
import com.example.glowore.core.LinhKhiWorldData;
import com.example.glowore.core.ModAttachments;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.ai.attributes.AttributeInstance;
import net.minecraft.world.entity.ai.attributes.AttributeModifier;
import net.minecraft.world.entity.ai.attributes.Attributes;

/**
 * Áp tu vi lên máu tối đa của người chơi bằng modifier cố định (ADD_VALUE, persistent).
 * Persistent để khi tải lại người chơi, máu đã lưu không bị kẹp về 20 trước khi modifier được gắn.
 */
public final class PlayerHealth {
	public static final Identifier MODIFIER_ID = GlowOreMod.id("tu_vi");

	private PlayerHealth() {
	}

	/**
	 * @param healGained true = khi máu tối đa tăng, hồi thêm đúng lượng tăng (đột phá)
	 */
	public static void apply(ServerPlayer player, boolean healGained) {
		AttributeInstance maxHealth = player.getAttribute(Attributes.MAX_HEALTH);
		if (maxHealth == null) return;
		int n = LinhKhiWorldData.get(player.level().getServer()).count();
		int bonus = CultivationMath.effectiveBonus(ModAttachments.get(player).extraHp(), n, LinhKhiConfig.get());

		AttributeModifier existing = maxHealth.getModifier(MODIFIER_ID);
		double old = existing == null ? 0 : existing.amount();
		if (existing == null || old != bonus) {
			maxHealth.addOrReplacePermanentModifier(
					new AttributeModifier(MODIFIER_ID, bonus, AttributeModifier.Operation.ADD_VALUE));
		}
		if (healGained && bonus > old) {
			player.heal((float) (bonus - old));
		}
		if (player.getHealth() > player.getMaxHealth()) {
			player.setHealth(player.getMaxHealth());
		}
	}
}
