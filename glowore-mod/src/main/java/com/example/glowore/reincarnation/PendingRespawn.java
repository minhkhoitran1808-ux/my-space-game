package com.example.glowore.reincarnation;

import com.mojang.serialization.Codec;
import com.mojang.serialization.codecs.RecordCodecBuilder;
import net.minecraft.world.item.ItemStack;

/**
 * Lưu giữa lúc chết và lúc hồi sinh (persistent — không mất nếu thoát game khi đang ở màn hình chết).
 *
 * @param kept    món đồ được giữ (EMPTY nếu không có), giữ nguyên toàn bộ dữ liệu (enchant, tên, độ bền...)
 * @param slot    ô gốc
 * @param lostHp  HP tu luyện đã mất
 * @param lostExp kinh nghiệm đã mất
 */
public record PendingRespawn(ItemStack kept, int slot, int lostHp, int lostExp) {
	public static final Codec<PendingRespawn> CODEC = RecordCodecBuilder.create(i -> i.group(
			ItemStack.OPTIONAL_CODEC.optionalFieldOf("kept", ItemStack.EMPTY).forGetter(PendingRespawn::kept),
			Codec.INT.optionalFieldOf("slot", -1).forGetter(PendingRespawn::slot),
			Codec.INT.optionalFieldOf("lostHp", 0).forGetter(PendingRespawn::lostHp),
			Codec.INT.optionalFieldOf("lostExp", 0).forGetter(PendingRespawn::lostExp)
	).apply(i, PendingRespawn::new));

	public PendingRespawn withLoss(int hp, int exp) {
		return new PendingRespawn(kept, slot, hp, exp);
	}
}
