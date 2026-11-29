package com.example.glowore.vfx;

import java.util.List;

/**
 * Hình dạng / màu của một phẩm chất hạt khí — port từ {@code QI_TIERS} trong qiSystem.ts (chỉ phần hiển thị;
 * tỉ lệ xuất hiện và kinh nghiệm là của game, đọc từ config / server).
 *
 * @param id               khóa màu của server: white, green, blue, purple, orange (bản TS gọi tím là "violet")
 * @param coreRgb          màu lõi (0xRRGGBB)
 * @param rimRgb           màu rìa
 * @param haloRgb          màu quầng
 * @param baseRadius       bán kính cơ sở trong "đơn vị cảnh" của bản TS (sẽ nhân hệ số thế giới khi vẽ)
 * @param glowStrength     độ sáng
 * @param hasTrail         có dải đuôi khi bay (dùng khi thu hấp)
 * @param hasRefraction    có hiệu ứng khúc xạ / caustic
 * @param hasStarCore      có lõi sao 4 cánh
 * @param hasHeatDistortion có biến dạng nhiệt + tàn lửa bay lên
 */
public record QiTierVisual(String id, int coreRgb, int rimRgb, int haloRgb, float baseRadius, float glowStrength,
		boolean hasTrail, boolean hasRefraction, boolean hasStarCore, boolean hasHeatDistortion) {

	public static final QiTierVisual WHITE = new QiTierVisual("white", 0xF8FAFC, 0xBAE6FD, 0x7DD3FC, 0.048f, 0.88f,
			false, false, false, false);
	public static final QiTierVisual GREEN = new QiTierVisual("green", 0xD1FAE5, 0x22C55E, 0x10B981, 0.058f, 0.96f,
			true, false, false, false);
	public static final QiTierVisual BLUE = new QiTierVisual("blue", 0xDBEAFE, 0x0EA5E9, 0x2563EB, 0.066f, 1.05f,
			true, true, false, false);
	public static final QiTierVisual PURPLE = new QiTierVisual("purple", 0xF3E8FF, 0xA855F7, 0x7E22CE, 0.076f, 1.12f,
			true, true, true, false);
	public static final QiTierVisual ORANGE = new QiTierVisual("orange", 0xFDBA74, 0xEA580C, 0xDC2626, 0.088f, 1.18f,
			true, true, true, true);

	public static final List<QiTierVisual> ALL = List.of(WHITE, GREEN, BLUE, PURPLE, ORANGE);

	/** Tra theo khóa màu của server; không biết thì dùng trắng. */
	public static QiTierVisual of(String colorKey) {
		for (QiTierVisual t : ALL) {
			if (t.id.equals(colorKey)) return t;
		}
		return "violet".equals(colorKey) ? PURPLE : WHITE;
	}
}
