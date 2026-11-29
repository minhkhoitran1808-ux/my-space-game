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
	private static final int RED = 0xFFFF6B6B;
	private static final int BAR_BG = 0xFF303030;
	private static final int BAR_FG = 0xFF4FC3F7;
	private static final int PANEL_W = 300;
	private static final int ROW_H = 20;
	private static final int MILESTONE_Y = 30;
	/** Kinh nghiệm cộng nhanh khi bấm nút (chỉ để test trước khi có hạt khí). */
	private static final int[] EXP_BUTTONS = {100, 1000};

	public LinhKhiScreen() {
		super(Component.translatable("glowore.menu.title"));
	}

	private int left() {
		return (width - PANEL_W) / 2;
	}

	private int top() {
		return Math.max(6, (height - 232) / 2);
	}

	/** Dòng đầu phần tu vi (sau danh sách mốc). */
	private int cultivationY() {
		return top() + MILESTONE_Y + Milestone.values().length * ROW_H + 4;
	}

	private int quickSetY() {
		return cultivationY() + 52;
	}

	private int bottomY() {
		return quickSetY() + 26;
	}

	@Override
	protected void init() {
		MenuPayloads.Data data = ClientMenuState.data();
		int left = left();
		boolean editor = data != null && data.canEdit();

		if (data != null) {
			boolean active = ClientQiState.active();
			addRenderableWidget(Button.builder(Component.translatable(active ? "glowore.menu.qi.stop" : "glowore.menu.qi.start"),
							b -> ClientPlayNetworking.send(active ? new com.example.glowore.network.QiPayloads.Stop()
									: new com.example.glowore.network.QiPayloads.Start()))
					.bounds(left + PANEL_W - 110, cultivationY() - 5, 110, 18).build());
		}

		if (editor) {
			Milestone[] all = Milestone.values();
			for (int i = 0; i < all.length; i++) {
				int index = i;
				addRenderableWidget(Button.builder(
								Component.translatable(data.has(i) ? "glowore.menu.revoke" : "glowore.menu.grant"),
								b -> send(Action.TOGGLE_MILESTONE, index))
						.bounds(left + PANEL_W - 56, top() + MILESTONE_Y + i * ROW_H - 4, 56, 18).build());
			}
			for (int n = 0; n <= all.length; n++) {
				int value = n;
				Button button = Button.builder(Component.literal(String.valueOf(n)), b -> send(Action.SET_COUNT, value))
						.bounds(left + 130 + n * 34, quickSetY(), 30, 20).build();
				button.active = n != data.count();
				addRenderableWidget(button);
			}
			addRenderableWidget(Button.builder(Component.translatable("glowore.menu.reset_cultivation"),
							b -> send(Action.RESET_CULTIVATION, 0))
					.bounds(left, bottomY(), 92, 20).build());
			int x = left + 96;
			for (int amount : EXP_BUTTONS) {
				addRenderableWidget(Button.builder(Component.translatable("glowore.menu.add_exp", amount),
								b -> send(Action.ADD_EXP, amount))
						.bounds(x, bottomY(), 58, 20).build());
				x += 62;
			}
		}

		addRenderableWidget(Button.builder(Component.translatable("glowore.menu.close"), b -> onClose())
				.bounds(editor ? left + PANEL_W - 76 : width / 2 - 50, bottomY(), editor ? 76 : 100, 20).build());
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
		super.extractRenderState(g, mouseX, mouseY, delta);
		int left = left();
		int top = top();
		g.centeredText(font, title, width / 2, top, GOLD);

		MenuPayloads.Data data = ClientMenuState.data();
		if (data == null) {
			g.centeredText(font, Component.translatable("glowore.menu.loading"), width / 2, top + 40, GRAY);
			return;
		}

		g.text(font, Component.translatable("glowore.menu.milestones", data.count(), Milestone.values().length),
				left, top + 14, WHITE);
		Milestone[] all = Milestone.values();
		for (int i = 0; i < all.length; i++) {
			boolean has = data.has(i);
			Component line = Component.literal(has ? "✔ " : "✘ ")
					.append(Component.translatable(all[i].translationKey()));
			g.text(font, line, left + 6, top + MILESTONE_Y + i * ROW_H, has ? GREEN : GRAY);
		}

		int y = cultivationY();
		g.text(font, Component.translatable("glowore.menu.hearts", hearts(data.maxHp()), hearts(data.capHp())),
				left, y, WHITE);

		// Thanh kinh nghiệm
		int barY = y + 12;
		int barW = 150;
		g.fill(left, barY, left + barW, barY + 8, BAR_BG);
		Component expText;
		int color = WHITE;
		if (data.expNeed() <= 0) {
			g.fill(left, barY, left + barW, barY + 8, GOLD);
			expText = Component.translatable("glowore.menu.exp_max");
			color = GOLD;
		} else {
			int filled = (int) Math.min(barW, (long) barW * data.exp() / data.expNeed());
			g.fill(left, barY, left + filled, barY + 8, BAR_FG);
			expText = Component.translatable(data.atCap() ? "glowore.menu.exp_capped" : "glowore.menu.exp",
					data.exp(), data.expNeed());
			if (data.atCap()) color = RED;
		}
		g.text(font, expText, left + barW + 6, barY, color);

		Component loss = data.lossPercent() == 0
				? Component.translatable("glowore.cmd.status.loss.unset")
				: Component.literal(data.lossPercent() + "%");
		g.text(font, Component.translatable(data.lossPercent() == 0 ? "glowore.menu.loss" : "glowore.menu.loss_locked", loss),
				left, y + 26, WHITE);
		g.text(font, keptLine(data.keptSlot()), left, y + 38, WHITE);

		if (data.canEdit()) {
			g.text(font, Component.translatable("glowore.menu.quick_set"), left, quickSetY() + 6, WHITE);
		} else {
			g.text(font, Component.translatable("glowore.menu.no_permission"), left, quickSetY() + 6, GRAY);
		}
	}

	private Component keptLine(int slot) {
		if (slot < 0 || minecraft.player == null) {
			return Component.translatable("glowore.menu.kept.none", GlowOreClient.markKeptKey().getTranslatedKeyMessage());
		}
		var stack = minecraft.player.getInventory().getItem(slot);
		Component name = stack.isEmpty() ? Component.translatable("glowore.menu.kept.empty") : stack.getHoverName();
		return Component.translatable("glowore.menu.kept", name, slot + 1);
	}

	/** HP → số tim ("18" hoặc "18.5"). */
	private static String hearts(int hp) {
		return hp % 2 == 0 ? String.valueOf(hp / 2) : (hp / 2) + ".5";
	}

	@Override
	public boolean isPauseScreen() {
		return false;
	}
}
