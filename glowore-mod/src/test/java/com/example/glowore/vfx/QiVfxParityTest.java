package com.example.glowore.vfx;

import static org.junit.jupiter.api.Assertions.*;

import com.example.glowore.vfx.QiVfxMath.BurstFragment;
import org.junit.jupiter.api.Test;

/**
 * Đối chiếu với bản TypeScript gốc: các hằng số dưới đây được sinh bằng cách CHẠY chính qiSystem.ts
 * (refs/qi-vfx/src/qi/qiSystem.ts) bằng Node, không tính tay.
 */
class QiVfxParityTest {
	private static final double EPS = 1e-9;

	@Test
	void seededRngMatchesTypeScript() {
		double[] expected = {0.02040268573909998, 0.01654784823767841, 0.5431557944975793, 0.6349040560889989, 0.9100295137614012, 0.11246166913770139};
		QiVfxMath.SeededRng rng = new QiVfxMath.SeededRng(12345);
		for (double e : expected) assertEquals(e, rng.next(), EPS);
	}

	private static void assertFragments(long burstId, double[][] expected, int[] indices) {
		BurstFragment[] all = QiVfxMath.createBurstFragments(burstId, 26);
		assertEquals(26, all.length);
		for (int k = 0; k < expected.length; k++) {
			BurstFragment f = all[indices[k]];
			double[] e = expected[k];
			assertEquals(e[0], f.dx(), EPS);
			assertEquals(e[1], f.dy(), EPS);
			assertEquals(e[2], f.dz(), EPS);
			assertEquals(e[3], f.speed(), EPS);
			assertEquals(e[4], f.scale(), EPS);
			assertEquals(e[5] == 1, f.isStar());
		}
	}

	@Test
	void burstFragmentsMatchTypeScript() {
		double[][] id1 = {
			new double[] {-0.28665689768124997, -0.6517099109031403, 0.7022122293455035, 3.2602725355885918, 0.8582594211678951, 1},
			new double[] {-0.966390558834716, 0.07401705380472469, 0.24619253347978162, 1.550119453202933, 0.6684433176182211, 1},
			new double[] {-0.47133451553623584, 0.13688464464905178, -0.8712671051540538, 2.9777181348763406, 0.8365975345019251, 1},
			new double[] {0.9817913474647965, 0.16437305711857308, -0.09522209899363403, 1.4203763770870863, 0.8741279093548655, 1},
			new double[] {0.2959445778949887, 0.8864924909556514, 0.3557356747555706, 4.055327208247036, 0.5797081553842872, 1},
			new double[] {-0.851120698874347, 0.47696542266352393, -0.21931151709622804, 1.4950182880274951, 0.5100092235021293, 0}
		};
		assertFragments(1, id1, new int[] {0, 1, 2, 3, 4, 25});
		double[][] id7 = {
			new double[] {-0.1161026494248004, 0.6403378734772227, -0.759267793724461, 3.901058001536876, 0.6640887742163614, 1},
			new double[] {0.8333412097977887, -0.43450315771573506, -0.3416861630031465, 2.3720641263760625, 0.7556782562984153, 1},
			new double[] {0.05625125816249911, -0.6598605610380264, -0.74927954459048, 3.8749934916384516, 0.9937595810974016, 1},
			new double[] {-0.7977460653262644, -0.4744811998614518, -0.37211396941595815, 3.419147759769112, 0.9201889302348718, 1},
			new double[] {0.6790825795918776, -0.48246123091791404, 0.5532431750650092, 3.8601283368654546, 1.0542377609061078, 1},
			new double[] {-0.8473028666908532, 0.2664176370030626, -0.4594556505160936, 3.6377386846579607, 1.347434673528187, 0}
		};
		assertFragments(7, id7, new int[] {0, 1, 2, 3, 4, 25});
	}

	@Test
	void absorbPathMatchesTypeScript() {
		// {tiến trình, x, y, z} sau mỗi bước dt = 0.05 s (tiến trình += dt × 1.85) — 10 bước đầu của stepParticles.
		// Bước thứ 11 chạm tiến trình 1: bản TS phát "completedBursts" rồi đặt lại hạt về quỹ đạo (không so sánh vị trí).
		double[][] path = {
			new double[] {0.09250000000000001, 2.019070525784459, 1.2501793803114478, 0.5533156395425914},
			new double[] {0.18500000000000003, 1.8550227815557312, 1.3040457658797011, 0.6305418463189059},
			new double[] {0.2775, 1.5556014557199187, 1.356367764783894, 0.5816325181930577},
			new double[] {0.37000000000000005, 1.2989548263228485, 1.4025316601094369, 0.37452214772692105},
			new double[] {0.4625000000000001, 1.2110979126855679, 1.4387849374877881, 0.1519677396486237},
			new double[] {0.555, 1.2327767256597058, 1.4624075971847637, 0.08956961291827875},
			new double[] {0.6475000000000001, 1.1884079337610651, 1.471796885499084, 0.21106463822784927},
			new double[] {0.7400000000000001, 0.9828806622191396, 1.4664583403874258, 0.3670168671344254},
			new double[] {0.8325000000000001, 0.7081531787167015, 1.4469039021779395, 0.40023817001349515},
			new double[] {0.9250000000000002, 0.5435832034171527, 1.4144656332169447, 0.3122547311873713}
		};
		double[] start = {2, 1.2, 0.5};
		double[] hand = {0.55, 1.38, 0.25};
		double[] out = new double[3];
		double progress = 0;
		for (double[] step : path) {
			progress = Math.min(1, progress + 0.05 * QiVfxMath.ABSORB_RATE);
			assertEquals(step[0], progress, EPS);
			QiVfxMath.absorbPosition(start, hand, progress, out);
			assertEquals(step[1], out[0], EPS);
			assertEquals(step[2], out[1], EPS);
			assertEquals(step[3], out[2], EPS);
		}
		// bước thứ 11: hoàn tất đúng như TS (done tại chỉ số 10), vị trí cuối trùng tay
		progress = Math.min(1, progress + 0.05 * QiVfxMath.ABSORB_RATE);
		assertEquals(1.0, progress, 0);
		QiVfxMath.absorbPosition(start, hand, progress, out);
		assertEquals(hand[0], out[0], 1e-6);
		assertEquals(hand[1], out[1], 1e-6);
		assertEquals(hand[2], out[2], 1e-6);
	}

	@Test
	void bobMatchesTypeScriptOrbitHeight() {
		double[] expected = {0.9071922428511546, 1.214069127788307, 1.7824147201228708};
		// computeOrbitPosition(2.0, 1.1, 1.3, 0.12, 0.7, 3.3).y
		assertEquals(expected[1], QiVfxMath.bobY(1.3, 0.12, 0.7, 3.3), EPS);
	}

	@Test
	void tierTableMatchesTypeScript() {
		assertEquals(5, QiTierVisual.ALL.size());
		assertTrue(QiTierVisual.ORANGE.hasHeatDistortion());
		assertTrue(QiTierVisual.BLUE.hasRefraction());
		assertTrue(QiTierVisual.PURPLE.hasStarCore());
		assertFalse(QiTierVisual.WHITE.hasTrail());
		assertEquals(0x7E22CE, QiTierVisual.PURPLE.haloRgb());
		assertEquals(0.088f, QiTierVisual.ORANGE.baseRadius());
		assertSame(QiTierVisual.PURPLE, QiTierVisual.of("violet"));
		assertSame(QiTierVisual.WHITE, QiTierVisual.of("không-biết"));
	}
}
