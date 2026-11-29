package com.example.glowore.cultivation;

import com.example.glowore.config.LinhKhiConfig;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.random.RandomGenerator;

/**
 * Toán hạt khí (thuần, không phụ thuộc Minecraft): chọn màu, kinh nghiệm kỳ vọng, giới hạn gói/giây, sinh vị trí.
 *
 * <p>Bảng trọng số tích lũy được tính sẵn theo từng mốc (mảng cố định thay vì duyệt Map mỗi lần chọn màu).
 * Thứ tự màu lấy từ {@code expByColor} trong config; bảng tự dựng lại khi đối tượng config thay đổi (tải lại config).
 */
public final class QiMath {
	/** Bảng tính sẵn cho một đối tượng config (bất biến, thay nguyên khối khi config đổi). */
	private record Tables(LinhKhiConfig source, String[] colors, int[][] cumulative, int[] total, double[] expectedExp) {
	}

	private static volatile Tables tables;

	private QiMath() {
	}

	/** Dựng lại bảng (gọi sau khi tải config; các hàm dưới cũng tự gọi nếu config đã đổi). */
	public static void rebuildTables(LinhKhiConfig cfg) {
		Map<String, Integer> expMap = cfg.qiParticles.expByColor;
		List<String> order = new ArrayList<>(expMap.keySet());
		String[] colors = order.toArray(String[]::new);
		int max = LinhKhiConfig.MAX_MILESTONES;
		int[][] cumulative = new int[max + 1][colors.length];
		int[] total = new int[max + 1];
		double[] expected = new double[max + 1];

		for (int m = 1; m <= max; m++) {
			Map<String, Integer> weights = cfg.qiParticles.colorWeightsByMilestones.get(String.valueOf(m));
			if (weights == null) continue;
			int sum = 0;
			double expSum = 0;
			for (int i = 0; i < colors.length; i++) {
				int w = Math.max(0, weights.getOrDefault(colors[i], 0));
				sum += w;
				cumulative[m][i] = sum;
				expSum += w * (double) Math.max(0, expMap.getOrDefault(colors[i], 0));
			}
			total[m] = sum;
			expected[m] = sum > 0 ? expSum / sum : 0;
		}
		// n = 0: không có hạt (total = 0)
		tables = new Tables(cfg, colors, cumulative, total, expected);
	}

	private static Tables tables(LinhKhiConfig cfg) {
		Tables t = tables;
		if (t == null || t.source() != cfg) {
			rebuildTables(cfg);
			t = tables;
		}
		return t;
	}

	/** Số hạt kỳ vọng mỗi giây = spawnPerSecond × (1 + cơ duyên). */
	public static double expectedPerSecond(double fortuneBonus, LinhKhiConfig cfg) {
		return cfg.qiParticles.spawnPerSecond * (1.0 + Math.max(0, fortuneBonus));
	}

	/** Chọn màu theo bảng tỉ lệ của n (tra mảng tích lũy). null nếu n không có hạt (n &lt; 1 hoặc tổng trọng số 0). */
	public static String pickColor(int milestones, LinhKhiConfig cfg, RandomGenerator random) {
		if (milestones < 1) return null;
		Tables t = tables(cfg);
		int m = Math.min(LinhKhiConfig.MAX_MILESTONES, milestones);
		int total = t.total()[m];
		if (total <= 0) return null;
		int roll = random.nextInt(total);
		int[] cum = t.cumulative()[m];
		for (int i = 0; i < cum.length; i++) {
			if (roll < cum[i]) return t.colors()[i];
		}
		return t.colors()[t.colors().length - 1];
	}

	/** Kinh nghiệm của một hạt theo màu. */
	public static int expOf(String color, LinhKhiConfig cfg) {
		Integer v = cfg.qiParticles.expByColor.get(color);
		return v == null ? 0 : Math.max(0, v);
	}

	/** Kinh nghiệm kỳ vọng mỗi hạt ở n (vd n=1: 0.8×1 + 0.2×2 = 1.2). Tra sẵn. */
	public static double expectedExpPerParticle(int milestones, LinhKhiConfig cfg) {
		if (milestones < 1) return 0;
		return tables(cfg).expectedExp()[Math.min(LinhKhiConfig.MAX_MILESTONES, milestones)];
	}

	/** Điểm ngẫu nhiên đều trong khối cầu bán kính r (lấy mẫu loại bỏ, trung bình ≈ 1.9 lần thử). */
	public static double[] randomInBall(double r, RandomGenerator random) {
		double x, y, z;
		do {
			x = random.nextDouble() * 2 - 1;
			y = random.nextDouble() * 2 - 1;
			z = random.nextDouble() * 2 - 1;
		} while (x * x + y * y + z * z > 1);
		return new double[] {x * r, y * r, z * r};
	}

	/**
	 * Tia (gốc o, hướng d — không cần chuẩn hóa) cắt quả cầu (tâm c, bán kính r): trả về khoảng cách dọc tia tới điểm
	 * chạm đầu tiên (đơn vị block, &gt;= 0), hoặc -1 nếu không cắt / quá {@code maxDistance}.
	 * Nếu gốc nằm trong quả cầu, trả về 0.
	 */
	public static double raySphere(double ox, double oy, double oz, double dx, double dy, double dz,
			double cx, double cy, double cz, double r, double maxDistance) {
		double len = Math.sqrt(dx * dx + dy * dy + dz * dz);
		if (len == 0) return -1;
		dx /= len;
		dy /= len;
		dz /= len;
		double lx = cx - ox, ly = cy - oy, lz = cz - oz;
		double c = lx * lx + ly * ly + lz * lz - r * r;
		if (c <= 0) return 0; // gốc nằm trong quả cầu
		double b = lx * dx + ly * dy + lz * dz; // hình chiếu tâm lên tia
		if (b < 0) return -1; // quả cầu ở phía sau
		double disc = b * b - c;
		if (disc < 0) return -1;
		double t = b - Math.sqrt(disc);
		return t <= maxDistance ? t : -1;
	}

	/** Giới hạn số sự kiện mỗi giây (cửa sổ theo giây tick). */
	public static final class RateLimiter {
		private final int maxPerSecond;
		private long windowSecond = Long.MIN_VALUE;
		private int count;

		public RateLimiter(int maxPerSecond) {
			this.maxPerSecond = Math.max(1, maxPerSecond);
		}

		/** @return true nếu được phép (và đã tính vào cửa sổ). */
		public boolean tryAcquire(long tick) {
			long second = Math.floorDiv(tick, 20L);
			if (second != windowSecond) {
				windowSecond = second;
				count = 0;
			}
			if (count >= maxPerSecond) return false;
			count++;
			return true;
		}
	}

	/** Bộ tích lũy phần lẻ: 1.5 hạt/giây → xen kẽ 1 và 2 hạt. */
	public static final class Accumulator {
		private double carry;

		/** Thêm {@code expected} hạt kỳ vọng cho giây này, trả về số hạt nguyên cần sinh. */
		public int next(double expected) {
			if (expected <= 0) return 0;
			carry += expected;
			int whole = (int) Math.floor(carry + 1e-9); // bù sai số dấu phẩy động (vd 0.1 × 10)
			carry -= whole;
			return whole;
		}

		public void reset() {
			carry = 0;
		}
	}
}
