package com.example.glowore.client;

import com.example.glowore.GlowOreMod;
import com.example.glowore.network.MenuPayloads;
import com.example.glowore.network.QiPayloads;
import com.example.glowore.network.ReincarnationPayloads;
import com.mojang.blaze3d.platform.InputConstants;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.keymapping.v1.KeyMappingHelper;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayConnectionEvents;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.KeyMapping;

/** Entrypoint chỉ dành cho client. */
public class GlowOreClient implements ClientModInitializer {
	private static final KeyMapping.Category CATEGORY = KeyMapping.Category.register(GlowOreMod.id("linhkhi"));
	private static KeyMapping openMenu;
	private static KeyMapping markKept;

	/** Phím đánh dấu món đồ giữ khi chết (để hiển thị tên phím trong menu). */
	public static KeyMapping markKeptKey() {
		return markKept;
	}

	@Override
	public void onInitializeClient() {
		openMenu = KeyMappingHelper.registerKeyMapping(
				new KeyMapping("key.glowore.open_menu", InputConstants.KEY_K, CATEGORY));
		markKept = KeyMappingHelper.registerKeyMapping(
				new KeyMapping("key.glowore.mark_kept", InputConstants.KEY_G, CATEGORY));

		ClientPlayNetworking.registerGlobalReceiver(MenuPayloads.Data.TYPE,
				(payload, ctx) -> ClientMenuState.update(ctx.client(), payload));
		ClientPlayNetworking.registerGlobalReceiver(ReincarnationPayloads.PenaltyPrompt.TYPE,
				(payload, ctx) -> ClientReincarnationState.onPrompt(ctx.client(), payload.options()));
		ClientPlayNetworking.registerGlobalReceiver(QiPayloads.Spawn.TYPE, (payload, ctx) -> ClientQiState.onSpawn(payload));
		ClientPlayNetworking.registerGlobalReceiver(QiPayloads.State.TYPE, (payload, ctx) -> ClientQiState.onState(payload.active(), payload.reason()));
		ClientPlayConnectionEvents.DISCONNECT.register((handler, client) -> {
			ClientQiState.clear();
			ClientMenuState.clear();
			ClientReincarnationState.clear();
		});

		ClientTickEvents.END_CLIENT_TICK.register(client -> {
			ClientReincarnationState.tick(client);
			ClientQiState.tick();
			ClientQiEffects.tickAura();
			while (openMenu.consumeClick()) {
				if (client.player != null && client.gui.screen() == null) {
					ClientPlayNetworking.send(new MenuPayloads.Request());
					client.gui.setScreen(new LinhKhiScreen());
				}
			}
			while (markKept.consumeClick()) {
				if (client.player != null && client.gui.screen() == null) {
					ClientPlayNetworking.send(new ReincarnationPayloads.MarkKeptSlot());
				}
			}
		});

		GlowOreMod.LOGGER.info("Linh khí loaded (client)");
	}
}
