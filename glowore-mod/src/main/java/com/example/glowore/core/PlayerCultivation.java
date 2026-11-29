package com.example.glowore.core;

import com.mojang.serialization.Codec;
import com.mojang.serialization.codecs.RecordCodecBuilder;

/**
 * Dữ liệu tu luyện của một người chơi (bất biến).
 *
 * @param extraHp     HP tu luyện thêm (0..380), 1 bước = +1 HP = 0.5 tim
 * @param exp         kinh nghiệm dở của bước kế tiếp
 * @param lossPercent mức mất tu vi khi chết (50/75/100); 0 = chưa chọn. Chọn một lần, khóa (chỉ admin sửa)
 * @param keptSlot    ô túi đồ được giữ lại khi chết; -1 = chưa chọn
 */
public record PlayerCultivation(int extraHp, int exp, int lossPercent, int keptSlot) {
	public static final int NO_SLOT = -1;
	public static final PlayerCultivation DEFAULT = new PlayerCultivation(0, 0, 0, NO_SLOT);

	public static final Codec<PlayerCultivation> CODEC = RecordCodecBuilder.create(i -> i.group(
			Codec.INT.optionalFieldOf("extraHp", 0).forGetter(PlayerCultivation::extraHp),
			Codec.INT.optionalFieldOf("exp", 0).forGetter(PlayerCultivation::exp),
			Codec.INT.optionalFieldOf("lossPercent", 0).forGetter(PlayerCultivation::lossPercent),
			Codec.INT.optionalFieldOf("keptSlot", NO_SLOT).forGetter(PlayerCultivation::keptSlot)
	).apply(i, PlayerCultivation::new));

	public boolean hasChosenPenalty() {
		return lossPercent > 0;
	}

	public PlayerCultivation withExtraHp(int value) {
		return new PlayerCultivation(value, exp, lossPercent, keptSlot);
	}

	public PlayerCultivation withExp(int value) {
		return new PlayerCultivation(extraHp, value, lossPercent, keptSlot);
	}

	public PlayerCultivation withLossPercent(int value) {
		return new PlayerCultivation(extraHp, exp, value, keptSlot);
	}

	public PlayerCultivation withKeptSlot(int value) {
		return new PlayerCultivation(extraHp, exp, lossPercent, value);
	}
}
