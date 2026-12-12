package com.example.glowore.client;

import com.example.glowore.client.holo.Holo;
import com.example.glowore.client.qi.QiDimOverlay;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphicsExtractor;
import net.minecraft.network.chat.Component;

/**
 * HUD tu luyện (Phần 6A), vẽ phía trên hotbar và thanh máu:
 * <ul>
 *   <li>chưa tu luyện, n ≥ 1: dòng nhỏ "Nhấn G để tu luyện";</li>
 *   <li>đang tu luyện: "Tim X / trần Y", "Cơ duyên +Z%", thanh tiến độ exp / cost tới +0.5 tim;</li>
 *   <li>vừa bị dừng: lý do dừng trong 3 giây.</li>
 * </ul>
 * Đăng ký bằng HudElementRegistry (xem API_NOTES.md).
 */
public final class CultivationHud {
	private static final int BAR_W = 120;

	private CultivationHud() {
	}

	public static void extract(GuiGraphicsExtractor g, DeltaTracker delta) {
		Minecraft mc = Minecraft.getInstance();
		if (mc.player == null || mc.gui.hud.isHidden() || mc.player.isSpectator()) return;
		Font font = mc.font;
		int cx = g.guiWidth() / 2;
		int top = statusBarsTop(mc, g.guiHeight());

		String reason = CultivationClientState.visibleStopReason();
		if (!CultivationClientState.active()) {
			int y = top - 12;
			if (!reason.isEmpty()) {
				Component text = Component.translatable("glowore.qi.stopped." + reason);
				int w = font.width(text);
				backdrop(g, cx - w / 2 - 3, y - 2, cx + w / 2 + 3, y + 9);
				g.text(font, text, cx - w / 2, y, 0xFFFF8A80, true);
				y -= 12;
			}
			if (CultivationClientState.hasStatus() && CultivationClientState.milestones() >= 1) {
				Component hint = Component.translatable("glowore.hud.press_to_cultivate",
						GlowOreClient.toggleCultivationKey().getTranslatedKeyMessage());
				int w = Math.round(font.width(hint) * 0.8f);
				backdrop(g, cx - w / 2 - 3, y - 2, cx + w / 2 + 3, y + 8);
				smallCentered(g, font, hint, cx, y, Holo.alpha(Holo.TEXT, 0.9f));
			}
			return;
		}

		// Đang tu luyện: 3 dòng, từ dưới lên: thanh tiến độ, tim / cơ duyên
		float glow = 0.6f + 0.4f * Holo.pulse();
		int barY = top - 9;
		int barX = cx - BAR_W / 2;
		int need = CultivationClientState.expNeed();
		int exp = CultivationClientState.exp();
		boolean capped = CultivationClientState.atCap();
		float progress = need <= 0 ? 1f : Math.min(1f, exp / (float) need);
		Component expText = need <= 0
				? Component.translatable("glowore.menu.exp_max")
				: Component.translatable("glowore.hud.exp", exp, need);

		Component hearts = Component.translatable("glowore.hud.hearts",
				hearts(CultivationClientState.maxHp()), hearts(CultivationClientState.capHp()));
		Component fortune = Component.translatable("glowore.hud.fortune", CultivationClientState.fortunePercent());
		int lineY = barY - 19;
		Component line = Component.empty().append(hearts).append(Component.literal("   ")).append(fortune);
		int half = Math.max(font.width(line), BAR_W) / 2 + 5;
		backdrop(g, cx - half, lineY - 3, cx + half, barY + 7);
		Holo.bar(g, barX, barY, BAR_W, 4, progress, capped ? 0xFFFF8A80 : Holo.CYAN, glow);
		smallCentered(g, font, expText, cx, barY - 8, capped ? 0xFFFF8A80 : Holo.TEXT);
		g.text(font, line, cx - font.width(line) / 2, lineY, Holo.CYAN, true);
	}

	/** Nền tối mờ phía sau chữ HUD để đọc được trên nền sáng (tuyết, cát...). */
	private static void backdrop(GuiGraphicsExtractor g, int x1, int y1, int x2, int y2) {
		g.fill(x1 + 1, y1, x2 - 1, y2, 0x88000000);
		g.fill(x1, y1 + 1, x2, y2 - 1, 0x88000000);
	}

	/**
	 * Mép trên của cụm thanh trạng thái (máu / giáp / đói) để không đè lên khi người chơi có nhiều hàng tim.
	 * Công thức hàng tim giống vanilla: mỗi hàng 10 tim, khoảng cách hàng co lại khi nhiều hàng (tối thiểu 3px).
	 */
	private static int statusBarsTop(Minecraft mc, int guiHeight) {
		float maxHealth = mc.player.getMaxHealth() + mc.player.getAbsorptionAmount();
		int rows = (int) Math.ceil(maxHealth / 2.0f / 10.0f);
		int rowHeight = Math.max(10 - (rows - 2), 3);
		int top = guiHeight - 39 - (rows - 1) * rowHeight;
		if (mc.player.getArmorValue() > 0 && !QiDimOverlay.hidingVanillaHud()) top -= 10; // hàng giáp bị ẩn khi tu luyện
		return top - 2;
	}

	private static void smallCentered(GuiGraphicsExtractor g, Font font, Component text, int cx, int y, int color) {
		float scale = 0.8f;
		g.pose().pushMatrix();
		g.pose().translate(cx - font.width(text) * scale / 2f, y);
		g.pose().scale(scale, scale);
		g.text(font, text, 0, 0, color, true);
		g.pose().popMatrix();
	}

	private static String hearts(int hp) {
		return hp % 2 == 0 ? String.valueOf(hp / 2) : (hp / 2) + ".5";
	}
}
