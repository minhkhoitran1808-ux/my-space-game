package com.example.glowore.cultivation;

import com.example.glowore.config.LinhKhiConfig;
import com.example.glowore.core.PlayerCultivation;

/** Tính toán tu luyện thuần (không phụ thuộc Minecraft), dễ unit test. */
public final class CultivationMath {
	private CultivationMath() {
	}

	/** Kết quả cộng kinh nghiệm. */
	public record Result(PlayerCultivation state, int stepsGained) {
	}

	/** extraHp tối đa được phép với n mốc (trần tim − tim gốc). */
	public static int maxExtraAt(int milestones, LinhKhiConfig cfg) {
		return Math.max(0, Math.min(cfg.maxExtraHp(), cfg.capHp(milestones) - cfg.baseHp()));
	}

	/** HP cộng thêm thực tế áp lên người chơi (extraHp bị kẹp bởi trần hiện tại). */
	public static int effectiveBonus(int extraHp, int milestones, LinhKhiConfig cfg) {
		return Math.max(0, Math.min(extraHp, maxExtraAt(milestones, cfg)));
	}

	/** Đã chạm trần tim của n mốc hiện tại. */
	public static boolean atCap(int extraHp, int milestones, LinhKhiConfig cfg) {
		return extraHp >= maxExtraAt(milestones, cfg);
	}

	/** Kinh nghiệm cần cho bước kế tiếp; -1 nếu đã tối đa tuyệt đối. */
	public static int expForNextStep(int extraHp, LinhKhiConfig cfg) {
		return cfg.expForNextStep(cfg.baseHp() + extraHp);
	}

	/**
	 * Cộng kinh nghiệm và đột phá liên tục khi đủ. Kinh nghiệm của mỗi bước tính theo đoạn tim hiện tại.
	 * Khi chạm trần: kinh nghiệm giữ tối đa bằng mức cần cho bước tiếp (thanh đầy, chờ mốc mới).
	 * Khi đạt 200 tim: kinh nghiệm về 0.
	 */
	public static Result addExp(PlayerCultivation c, int amount, int milestones, LinhKhiConfig cfg) {
		int extra = c.extraHp();
		long exp = (long) c.exp() + Math.max(0, amount);
		int maxExtra = maxExtraAt(milestones, cfg);
		int step = Math.max(1, cfg.hearts.hpPerStep);
		int steps = 0;
		while (true) {
			int need = expForNextStep(extra, cfg);
			if (need <= 0) {
				exp = 0;
				break;
			}
			if (extra >= maxExtra) {
				exp = Math.min(exp, need);
				break;
			}
			if (exp < need) break;
			exp -= need;
			extra = Math.min(extra + step, maxExtra);
			steps++;
		}
		return new Result(new PlayerCultivation(extra, (int) exp, c.lossPercent()), steps);
	}
}
