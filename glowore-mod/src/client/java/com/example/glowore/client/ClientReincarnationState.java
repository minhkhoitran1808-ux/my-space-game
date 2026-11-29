package com.example.glowore.client;

import java.util.List;
import net.minecraft.client.Minecraft;

/** Trạng thái màn hình chọn mức mất tu vi phía client. */
final class ClientReincarnationState {
	/** null = không cần chọn. */
	private static List<Integer> pendingOptions;

	private ClientReincarnationState() {
	}

	static void onPrompt(Minecraft client, List<Integer> options) {
		pendingOptions = options.isEmpty() ? null : options;
		if (pendingOptions == null && client.gui.screen() instanceof PenaltyChoiceScreen) {
			client.gui.setScreen(null);
		}
	}

	/** Mỗi tick: nếu còn phải chọn mà không có màn hình nào đang mở (vừa tải xong thế giới, hồi sinh...) thì mở lại. */
	static void tick(Minecraft client) {
		if (pendingOptions != null && client.player != null && client.gui.screen() == null) {
			client.gui.setScreen(new PenaltyChoiceScreen(pendingOptions));
		}
	}

	static void clear() {
		pendingOptions = null;
	}
}
