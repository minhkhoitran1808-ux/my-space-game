package com.example.glowore.client;

import com.example.glowore.client.holo.Holo;
import com.example.glowore.client.holo.HoloButton;
import com.example.glowore.client.holo.HoloButton.Style;
import com.example.glowore.core.Milestone;
import com.example.glowore.network.MenuPayloads;
import com.example.glowore.network.MenuPayloads.Action;
import com.example.glowore.network.QiPayloads;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/**
 * Menu Linh Khí — phong cách hologram tối giản: nền lưới, khung bo góc phát sáng, thanh KN phát sáng, nút viền nét đứt.
 * Bố cục: logo + mốc (trên) · nhiệm vụ lên mốc (trái) · chỉ số (phải) · đặt nhanh số mốc · hàng nút dưới.
 * Người có quyền bấm vào hàng nhiệm vụ để Đạt/Bỏ mốc.
 */
public class LinhKhiScreen extends Screen {
	private static final int W = 400;
	private static final int H = 184;
	private static final int LEFT_W = 148;
	private static final int PANEL_Y = 30;
	private static final int ROW_H = 24;
	private static final int[] EXP_BUTTONS = {100, 1000};

	public LinhKhiScreen() {
		super(Component.translatable("glowore.menu.title"));
	}

	private int ox() {
		return (width - W) / 2;
	}

	private int oy() {
		return Math.max(4, (height - H) / 2);
	}

	private int rightX() {
		return ox() + LEFT_W + 10;
	}

	@Override
	protected void init() {
		MenuPayloads.Data data = ClientMenuState.data();
		int ox = ox(), oy = oy();
		boolean editor = data != null && data.canEdit();

		if (data != null) {
			boolean active = CultivationClientState.active();
			addRenderableWidget(new HoloButton(ox + W - 118, oy + 4, 118, 18,
					Component.translatable(active ? "glowore.menu.qi.stop" : "glowore.menu.qi.start"), Style.SOLID,
					() -> ClientPlayNetworking.send(active ? new QiPayloads.Stop() : new QiPayloads.Start()))
					.textColor(active ? Holo.LIME : Holo.TEXT));
		}

		if (editor) {
			Milestone[] all = Milestone.values();
			for (int i = 0; i < all.length; i++) {
				int index = i;
				addRenderableWidget(new HoloButton(ox + 5, rowY(i), LEFT_W - 10, ROW_H - 3, milestoneLine(data, i),
						Style.ROW, () -> send(Action.TOGGLE_MILESTONE, index))
						.textColor(data.has(i) ? Holo.LIME : Holo.TEXT));
			}
			int qx = rightX() + font.width(Component.translatable("glowore.menu.quick_set")) + 8;
			for (int n = 0; n <= all.length; n++) {
				int value = n;
				HoloButton b = new HoloButton(qx + n * 27, oy + 126, 23, 18, Component.literal(String.valueOf(n)),
						Style.BRACKET, () -> send(Action.SET_COUNT, value)).selected(n == data.count());
				b.active = n != data.count();
				addRenderableWidget(b);
			}
			int by = oy + H - 20;
			addRenderableWidget(new HoloButton(ox, by, 94, 20, Component.translatable("glowore.menu.reset_cultivation"),
					Style.DASHED, () -> send(Action.RESET_CULTIVATION, 0)));
			int x = ox + 102;
			for (int amount : EXP_BUTTONS) {
				addRenderableWidget(new HoloButton(x, by, 94, 20, Component.translatable("glowore.menu.add_exp", amount),
						Style.DASHED, () -> send(Action.ADD_EXP, amount)));
				x += 102;
			}
		}

		addRenderableWidget(new HoloButton(editor ? ox + W - 94 : width / 2 - 47, oy + H - 20, 94, 20,
				Component.translatable("glowore.menu.close"), Style.DASHED, this::onClose));
	}

	private int rowY(int i) {
		return oy() + PANEL_Y + 22 + i * ROW_H;
	}

	private static Component milestoneLine(MenuPayloads.Data data, int i) {
		return Component.literal(data.has(i) ? "✔ " : "✘ ")
				.append(Component.translatable(Milestone.values()[i].translationKey()));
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
		Holo.gridBackground(g, width, height);
		int ox = ox(), oy = oy();
		float glow = 0.6f + 0.4f * Holo.pulse();
		// Khung trái: nhiệm vụ lên mốc
		Holo.panel(g, ox, oy + PANEL_Y, ox + LEFT_W, oy + PANEL_Y + 22 + 4 * ROW_H + 2, Holo.CYAN, glow);
		// Khung phải: chỉ số
		Holo.panel(g, rightX(), oy + PANEL_Y + 6, ox + W, oy + 118, Holo.CYAN, glow);
	}

	@Override
	public void extractRenderState(GuiGraphicsExtractor g, int mouseX, int mouseY, float delta) {
		super.extractRenderState(g, mouseX, mouseY, delta);
		int ox = ox(), oy = oy();
		float glow = 0.6f + 0.4f * Holo.pulse();

		// Logo: tia sét + LINH KHÍ
		Holo.bolt(g, ox + 2, oy + 3, 1, Holo.LIME, glow);
		Component logo = Component.translatable("glowore.menu.logo");
		Holo.bigText(g, font, logo, ox + 15, oy + 4, 1.6f, Holo.CYAN, glow);
		int afterLogo = ox + 15 + Math.round(font.width(logo) * 1.6f) + 8;

		MenuPayloads.Data data = ClientMenuState.data();
		if (data == null) {
			Holo.glowText(g, font, Component.translatable("glowore.menu.loading"), afterLogo + 30, oy + 9, Holo.TEXT_DIM, glow);
			return;
		}

		// Vòng sáng + MỐC LINH KHÍ: n/4
		int ringX = afterLogo + 10;
		Holo.ring(g, ringX, oy + 12, 11, Holo.alpha(Holo.CYAN, 0.8f), glow);
		Component label = Component.translatable("glowore.menu.milestone_header");
		int lx = ringX + 16;
		Holo.glowText(g, font, label, lx, oy + 8, Holo.TEXT, glow);
		Component count = Component.literal(data.count() + "/" + Milestone.values().length);
		int cx = lx + font.width(label) + 3;
		Holo.glowText(g, font, count, cx, oy + 8, Holo.LIME, glow);
		g.fill(cx - 1, oy + 18, cx + font.width(count) + 1, oy + 19, Holo.alpha(Holo.LIME, 0.9f));
		g.fill(cx - 1, oy + 19, cx + font.width(count) + 1, oy + 20, Holo.alpha(Holo.LIME, 0.3f * glow));

		// Khung trái
		Component quests = Component.translatable("glowore.menu.quests");
		g.centeredText(font, quests, ox + LEFT_W / 2, oy + PANEL_Y + 7, Holo.TEXT);
		if (!data.canEdit()) {
			for (int i = 0; i < Milestone.values().length; i++) {
				var lines = font.split(milestoneLine(data, i), LEFT_W - 18);
				int ty = rowY(i) + (ROW_H - 3 - lines.size() * 10) / 2 + 1;
				for (var line : lines) {
					g.text(font, line, ox + 9, ty, data.has(i) ? Holo.LIME : Holo.TEXT, false);
					ty += 10;
				}
			}
		}

		// Khung phải: tiêu đề kiểu "fieldset"
		int rx = rightX(), ry = oy + PANEL_Y + 6;
		Component stats = Component.translatable("glowore.menu.stats");
		g.fill(rx + 6, ry - 5, rx + 12 + font.width(stats), ry + 5, 0xFF0B1A1F);
		Holo.glowText(g, font, stats, rx + 9, ry - 4, Holo.CYAN, glow);

		int tx = rx + 8;
		int y = ry + 10;
		g.text(font, Component.translatable("glowore.menu.hearts", hearts(data.maxHp()), hearts(data.capHp())), tx, y, Holo.TEXT, false);

		int barY = y + 14;
		int barW = 92;
		Component expText;
		int expColor = Holo.TEXT;
		float progress;
		if (data.expNeed() <= 0) {
			progress = 1f;
			expText = Component.translatable("glowore.menu.exp_max");
			expColor = Holo.LIME;
		} else {
			progress = Math.min(1f, data.exp() / (float) data.expNeed());
			expText = Component.translatable(data.atCap() ? "glowore.menu.exp_capped" : "glowore.menu.exp",
					data.exp(), data.expNeed());
			if (data.atCap()) expColor = 0xFFFF8A80;
		}
		Holo.bar(g, tx, barY, barW, 6, progress, data.atCap() ? 0xFFFF8A80 : Holo.CYAN, glow);
		g.text(font, expText, tx + barW + 6, barY - 1, expColor, false);

		Component loss = data.lossPercent() == 0
				? Component.translatable("glowore.cmd.status.loss.unset")
				: Component.literal(data.lossPercent() + "%");
		g.text(font, Component.translatable(data.lossPercent() == 0 ? "glowore.menu.loss" : "glowore.menu.loss_locked", loss),
				tx, y + 30, Holo.TEXT, false);
		g.text(font, keptLine(data.keptSlot()), tx, y + 44, Holo.TEXT, false);
		if (CultivationClientState.active()) {
			Holo.glowText(g, font, Component.translatable("glowore.menu.qi.active"), tx, y + 58, Holo.LIME, glow);
		}

		// Đặt nhanh số mốc / dòng quyền
		if (data.canEdit()) {
			g.text(font, Component.translatable("glowore.menu.quick_set"), rx, oy + 131, Holo.TEXT, false);
		} else {
			g.text(font, Component.translatable("glowore.menu.no_permission"), rx, oy + 131, Holo.TEXT_DIM, false);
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
