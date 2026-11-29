package com.example.glowore.cultivation;

import net.minecraft.server.level.ServerPlayer;

/** Cơ duyên: thưởng số hạt/giây. Phần 7 sẽ cài đặt (quặng, hang thạch anh tím...). */
public final class FortuneService {
	private FortuneService() {
	}

	/** Thưởng cơ duyên (0.25 = +25%). Tạm thời luôn 0. */
	public static double getBonus(ServerPlayer player) {
		return 0.0;
	}
}
