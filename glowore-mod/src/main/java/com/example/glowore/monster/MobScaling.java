package com.example.glowore.monster;

import com.example.glowore.config.LinhKhiConfig;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.ai.attributes.AttributeInstance;
import net.minecraft.world.entity.ai.attributes.AttributeModifier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.boss.wither.WitherBoss;
import net.minecraft.world.entity.monster.Enemy;

/** Hàm dùng chung: gắn hệ số máu / sát thương bằng attribute modifier cố định, lưu cùng thực thể. */
public final class MobScaling {
	private MobScaling() {
	}

	/** Giá trị modifier ADD_MULTIPLIED_TOTAL cho hệ số {@code multiplier} (x1.5 → 0.5). */
	public static double modifierAmount(double multiplier) {
		return multiplier - 1.0;
	}

	/** Thực thể đã có modifier {@code id} trên MAX_HEALTH chưa (dùng để không áp lặp khi chunk tải lại). */
	public static boolean hasModifier(LivingEntity entity, Identifier id) {
		AttributeInstance health = entity.getAttribute(Attributes.MAX_HEALTH);
		return health != null && health.hasModifier(id);
	}

	/**
	 * Gắn modifier {@code id} lên MAX_HEALTH (x{@code healthMult}) và ATTACK_DAMAGE (x{@code damageMult}, nếu mob có thuộc tính này),
	 * rồi hồi đầy máu một lần. Không làm gì nếu đã có modifier.
	 *
	 * @return true nếu vừa áp
	 */
	public static boolean apply(LivingEntity entity, Identifier id, double healthMult, double damageMult) {
		AttributeInstance health = entity.getAttribute(Attributes.MAX_HEALTH);
		if (health == null || health.hasModifier(id)) return false;

		float oldMax = entity.getMaxHealth();
		float ratio = oldMax > 0 ? entity.getHealth() / oldMax : 1f;

		health.addPermanentModifier(new AttributeModifier(id, modifierAmount(healthMult),
				AttributeModifier.Operation.ADD_MULTIPLIED_TOTAL));
		AttributeInstance damage = entity.getAttribute(Attributes.ATTACK_DAMAGE);
		if (damage != null && !damage.hasModifier(id)) {
			damage.addPermanentModifier(new AttributeModifier(id, modifierAmount(damageMult),
					AttributeModifier.Operation.ADD_MULTIPLIED_TOTAL));
		}

		// Wither vừa dựng đang "nạp" (máu = 1/3, tự hồi dần): giữ tỉ lệ để không phá hoạt cảnh nạp.
		boolean witherCharging = entity instanceof WitherBoss wither && wither.getInvulnerableTicks() > 0;
		entity.setHealth(witherCharging ? entity.getMaxHealth() * ratio : entity.getMaxHealth());
		return true;
	}

	/** Boss mốc (Ender Dragon, Wither, Warden, Đại Ngục Hộ Vệ) — danh sách trong config. */
	public static boolean isBoss(Entity entity) {
		Identifier typeId = BuiltInRegistries.ENTITY_TYPE.getKey(entity.getType());
		return LinhKhiConfig.get().monsters.bossEntityIds.contains(typeId.toString());
	}

	/** Quái phụ: mọi thực thể thù địch (Monster, Slime, Phantom, Ghast, Guardian, raider...) trừ boss mốc. */
	public static boolean isMinor(Entity entity) {
		return entity instanceof LivingEntity && entity instanceof Enemy && !isBoss(entity);
	}
}
