package com.example.glowore.core;

import com.mojang.serialization.Codec;
import com.mojang.serialization.codecs.RecordCodecBuilder;

/**
 * Dữ liệu tu luyện của một người chơi (bất biến).
 *
 * @param extraHp     HP tu luyện thêm (0..380), 1 bước = +1 HP = 0.5 tim
 * @param exp         kinh nghiệm dở của bước kế tiếp
 * @param lossPercent mức mất tu vi khi chết (50/75/100); 0 = chưa chọn
 */
public record PlayerCultivation(int extraHp, int exp, int lossPercent) {
	public static final PlayerCultivation DEFAULT = new PlayerCultivation(0, 0, 0);

	public static final Codec<PlayerCultivation> CODEC = RecordCodecBuilder.create(i -> i.group(
			Codec.INT.optionalFieldOf("extraHp", 0).forGetter(PlayerCultivation::extraHp),
			Codec.INT.optionalFieldOf("exp", 0).forGetter(PlayerCultivation::exp),
			Codec.INT.optionalFieldOf("lossPercent", 0).forGetter(PlayerCultivation::lossPercent)
	).apply(i, PlayerCultivation::new));

	public PlayerCultivation withExtraHp(int value) {
		return new PlayerCultivation(value, exp, lossPercent);
	}

	public PlayerCultivation withExp(int value) {
		return new PlayerCultivation(extraHp, value, lossPercent);
	}

	public PlayerCultivation withLossPercent(int value) {
		return new PlayerCultivation(extraHp, exp, value);
	}
}
