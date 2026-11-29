package com.example.glowore.cultivation;

import com.example.glowore.config.LinhKhiConfig;
import java.util.Map;
import java.util.random.RandomGenerator;

/** Logic thuần của hạt khí (không phụ thuộc Minecraft), dễ unit test. */
public final class QiMath {
	private QiMath() {
	}

	/** Bộ tích lũy phần lẻ: 1.5 hạt/giây → xen kẽ 1 và 2 hạt. */
	public static final class Accumulator {
		private double carry;

		/** Thêm {@code expected} hạt kỳ vọng cho giây này, trả về số hạt nguyên cần sinh. */
		public int next(double expected) {
			carry += Math.max(0, expected);
			int whole = (int) Math.floor(carry + 1e-9);
			carry -= whole;
			return whole;
		}
	}

	/** Giới hạn số sự kiện mỗi giây (cửa sổ theo giây tick). */
	public static final class RateLimiter {
		private final int maxPerSecond;
		private long windowSecond = Long.MIN_VALUE;
		private int count;

		public RateLimiter(int maxPerSecond) {
			this.maxPerSecond = maxPerSecond;
		}

		/** @return true nếu được phép (và đã tính vào cửa sổ). */
		public boolean tryAcquire(long tick) {
			long second = Math.floorDiv(tick, 20);
			if (second != windowSecond) {
				windowSecond = second;
				count = 0;
			}
			if (count >= maxPerSecond) return false;
			count++;
			return true;
		}
	}

	/** Số hạt kỳ vọng mỗi giây = spawnPerSecond × (1 + cơ duyên). */
	public static double expectedPerSecond(double fortuneBonus, LinhKhiConfig cfg) {
		return cfg.qiParticles.spawnPerSecond * (1.0 + Math.max(0, fortuneBonus));
	}

	/** Chọn màu theo bảng tỉ lệ của n. Trả về null nếu n không có hạt (bảng trống / tổng 0). */
	public static String pickColor(int milestones, LinhKhiConfig cfg, RandomGenerator random) {
		Map<String, Integer> weights = cfg.qiParticles.colorWeightsByMilestones.get(String.valueOf(milestones));
		if (weights == null) return null;
		int total = 0;
		for (int w : weights.values()) total += Math.max(0, w);
		if (total <= 0) return null;
		int roll = random.nextInt(total);
		for (Map.Entry<String, Integer> e : weights.entrySet()) {
			roll -= Math.max(0, e.getValue());
			if (roll < 0) return e.getKey();
		}
		return null;
	}

	/** Kinh nghiệm của một hạt theo màu. */
	public static int expOf(String color, LinhKhiConfig cfg) {
		Integer v = cfg.qiParticles.expByColor.get(color);
		return v == null ? 0 : Math.max(0, v);
	}

	/** Kinh nghiệm kỳ vọng mỗi hạt ở n (vd n=1: 0.8×1 + 0.2×2 = 1.2). */
	public static double expectedExpPerParticle(int milestones, LinhKhiConfig cfg) {
		Map<String, Integer> weights = cfg.qiParticles.colorWeightsByMilestones.get(String.valueOf(milestones));
		if (weights == null) return 0;
		double total = 0, sum = 0;
		for (Map.Entry<String, Integer> e : weights.entrySet()) {
			total += Math.max(0, e.getValue());
			sum += Math.max(0, e.getValue()) * (double) expOf(e.getKey(), cfg);
		}
		return total <= 0 ? 0 : sum / total;
	}

	/** Điểm ngẫu nhiên đều trong khối cầu bán kính r (lấy mẫu loại bỏ). */
	public static double[] randomInBall(double r, RandomGenerator random) {
		while (true) {
			double x = random.nextDouble() * 2 - 1, y = random.nextDouble() * 2 - 1, z = random.nextDouble() * 2 - 1;
			if (x * x + y * y + z * z <= 1) return new double[] {x * r, y * r, z * r};
		}
	}
}
