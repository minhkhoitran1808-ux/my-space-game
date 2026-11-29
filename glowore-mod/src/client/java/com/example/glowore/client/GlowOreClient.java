package com.example.glowore.client;

import com.example.glowore.GlowOreMod;
import com.example.glowore.network.MenuPayloads;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.keymapping.v1.KeyMappingHelper;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayConnectionEvents;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.KeyMapping;
import com.mojang.blaze3d.platform.InputConstants;

/** Entrypoint chỉ dành cho client. */
public class GlowOreClient implements ClientModInitializer {
	private static final KeyMapping.Category CATEGORY = KeyMapping.Category.register(GlowOreMod.id("linhkhi"));
	private static KeyMapping openMenu;

	@Override
	public void onInitializeClient() {
		openMenu = KeyMappingHelper.registerKeyMapping(
				new KeyMapping("key.glowore.open_menu", InputConstants.KEY_K, CATEGORY));

		ClientPlayNetworking.registerGlobalReceiver(MenuPayloads.Data.TYPE,
				(payload, ctx) -> ClientMenuState.update(ctx.client(), payload));
		ClientPlayConnectionEvents.DISCONNECT.register((handler, client) -> ClientMenuState.clear());

		ClientTickEvents.END_CLIENT_TICK.register(client -> {
			while (openMenu.consumeClick()) {
				if (client.player != null && client.gui.screen() == null) {
					ClientPlayNetworking.send(new MenuPayloads.Request());
					client.gui.setScreen(new LinhKhiScreen());
				}
			}
		});

		GlowOreMod.LOGGER.info("Linh khí loaded (client)");
	}
}
