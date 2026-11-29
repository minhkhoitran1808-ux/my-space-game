package com.example.glowore.client.holo;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.client.gui.components.AbstractButton;
import net.minecraft.client.gui.narration.NarrationElementOutput;
import net.minecraft.client.input.InputWithModifiers;
import net.minecraft.network.chat.Component;

/** Nút hologram: viền nét đứt / ngoặc vuông / khung sáng; sáng lên khi rê chuột. */
public class HoloButton extends AbstractButton {
	public enum Style { DASHED, BRACKET, SOLID, ROW }

	private final Style style;
	private final Runnable action;
	private int textColor = Holo.TEXT;
	private boolean selected;

	public HoloButton(int x, int y, int w, int h, Component label, Style style, Runnable action) {
		super(x, y, w, h, label);
		this.style = style;
		this.action = action;
	}

	public HoloButton textColor(int color) {
		this.textColor = color;
		return this;
	}

	public HoloButton selected(boolean value) {
		this.selected = value;
		return this;
	}

	@Override
	public void onPress(InputWithModifiers input) {
		action.run();
	}

	@Override
	protected void extractContents(GuiGraphicsExtractor g, int mouseX, int mouseY, float delta) {
		int x1 = getX(), y1 = getY(), x2 = x1 + getWidth(), y2 = y1 + getHeight();
		boolean hot = active && isHoveredOrFocused();
		float glow = hot ? 1.0f : 0.45f + 0.25f * Holo.pulse();
		int border = !active ? Holo.alpha(Holo.CYAN_SOFT, 0.45f) : hot || selected ? Holo.CYAN : Holo.CYAN_SOFT;

		switch (style) {
			case DASHED -> {
				if (hot) g.fill(x1, y1, x2, y2, 0x3045D6DC);
				Holo.dashedBorder(g, x1, y1, x2, y2, border);
			}
			case BRACKET -> {
				if (hot || selected) g.fill(x1 + 1, y1 + 1, x2 - 1, y2 - 1, selected ? 0x4045D6DC : 0x3045D6DC);
				Holo.bracketBorder(g, x1, y1, x2, y2, border);
			}
			case SOLID -> Holo.panel(g, x1, y1, x2, y2, border, glow);
			case ROW -> {
				if (hot) Holo.panel(g, x1, y1, x2, y2, Holo.CYAN, 1.0f);
			}
		}

		var font = Minecraft.getInstance().font;
		int color = active ? textColor : Holo.alpha(textColor, 0.45f);
		if (style == Style.ROW) {
			// Hàng nhiệm vụ: chữ căn trái, tự xuống dòng
			var lines = font.split(getMessage(), getWidth() - 8);
			int ty = y1 + (getHeight() - lines.size() * 10) / 2 + 1;
			for (var line : lines) {
				g.text(font, line, x1 + 4, ty, color, false);
				ty += 10;
			}
		} else {
			int tw = font.width(getMessage());
			int tx = x1 + (getWidth() - tw) / 2;
			int ty = y1 + (getHeight() - 8) / 2;
			if (hot) Holo.glowText(g, font, getMessage(), tx, ty, color, 1.0f);
			else g.text(font, getMessage(), tx, ty, color, false);
		}
	}

	@Override
	protected void updateWidgetNarration(NarrationElementOutput output) {
		defaultButtonNarrationText(output);
	}
}
