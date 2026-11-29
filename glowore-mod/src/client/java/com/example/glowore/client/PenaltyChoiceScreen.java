package com.example.glowore.client;

import com.example.glowore.network.ReincarnationPayloads;
import java.util.List;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/**
 * Màn hình bắt buộc khi mới vào thế giới: chọn mức mất tu vi khi chết. Không đóng được bằng Esc;
 * khi còn mở người chơi không điều khiển được. Chọn xong server khóa lại (không đổi được).
 */
public class PenaltyChoiceScreen extends Screen {
	private static final int GOLD = 0xFFFFD36B;
	private static final int WHITE = 0xFFFFFFFF;
	private static final int GRAY = 0xFFB0B0B0;
	private static final int RED = 0xFFFF8080;

	private final List<Integer> options;
	private boolean waiting;

	public PenaltyChoiceScreen(List<Integer> options) {
		super(Component.translatable("glowore.reincarnation.name"));
		this.options = options;
	}

	@Override
	protected void init() {
		int buttonW = 110;
		int gap = 8;
		int total = options.size() * buttonW + (options.size() - 1) * gap;
		int x = (width - total) / 2;
		int y = height / 2 + 20;
		for (int percent : options) {
			Button button = Button.builder(Component.translatable("glowore.reincarnation.choose.option", percent), b -> {
				waiting = true;
				ClientPlayNetworking.send(new ReincarnationPayloads.ChoosePenalty(percent));
				rebuildWidgets();
			}).bounds(x, y, buttonW, 20).build();
			button.active = !waiting;
			addRenderableWidget(button);
			x += buttonW + gap;
		}
	}

	@Override
	public void extractBackground(GuiGraphicsExtractor g, int mouseX, int mouseY, float delta) {
		super.extractBackground(g, mouseX, mouseY, delta);
		int half = Math.min(width / 2 - 4, 6 + Math.max(180, widestLine() / 2));
		g.fill(width / 2 - half, height / 2 - 62, width / 2 + half, height / 2 + 52, 0xC0000000);
	}

	@Override
	public void extractRenderState(GuiGraphicsExtractor g, int mouseX, int mouseY, float delta) {
		super.extractRenderState(g, mouseX, mouseY, delta);
		int cx = width / 2;
		int y = height / 2 - 54;
		g.centeredText(font, title, cx, y, GOLD);
		g.centeredText(font, Component.translatable("glowore.reincarnation.choose.desc1"), cx, y + 18, WHITE);
		g.centeredText(font, Component.translatable("glowore.reincarnation.choose.desc2"), cx, y + 30, WHITE);
		g.centeredText(font, Component.translatable("glowore.reincarnation.choose.desc3"), cx, y + 42, GRAY);
		g.centeredText(font, Component.translatable("glowore.reincarnation.choose.locked"), cx, y + 58, RED);
	}

	private int widestLine() {
		int max = 0;
		for (String key : new String[] {"desc1", "desc2", "desc3", "locked"}) {
			max = Math.max(max, font.width(Component.translatable("glowore.reincarnation.choose." + key)));
		}
		return max;
	}

	@Override
	public boolean shouldCloseOnEsc() {
		return false;
	}

	@Override
	public boolean isPauseScreen() {
		return false;
	}
}
