package com.example.glowore.reincarnation;

import com.example.glowore.core.PlayerCultivation;

/** Tính mất tu vi khi chết (thuần, dễ test). */
public final class ReincarnationMath {
	private ReincarnationMath() {
	}

	/** Kết quả sau khi chết: tu vi còn lại và phần đã mất. */
	public record Loss(PlayerCultivation after, int lostHp, int lostExp) {
	}

	/** extraHp = floor(extraHp × (1 − p)), exp = floor(exp × (1 − p)), p = lossPercent / 100. Chưa chọn (0) → không mất. */
	public static Loss apply(PlayerCultivation c) {
		int percent = Math.max(0, Math.min(100, c.lossPercent()));
		int keepPercent = 100 - percent;
		// Số nguyên để tránh sai số dấu phẩy động (vd 40 × 0.5)
		int extra = (int) Math.floor((long) c.extraHp() * keepPercent / 100.0);
		int exp = (int) Math.floor((long) c.exp() * keepPercent / 100.0);
		return new Loss(c.withExtraHp(extra).withExp(exp), c.extraHp() - extra, c.exp() - exp);
	}
}
