package com.example.glowore.client.holo;

import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.network.chat.Component;

/** Bộ vẽ phong cách hologram: nền lưới, khung bo góc phát sáng, viền nét đứt, vòng sáng, tia sét. Chỉ dùng hình chữ nhật + chữ. */
public final class Holo {
	public static final int CYAN = 0xFF5CE1E6;
	public static final int CYAN_SOFT = 0xFF3FA9B0;
	public static final int LIME = 0xFFC6FF4D;
	public static final int TEXT = 0xFFE4FBFF;
	public static final int TEXT_DIM = 0xFF8FB4BA;
	public static final int BG = 0xF4081419;
	public static final int PANEL_BG = 0xB00C1E24;
	public static final int GRID = 0x182FD6DC;

	private Holo() {
	}

	/** Nhịp phát sáng 0..1 (chậm). */
	public static float pulse() {
		return 0.5f + 0.5f * (float) Math.sin(System.currentTimeMillis() / 450.0);
	}

	public static int alpha(int color, float a) {
		int base = (color >>> 24) & 0xFF;
		int na = Math.max(0, Math.min(255, Math.round(base * a)));
		return (na << 24) | (color & 0x00FFFFFF);
	}

	/** Nền tối phủ toàn màn hình + lưới mảnh. */
	public static void gridBackground(GuiGraphicsExtractor g, int width, int height) {
		g.fill(0, 0, width, height, BG);
		for (int x = 0; x < width; x += 12) g.fill(x, 0, x + 1, height, GRID);
		for (int y = 0; y < height; y += 12) g.fill(0, y, width, y + 1, GRID);
	}

	/** Khung bo góc (góc vát 2px), nền mờ, viền sáng + quầng sáng. */
	public static void panel(GuiGraphicsExtractor g, int x1, int y1, int x2, int y2, int border, float glow) {
		g.fill(x1 + 2, y1 + 1, x2 - 2, y2 - 1, PANEL_BG);
		g.fill(x1 + 1, y1 + 2, x2 - 1, y2 - 2, PANEL_BG);
		for (int i = 1; i <= 3; i++) {
			roundedBorder(g, x1 - i, y1 - i, x2 + i, y2 + i, alpha(border, glow * (0.28f / i)));
		}
		roundedBorder(g, x1, y1, x2, y2, border);
	}

	/** Viền 1px bo góc: [x1, x2) × [y1, y2). */
	public static void roundedBorder(GuiGraphicsExtractor g, int x1, int y1, int x2, int y2, int color) {
		g.fill(x1 + 2, y1, x2 - 2, y1 + 1, color);
		g.fill(x1 + 2, y2 - 1, x2 - 2, y2, color);
		g.fill(x1, y1 + 2, x1 + 1, y2 - 2, color);
		g.fill(x2 - 1, y1 + 2, x2, y2 - 2, color);
		g.fill(x1 + 1, y1 + 1, x1 + 2, y1 + 2, color);
		g.fill(x2 - 2, y1 + 1, x2 - 1, y1 + 2, color);
		g.fill(x1 + 1, y2 - 2, x1 + 2, y2 - 1, color);
		g.fill(x2 - 2, y2 - 2, x2 - 1, y2 - 1, color);
	}

	/** Viền nét đứt (4 sáng, 3 tối). */
	public static void dashedBorder(GuiGraphicsExtractor g, int x1, int y1, int x2, int y2, int color) {
		for (int x = x1; x < x2; x += 7) {
			int e = Math.min(x + 4, x2);
			g.fill(x, y1, e, y1 + 1, color);
			g.fill(x, y2 - 1, e, y2, color);
		}
		for (int y = y1; y < y2; y += 7) {
			int e = Math.min(y + 4, y2);
			g.fill(x1, y, x1 + 1, e, color);
			g.fill(x2 - 1, y, x2, e, color);
		}
	}

	/** Viền kiểu ngoặc vuông [ ] (chỉ hai cạnh dọc + móc ngang). */
	public static void bracketBorder(GuiGraphicsExtractor g, int x1, int y1, int x2, int y2, int color) {
		g.fill(x1, y1, x1 + 1, y2, color);
		g.fill(x2 - 1, y1, x2, y2, color);
		g.fill(x1, y1, x1 + 4, y1 + 1, color);
		g.fill(x1, y2 - 1, x1 + 4, y2, color);
		g.fill(x2 - 4, y1, x2, y1 + 1, color);
		g.fill(x2 - 4, y2 - 1, x2, y2, color);
	}

	/** Vòng tròn mảnh phát sáng. */
	public static void ring(GuiGraphicsExtractor g, int cx, int cy, int r, int color, float glow) {
		int steps = Math.max(24, r * 8);
		for (int i = 0; i < steps; i++) {
			double a = 2 * Math.PI * i / steps;
			int x = cx + (int) Math.round(Math.cos(a) * r);
			int y = cy + (int) Math.round(Math.sin(a) * r);
			g.fill(x, y, x + 1, y + 1, color);
			int xo = cx + (int) Math.round(Math.cos(a) * (r + 1.5));
			int yo = cy + (int) Math.round(Math.sin(a) * (r + 1.5));
			g.fill(xo, yo, xo + 1, yo + 1, alpha(color, 0.35f * glow));
		}
	}

	// Tia sét dạng pixel: {hàng, x bắt đầu, x kết thúc (không gồm)}
	private static final int[][] BOLT = {
			{0, 5, 9}, {1, 4, 8}, {2, 3, 7}, {3, 2, 6}, {4, 1, 5}, {5, 0, 9}, {6, 0, 9}, {7, 4, 8},
			{8, 3, 7}, {9, 3, 6}, {10, 2, 5}, {11, 2, 4}, {12, 1, 3}, {13, 1, 2}};

	/** Biểu tượng tia sét (≈ 9×14 × scale) có quầng sáng. */
	public static void bolt(GuiGraphicsExtractor g, int x, int y, int scale, int color, float glow) {
		for (int[] row : BOLT) {
			int yy = y + row[0] * scale;
			g.fill(x + row[1] * scale - 1, yy - 1, x + row[2] * scale + 1, yy + scale + 1, alpha(color, 0.22f * glow));
		}
		for (int[] row : BOLT) {
			int yy = y + row[0] * scale;
			g.fill(x + row[1] * scale, yy, x + row[2] * scale, yy + scale, color);
		}
	}

	/** Chữ có quầng sáng nhẹ. */
	public static void glowText(GuiGraphicsExtractor g, Font font, Component text, int x, int y, int color, float glow) {
		int halo = alpha(color, 0.25f * glow);
		g.text(font, text, x - 1, y, halo, false);
		g.text(font, text, x + 1, y, halo, false);
		g.text(font, text, x, y - 1, halo, false);
		g.text(font, text, x, y + 1, halo, false);
		g.text(font, text, x, y, color, false);
	}

	/** Chữ phóng to (logo / tiêu đề). */
	public static void bigText(GuiGraphicsExtractor g, Font font, Component text, int x, int y, float scale, int color, float glow) {
		g.pose().pushMatrix();
		g.pose().translate(x, y);
		g.pose().scale(scale, scale);
		glowText(g, font, text, 0, 0, color, glow);
		g.pose().popMatrix();
	}

	/** Thanh tiến độ phát sáng. */
	public static void bar(GuiGraphicsExtractor g, int x, int y, int w, int h, float progress, int color, float glow) {
		g.fill(x, y, x + w, y + h, 0xA0061014);
		roundedBorder(g, x - 1, y - 1, x + w + 1, y + h + 1, alpha(CYAN, 0.7f));
		int filled = Math.round(w * Math.max(0, Math.min(1, progress)));
		if (filled > 0) {
			g.fillGradient(x, y, x + filled, y + h, alpha(color, 0.95f), alpha(color, 0.55f));
			g.fill(x, y - 2, x + filled, y - 1, alpha(color, 0.25f * glow));
			g.fill(x, y + h + 1, x + filled, y + h + 2, alpha(color, 0.25f * glow));
			g.fill(x + filled - 1, y, x + filled, y + h, 0xFFFFFFFF);
		}
	}
}
