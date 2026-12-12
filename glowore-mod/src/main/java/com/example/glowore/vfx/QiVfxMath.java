package com.example.glowore.vfx;

/**
 * Toán thuần của hiệu ứng: RNG, đường thu hấp, mảnh nổ, dải hào quang. Mỗi hàm ghi rõ hàm gốc trong refs/qi-vfx.
 */
public final class QiVfxMath {
	private QiVfxMath() {
	}

	// ------------------------------------------------------------------ RNG (qiSystem.ts: createSeededRng)

	/** LCG của bản TS: {@code state = (state × 1664525 + 1013904223) >>> 0; return state / 2^32}. */
	public static final class SeededRng {
		private long state;

		public SeededRng(long seed) {
			this.state = seed & 0xFFFFFFFFL;
		}

		public double next() {
			state = (state * 1664525L + 1013904223L) & 0xFFFFFFFFL;
			return state / 4294967296.0;
		}
	}

	// ------------------------------------------------------------------ thu hấp (qiSystem.ts: stepParticles, nhánh 'absorbing')

	/** Tốc độ tiến trình thu hấp mỗi giây (p.absorbProgress += dt × 1.85). */
	public static final double ABSORB_RATE = 1.85;

	/** Độ co lại của quả cầu khi bay (1 − progress × 0.35). */
	public static double absorbShrink(double progress) {
		return 1.0 - progress * 0.35;
	}

	/**
	 * Vị trí trên đường cong xoắn ốc từ {@code start} tới {@code hand}: ease = t²(3−2t), vòng xoắn bán kính sin(tπ)·0.28
	 * (cos/sin của 9t), nhô lên sin(tπ)·0.16.
	 */
	public static void absorbPosition(double[] start, double[] hand, double t, double[] out) {
		double ease = t * t * (3 - 2 * t);
		double spiral = Math.sin(t * Math.PI) * 0.28;
		out[0] = start[0] + (hand[0] - start[0]) * ease + Math.cos(t * 9) * spiral;
		out[1] = start[1] + (hand[1] - start[1]) * ease + Math.sin(t * Math.PI) * 0.16;
		out[2] = start[2] + (hand[2] - start[2]) * ease + Math.sin(t * 9) * spiral;
	}

	/** Dao động lên xuống khi lơ lửng (computeOrbitPosition, thành phần y): baseY + sin(time × 1.45 + bobPhase) × bobAmp. */
	public static double bobY(double baseY, double bobAmp, double bobPhase, double timeSeconds) {
		return baseY + Math.sin(timeSeconds * 1.45 + bobPhase) * bobAmp;
	}

	// ------------------------------------------------------------------ mảnh nổ (qiSystem.ts: createBurstFragments, QiViewport.tsx)

	public static final double BURST_DURATION = 0.85;
	public static final int BURST_FRAGMENTS = 26;
	public static final int BURST_STAR_FRAGMENTS = 6;

	public record BurstFragment(double dx, double dy, double dz, double speed, double scale, boolean isStar) {
	}

	/** createBurstFragments: RNG theo {@code burstId × 7919 + 17}; hướng lấy mẫu trên cầu rồi nén trục y (×0.85 + 0.15). */
	public static BurstFragment[] createBurstFragments(long burstId, int count) {
		SeededRng rand = new SeededRng(burstId * 7919L + 17L);
		BurstFragment[] out = new BurstFragment[count];
		for (int i = 0; i < count; i++) {
			double theta = rand.next() * Math.PI * 2;
			double phi = Math.acos(2 * rand.next() - 1);
			double dx = Math.sin(phi) * Math.cos(theta);
			double dy = Math.cos(phi) * 0.85 + 0.15;
			double dz = Math.sin(phi) * Math.sin(theta);
			double len = Math.sqrt(dx * dx + dy * dy + dz * dz);
			if (len == 0) len = 1;
			double speed = 1.4 + rand.next() * 2.8;
			double scale = 0.45 + rand.next() * 0.95;
			out[i] = new BurstFragment(dx / len, dy / len, dz / len, speed, scale, i < BURST_STAR_FRAGMENTS);
		}
		return out;
	}

	/** easeOut = 1 − (1 − n)³ (QiViewport.tsx). */
	public static double easeOut(double n) {
		double k = 1 - n;
		return 1 - k * k * k;
	}

	/** Khoảng bay của mảnh: speed × easeOut × 0.72. */
	public static double fragmentDistance(double speed, double n) {
		return speed * easeOut(n) * 0.72;
	}

	/** Mảnh rơi nhẹ theo thời gian: n² × 0.25. */
	public static double fragmentDrop(double n) {
		return n * n * 0.25;
	}

	/** Kích thước mảnh: scale × (1 − n) × (sao ? 1.45 : 0.85). */
	public static double fragmentScale(BurstFragment f, double n) {
		return f.scale() * (1 - n) * (f.isStar() ? 1.45 : 0.85);
	}

	/** Tỉ lệ vòng sốc: 0.35 + easeOut × 4.8; độ đục (1 − n) × 0.72. */
	public static double ringScale(double n) {
		return 0.35 + easeOut(n) * 4.8;
	}

	public static double ringOpacity(double n) {
		return (1 - n) * 0.72;
	}

	/** Tia sao trung tâm: chỉ hiện khi n &lt; 0.55; kích thước 1.45 × (1 − n/0.55), độ đục 1 − n/0.55. */
	public static double flashScale(double n) {
		return n < 0.55 ? Math.max(0.01, 1.45 * (1 - n / 0.55)) : 0;
	}

	public static double flashOpacity(double n) {
		return Math.max(0, 1 - n / 0.55);
	}

	// ------------------------------------------------------------------ cosmetic của từng hạt (qiSystem.ts: createInitialParticles)

	public enum SizeClass {
		SMALL, MEDIUM, LARGE
	}

	/** Thông số hiển thị cố định theo id hạt (server không gửi các số này). */
	public record OrbLook(SizeClass sizeClass, double scaleMultiplier, double phaseOffset, double bobPhase, double bobAmp) {
	}

	/** Chọn lớp kích thước theo phẩm chất như bản TS (trắng nhỏ, hiếm lớn), rồi hệ số kích thước và pha dao động. */
	public static OrbLook orbLook(int particleId, String tierId) {
		SeededRng rand = new SeededRng(particleId * 2654435761L + 12345L);
		SizeClass sc;
		if ("white".equals(tierId)) {
			sc = rand.next() < 0.7 ? SizeClass.SMALL : SizeClass.MEDIUM;
		} else if ("green".equals(tierId) || "blue".equals(tierId)) {
			sc = rand.next() < 0.25 ? SizeClass.SMALL : rand.next() < 0.8 ? SizeClass.MEDIUM : SizeClass.LARGE;
		} else {
			sc = rand.next() < 0.35 ? SizeClass.MEDIUM : SizeClass.LARGE;
		}
		double mult = switch (sc) {
			case SMALL -> 0.55 + rand.next() * 0.22;
			case MEDIUM -> 0.92 + rand.next() * 0.28;
			case LARGE -> 1.38 + rand.next() * 0.36;
		};
		double phaseOffset = rand.next() * Math.PI * 2;
		double bobPhase = rand.next() * Math.PI * 2;
		double bobAmp = 0.08 + rand.next() * 0.18;
		return new OrbLook(sc, mult, phaseOffset, bobPhase, bobAmp);
	}

	// ------------------------------------------------------------------ dải hào quang (buildCultivatorScene.ts, qiMaterials.ts: createAuraRibbonMaterial)

	/** Một đường xoắn của hào quang (helixConfigs). Màu 0xRRGGBB. */
	public record AuraHelix(double radius, double yStart, double yEnd, double turns, double tubeR, int colorA, int colorB,
			double speed, double opacity) {
	}

	public static final AuraHelix[] AURA_HELIXES = {
			new AuraHelix(0.62, 0.25, 1.65, 1.75, 0.032, 0x38BDF8, 0xC084FC, 0.28, 0.55),
			new AuraHelix(0.84, 0.15, 1.95, 1.35, 0.024, 0x34D399, 0xFBBF24, 0.21, 0.42),
			new AuraHelix(0.48, 0.45, 1.45, 2.10, 0.018, 0xE0F2FE, 0x60A5FA, 0.36, 0.50),
	};

	/** Điểm trên đường xoắn tại u ∈ [0,1] (trước khi quay nhóm quanh trục y): bán kính R × (0.85 + 0.25 sin(uπ)). */
	public static void helixPoint(AuraHelix h, double u, double[] out) {
		double a = u * Math.PI * 2 * h.turns();
		double r = h.radius() * (0.85 + 0.25 * Math.sin(u * Math.PI));
		out[0] = Math.cos(a) * r;
		out[1] = h.yStart() + (h.yEnd() - h.yStart()) * u;
		out[2] = Math.sin(a) * r;
	}

	/** GLSL smoothstep. */
	public static double smoothstep(double e0, double e1, double x) {
		double t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
		return t * t * (3 - 2 * t);
	}

	/** Dải sáng chạy dọc ruy-băng: flow = fract(u×2 − t×speed); band = smoothstep(0,.28,flow) × (1 − smoothstep(.58,1,flow)). */
	public static double ribbonBand(double u, double timeSeconds, double speed) {
		double x = u * 2.0 - timeSeconds * speed;
		double flow = x - Math.floor(x);
		return smoothstep(0.0, 0.28, flow) * (1.0 - smoothstep(0.58, 1.0, flow));
	}

	/** Mờ ở hai đầu: sin(uπ). */
	public static double ribbonEndFade(double u) {
		return Math.sin(u * Math.PI);
	}

	/** Hệ số trộn màu A→B: 0.5 + 0.5 sin(u×2π − t×1.6). */
	public static double ribbonColorMix(double u, double timeSeconds) {
		return 0.5 + 0.5 * Math.sin(u * Math.PI * 2 - timeSeconds * 1.6);
	}

	// ------------------------------------------------------------------ làm mờ màn hình (Phần 6D)

	/**
	 * Tiến {@code current} về {@code target} sao cho đi hết 0 → 1 mất {@code fullSeconds} giây (20 tick/giây).
	 * Gọi mỗi tick client; không vượt quá đích.
	 */
	public static float fadeStep(float current, float target, double fullSeconds) {
		float step = (float) (1.0 / (Math.max(0.05, fullSeconds) * 20.0));
		if (current < target) return Math.min(target, current + step);
		return Math.max(target, current - step);
	}

	/** Làm mượt tiến trình mờ dần (smoothstep) để lớp tối không "bật" đột ngột. */
	public static float fadeEase(float t) {
		float x = Math.max(0f, Math.min(1f, t));
		return x * x * (3 - 2 * x);
	}

	/**
	 * Độ đục của lớp rìa tại vị trí {@code t} ∈ [0,1] tính từ mép vào trong (0 = sát mép, 1 = hết dải): giảm theo bình phương
	 * từ {@code edgeAlpha} về 0, để rìa tối mềm dần về tâm quang.
	 */
	public static double vignetteAlpha(double t, double edgeAlpha) {
		double k = 1.0 - Math.max(0.0, Math.min(1.0, t));
		return edgeAlpha * k * k;
	}
}
