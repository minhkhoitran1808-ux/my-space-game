package com.example.glowore.client;

import com.example.glowore.core.Milestone;
import com.example.glowore.network.MenuPayloads;
import com.example.glowore.network.MenuPayloads.Action;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/** Menu hệ thống Linh Khí: xem mốc và tu vi; người có quyền bấm nút để chỉnh thay cho gõ lệnh. */
public class LinhKhiScreen extends Screen {
	private static final int WHITE = 0xFFFFFFFF;
	private static final int GOLD = 0xFFFFD36B;
	private static final int GREEN = 0xFF7CFC8A;
	private static final int GRAY = 0xFFA0A0A0;
	private static final int PANEL_W = 300;
	private static final int ROW_H = 22;

	public LinhKhiScreen() {
		super(Component.translatable("glowore.menu.title"));
	}

	private int left() {
		return (width - PANEL_W) / 2;
	}

	private int top() {
		return Math.max(8, (height - 216) / 2);
	}

	/** Hàng nút cuối (Xóa tu vi / Đóng). */
	private int bottomY() {
		return top() + 34 + Milestone.values().length * ROW_H + 66;
	}

	@Override
	protected void init() {
		MenuPayloads.Data data = ClientMenuState.data();
		int left = left();
		int top = top();

		if (data != null && data.canEdit()) {
			Milestone[] all = Milestone.values();
			for (int i = 0; i < all.length; i++) {
				int index = i;
				boolean has = data.has(i);
				addRenderableWidget(Button.builder(
								Component.translatable(has ? "glowore.menu.revoke" : "glowore.menu.grant"),
								b -> send(Action.TOGGLE_MILESTONE, index))
						.bounds(left + PANEL_W - 60, top + 34 + i * ROW_H, 60, 20).build());
			}
			int quickY = top + 34 + all.length * ROW_H + 40;
			for (int n = 0; n <= all.length; n++) {
				int value = n;
				Button button = Button.builder(Component.literal(String.valueOf(n)), b -> send(Action.SET_COUNT, value))
						.bounds(left + 130 + n * 34, quickY, 30, 20).build();
				button.active = n != data.count();
				addRenderableWidget(button);
			}
			addRenderableWidget(Button.builder(Component.translatable("glowore.menu.reset_cultivation"),
							b -> send(Action.RESET_CULTIVATION, 0))
					.bounds(left, bottomY(), 140, 20).build());
		}

		boolean editor = data != null && data.canEdit();
		addRenderableWidget(Button.builder(Component.translatable("glowore.menu.close"), b -> onClose())
				.bounds(editor ? left + PANEL_W - 100 : width / 2 - 50, bottomY(), 100, 20).build());
	}

	private static void send(Action action, int value) {
		ClientPlayNetworking.send(new MenuPayloads.DoAction(action, value));
	}

	/** Gọi khi có dữ liệu mới từ server. */
	public void refresh() {
		rebuildWidgets();
	}

	@Override
	public void extractBackground(GuiGraphicsExtractor g, int mouseX, int mouseY, float delta) {
		super.extractBackground(g, mouseX, mouseY, delta);
		g.fill(left() - 8, top() - 6, left() + PANEL_W + 8, bottomY() + 26, 0xB0000000);
	}

	@Override
	public void extractRenderState(GuiGraphicsExtractor g, int mouseX, int mouseY, float delta) {
		int left = left();
		int top = top();
		super.extractRenderState(g, mouseX, mouseY, delta);
		g.centeredText(font, title, width / 2, top, GOLD);

		MenuPayloads.Data data = ClientMenuState.data();
		if (data == null) {
			g.centeredText(font, Component.translatable("glowore.menu.loading"), width / 2, top + 40, GRAY);
			return;
		}

		g.text(font, Component.translatable("glowore.menu.milestones", data.count(), Milestone.values().length),
				left, top + 18, WHITE);
		Milestone[] all = Milestone.values();
		for (int i = 0; i < all.length; i++) {
			boolean has = data.has(i);
			Component line = Component.literal(has ? "✔ " : "✘ ")
					.append(Component.translatable(all[i].translationKey()));
			g.text(font, line, left + 6, top + 40 + i * ROW_H, has ? GREEN : GRAY);
		}

		int y = top + 34 + all.length * ROW_H + 4;
		g.text(font, Component.translatable("glowore.menu.cultivation", data.extraHp(),
				formatHearts(data.extraHp()), data.exp()), left, y, WHITE);
		Component loss = data.lossPercent() == 0
				? Component.translatable("glowore.cmd.status.loss.unset")
				: Component.literal(data.lossPercent() + "%");
		g.text(font, Component.translatable("glowore.menu.loss", loss), left, y + 12, WHITE);

		if (data.canEdit()) {
			g.text(font, Component.translatable("glowore.menu.quick_set"), left, y + 42, WHITE);
		} else {
			g.text(font, Component.translatable("glowore.menu.no_permission"), left, y + 36, GRAY);
		}
	}

	private static String formatHearts(int hp) {
		return hp % 2 == 0 ? String.valueOf(hp / 2) : (hp / 2) + ".5";
	}

	@Override
	public boolean isPauseScreen() {
		return false;
	}
}
