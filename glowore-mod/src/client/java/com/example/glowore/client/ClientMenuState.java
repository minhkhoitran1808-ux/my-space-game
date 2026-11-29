package com.example.glowore.client;

import com.example.glowore.network.MenuPayloads;
import net.minecraft.client.Minecraft;

/** Dữ liệu menu mới nhất nhận từ server. */
public final class ClientMenuState {
	private static MenuPayloads.Data data;

	private ClientMenuState() {
	}

	public static MenuPayloads.Data data() {
		return data;
	}

	static void update(Minecraft client, MenuPayloads.Data newData) {
		data = newData;
		if (client.gui.screen() instanceof LinhKhiScreen screen) {
			screen.refresh();
		}
	}

	static void clear() {
		data = null;
	}
}
