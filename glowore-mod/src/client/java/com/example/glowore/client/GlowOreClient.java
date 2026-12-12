package com.example.glowore.client;

import com.example.glowore.GlowOreMod;
import com.example.glowore.client.qi.QiDimOverlay;
import com.example.glowore.network.MenuPayloads;
import com.example.glowore.network.QiPayloads;
import com.example.glowore.network.ReincarnationPayloads;
import com.mojang.blaze3d.platform.InputConstants;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientLevelEvents;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.keymapping.v1.KeyMappingHelper;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayConnectionEvents;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.fabricmc.fabric.api.client.rendering.v1.hud.HudElementRegistry;
import net.fabricmc.fabric.api.client.rendering.v1.hud.VanillaHudElements;
import net.minecraft.client.KeyMapping;

/** Entrypoint chỉ dành cho client. */
public class GlowOreClient implements ClientModInitializer {
	private static final KeyMapping.Category CATEGORY = KeyMapping.Category.register(GlowOreMod.id("linhkhi"));
	private static KeyMapping openMenu;
	private static KeyMapping markKept;
	private static KeyMapping toggleCultivation;

	/** Phím bật/tắt tu luyện (để hiển thị tên phím trên HUD). */
	public static KeyMapping toggleCultivationKey() {
		return toggleCultivation;
	}

	/** Phím đánh dấu món đồ giữ khi chết (để hiển thị tên phím trong menu). */
	public static KeyMapping markKeptKey() {
		return markKept;
	}

	@Override
	public void onInitializeClient() {
		openMenu = KeyMappingHelper.registerKeyMapping(
				new KeyMapping("key.glowore.open_menu", InputConstants.KEY_K, CATEGORY));
		// G: bật/tắt tu luyện (Phần 6A). Đánh dấu đồ giữ khi chết chuyển sang H.
		toggleCultivation = KeyMappingHelper.registerKeyMapping(
				new KeyMapping("key.glowore.toggle_cultivation", InputConstants.KEY_G, CATEGORY));
		// Mã phím mới (không dùng lại "key.glowore.mark_kept"): options.txt của bản cũ đã lưu G cho mã cũ,
		// giữ mã cũ thì phím lưu sẽ đè mặc định H và trùng với phím tu luyện.
		markKept = KeyMappingHelper.registerKeyMapping(
				new KeyMapping("key.glowore.mark_kept_item", InputConstants.KEY_H, CATEGORY));

		// Lớp tối (6D) nằm dưới mọi phần HUD; HUD tu luyện (6A) nằm trước khung chat.
		HudElementRegistry.addFirst(GlowOreMod.id("cultivation_dim"), QiDimOverlay::extract);
		HudElementRegistry.attachElementBefore(VanillaHudElements.CHAT, GlowOreMod.id("cultivation_hud"),
				CultivationHud::extract);
		// Ẩn HUD thừa khi tu luyện: bọc các phần vanilla, giữ thanh máu (HEALTH_BAR), tâm ngắm (CROSSHAIR), chat, thông báo.
		for (var id : java.util.List.of(VanillaHudElements.HOTBAR, VanillaHudElements.ARMOR_BAR, VanillaHudElements.FOOD_BAR,
				VanillaHudElements.EXPERIENCE_LEVEL, VanillaHudElements.INFO_BAR, VanillaHudElements.INFO_BAR_FOREGROUND,
				VanillaHudElements.HELD_ITEM_TOOLTIP, VanillaHudElements.SCOREBOARD, VanillaHudElements.MOB_EFFECTS,
				VanillaHudElements.BOSS_BAR)) {
			HudElementRegistry.replaceElement(id, original -> (graphics, delta) -> {
				if (!QiDimOverlay.hidingVanillaHud()) original.extractRenderState(graphics, delta);
			});
		}

		ClientPlayNetworking.registerGlobalReceiver(MenuPayloads.Data.TYPE,
				(payload, ctx) -> {
					CultivationClientState.onStatus(payload);
					ClientMenuState.update(ctx.client(), payload);
				});
		ClientPlayNetworking.registerGlobalReceiver(ReincarnationPayloads.PenaltyPrompt.TYPE,
				(payload, ctx) -> ClientReincarnationState.onPrompt(ctx.client(), payload.options()));
		ClientPlayNetworking.registerGlobalReceiver(QiPayloads.Spawn.TYPE, (payload, ctx) -> CultivationClientState.onSpawn(payload));
		ClientPlayNetworking.registerGlobalReceiver(QiPayloads.State.TYPE, (payload, ctx) -> CultivationClientState.onState(payload.active(), payload.reason()));
		ClientLevelEvents.AFTER_CLIENT_LEVEL_CHANGE.register((client, level) -> {
			CultivationClientState.resetForLevelChange();
			// Sự kiện này có thể chạy SAU khi gói trạng thái đã tới → xin server gửi lại cho chắc.
			if (level != null && ClientPlayNetworking.canSend(MenuPayloads.Request.TYPE)) {
				ClientPlayNetworking.send(new MenuPayloads.Request());
			}
		});
		ClientPlayConnectionEvents.DISCONNECT.register((handler, client) -> {
			CultivationClientState.clear();
			ClientMenuState.clear();
			ClientReincarnationState.clear();
		});

		ClientTickEvents.END_CLIENT_TICK.register(client -> {
			ClientReincarnationState.tick(client);
			CultivationClientState.tick();
			QiClickHandler.tick();
			QiClickHandler.debugAutoAim(client);
			com.example.glowore.client.qi.QiVfx.tick();
			while (openMenu.consumeClick()) {
				if (client.player != null && client.gui.screen() == null) {
					ClientPlayNetworking.send(new MenuPayloads.Request());
					client.gui.setScreen(new LinhKhiScreen());
				}
			}
			while (toggleCultivation.consumeClick()) {
				if (client.player != null && client.gui.screen() == null) {
					CultivationClientState.toggle();
				}
			}
			while (markKept.consumeClick()) {
				if (client.player != null && client.gui.screen() == null) {
					ClientPlayNetworking.send(new ReincarnationPayloads.MarkKeptSlot());
				}
			}
		});

		QiClickHandler.register();

		GlowOreMod.LOGGER.info("Linh khí loaded (client)");
	}
}
