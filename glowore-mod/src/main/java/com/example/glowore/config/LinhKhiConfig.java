package com.example.glowore.config;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonParseException;
import java.io.IOException;
import java.io.Reader;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import net.fabricmc.loader.api.FabricLoader;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Cấu hình Linh Khí, đọc/ghi ở {@code config/glowore.json}.
 *
 * <p>Mọi hằng số gameplay trong CONTEXT.md nằm ở đây — code gameplay KHÔNG được hardcode số.
 * Quy ước: mảng có chỉ số theo n (số mốc đã đạt, 0..4) luôn có đúng 5 phần tử.
 * Đơn vị máu nội bộ là HP (1 tim = 2 HP); trong file config, trần/đoạn tim ghi theo TIM cho dễ đọc.
 *
 * <p>Khi đọc: trường thiếu sẽ lấy mặc định, sau đó file được ghi lại để bổ sung trường mới.
 * File hỏng (JSON sai) được đổi tên thành {@code glowore.json.broken} và tạo lại file mặc định.
 */
public final class LinhKhiConfig {
	private static final Logger LOGGER = LoggerFactory.getLogger("glowore");
	private static final Gson GSON = new GsonBuilder().setPrettyPrinting().disableHtmlEscaping().create();
	public static final String FILE_NAME = "glowore.json";
	/** Số mốc linh khí tối đa (n chạy 0..MAX_MILESTONES). */
	public static final int MAX_MILESTONES = 4;

	private static LinhKhiConfig instance = new LinhKhiConfig();

	// ------------------------------------------------------------------ dữ liệu

	public String _ghiChu = "Cấu hình mod Linh Khí. Mảng 5 phần tử = giá trị theo số mốc n = 0..4. "
			+ "Máu ghi theo tim (1 tim = 2 HP). Xoá file để tạo lại mặc định.";
	public int configVersion = 1;

	public Milestones milestones = new Milestones();
	public Hearts hearts = new Hearts();
	public QiParticles qiParticles = new QiParticles();
	public Monsters monsters = new Monsters();
	public Reincarnation reincarnation = new Reincarnation();
	public Fortune fortune = new Fortune();

	/** Mốc linh khí (lưu theo thế giới). */
	public static final class Milestones {
		/** Mốc 2: số Wither phải giết ... */
		public int witherKillCount = 3;
		/** ... trong khoảng thời gian này (giây). */
		public int witherKillWindowSeconds = 10;
		/** Boss mốc phải do người chơi (hoặc thú nuôi của họ) giết mới tính. */
		public boolean requirePlayerKill = true;
	}

	/** Tim và kinh nghiệm tu luyện. */
	public static final class Hearts {
		/** Số HP cho 1 tim. */
		public int hpPerHeart = 2;
		/** HP nhận được mỗi bước tu luyện (1 HP = 0.5 tim). */
		public int hpPerStep = 1;
		/** Trần tim theo n = 0..4. Phần tử n=0 cũng là số tim gốc của Minecraft. */
		public int[] capHeartsByMilestones = {10, 20, 50, 80, 200};
		/** Kinh nghiệm cho mỗi bước, theo đoạn tim hiện tại [fromHearts, toHearts). */
		public List<ExpTier> expPerStepTiers = new ArrayList<>(List.of(
				new ExpTier(10, 20, 108),
				new ExpTier(20, 50, 110),
				new ExpTier(50, 80, 168),
				new ExpTier(80, 200, 70)));
	}

	public static final class ExpTier {
		public int fromHearts;
		public int toHearts;
		public int exp;

		public ExpTier() {
		}

		public ExpTier(int fromHearts, int toHearts, int exp) {
			this.fromHearts = fromHearts;
			this.toHearts = toHearts;
			this.exp = exp;
		}
	}

	/** Hạt khí. */
	public static final class QiParticles {
		/** Hạt khí chỉ xuất hiện khi n >= giá trị này. */
		public int minMilestones = 1;
		/** Số hạt mỗi giây (trước khi nhân cơ duyên). */
		public double spawnPerSecond = 1.0;
		/** Thời gian sống của một hạt (giây). */
		public double lifetimeSeconds = 3.0;
		/** Kinh nghiệm bị trừ khi bấm trượt (0 = không trừ). */
		public int missPenaltyExp = 0;
		/** Hạt sinh ở vị trí ngẫu nhiên trong khối cầu bán kính này quanh người chơi (block). */
		public double spawnRadius = 2.5;
		/** Chống spam: số gói "bấm hạt" tối đa mỗi giây mỗi người; vượt quá thì bỏ qua. */
		public int maxClicksPerSecond = 20;
		/** Lớp tối (vignette) khi tu luyện: độ đục tối đa ở RÌA màn hình, 0..1 (0 = tắt lớp tối). Tâm màn hình luôn quang hơn. */
		public double dimEdgeAlpha = 0.55;
		/** Lớp tối: độ đục phủ đều toàn màn hình, 0..1. */
		public double dimBaseAlpha = 0.12;
		/** Lớp tối: thời gian tăng dần khi bật / giảm dần khi tắt (giây). */
		public double dimFadeSeconds = 0.5;
		/** Khi tu luyện ẩn các phần HUD thừa (thanh đồ, giáp, đói, kinh nghiệm vanilla...), giữ thanh máu, tâm ngắm và thanh tiến độ. */
		public boolean hideExtraHud = true;
		/** Âm nền nhẹ khi tu luyện (âm thanh vanilla, không thêm file): âm lượng 0..1, 0 = tắt. */
		public double ambientSoundVolume = 0.25;
		/** Bấm hạt (client): tia từ mắt dài bấy nhiêu block. */
		public double clickRange = 6.0;
		/** Bấm hạt (client): bán kính quả cầu va chạm của mỗi hạt (block). */
		public double clickRadius = 0.4;
		/** Bấm hạt (client): tối đa số lần bấm mỗi giây phía client. */
		public int clientMaxClicksPerSecond = 10;
		/** Ghi log từng lần bấm hạt hợp lệ ở server (màu, +KN) — để kiểm chứng; mặc định tắt. */
		public boolean debugLogClicks = false;
		/** Lệnh debug /linhkhi auto-click: bấm mỗi hạt sau bao nhiêu tick kể từ lúc sinh. */
		public int debugAutoClickDelayTicks = 10;
		/** Ghi log tốc độ tu luyện (exp/giây trung bình) mỗi bấy nhiêu giây khi đang tu luyện (0 = chỉ lúc dừng). */
		public int rateLogIntervalSeconds = 60;
		/** Kinh nghiệm theo màu. Thứ tự màu dùng chung cho bảng tỉ lệ bên dưới. */
		public Map<String, Integer> expByColor = orderedMap(
				"white", 1, "green", 2, "blue", 3, "purple", 5, "orange", 8);
		/** Tỉ lệ màu (%) theo n, khoá "0".."4". n=0 không có hạt nên để trống. */
		public Map<String, Map<String, Integer>> colorWeightsByMilestones = new LinkedHashMap<>();

		public QiParticles() {
			colorWeightsByMilestones.put("1", orderedMap("white", 80, "green", 20, "blue", 0, "purple", 0, "orange", 0));
			colorWeightsByMilestones.put("2", orderedMap("white", 50, "green", 35, "blue", 15, "purple", 0, "orange", 0));
			colorWeightsByMilestones.put("3", orderedMap("white", 30, "green", 30, "blue", 25, "purple", 15, "orange", 0));
			colorWeightsByMilestones.put("4", orderedMap("white", 20, "green", 30, "blue", 25, "purple", 15, "orange", 10));
		}
	}

	/** Quái phụ và boss mốc. */
	public static final class Monsters {
		/** Quái phụ được tăng sức mạnh khi n >= giá trị này. */
		public int minorMinMilestones = 1;
		/** Hệ số máu quái phụ (mọi quái thù địch trừ boss mốc; gồm Elder Guardian, Raid captain). */
		public double minorHealthMultiplier = 1.5;
		/** Hệ số sát thương quái phụ. */
		public double minorDamageMultiplier = 1.5;
		/** ID entity của boss mốc (không tính là quái phụ). */
		public List<String> bossEntityIds = new ArrayList<>(List.of(
				"minecraft:ender_dragon",
				"minecraft:wither",
				"minecraft:warden",
				"glowore:dai_nguc_ho_ve"));
		/** Hệ số boss theo n lúc boss xuất hiện, n = 0..4. */
		public double[] bossMultiplierByMilestones = {1.0, 1.4, 2.0, 2.5, 2.5};
		/** Hệ số boss tối đa. */
		public double bossMultiplierMax = 2.5;
	}

	/** Vạn Kiếp Luân Hồi (tên tạm). */
	public static final class Reincarnation {
		/** Các mức mất tu vi (%) người chơi chọn khi mới vào thế giới (áp dụng cho extraHp và exp). */
		public int[] lossPercentOptions = {50, 75, 100};
		/** Số món đồ được giữ khi chết. */
		public int keptItemsOnDeath = 1;
		/** Món đồ giữ lại có giữ enchant không. */
		public boolean keepEnchantments = true;
	}

	/** Cơ duyên (tăng số hạt khí mỗi giây). */
	public static final class Fortune {
		/** Bán kính tìm quặng tự nhiên (block). */
		public int radiusBlocks = 6;
		/** Thưởng cho mỗi quặng (0.25 = +25%). */
		public double bonusPerOre = 0.25;
		/** Số quặng tối đa được tính. */
		public int maxOres = 4;
		/** Block được tính là quặng cơ duyên (chỉ khi sinh tự nhiên). */
		public List<String> oreBlockIds = new ArrayList<>(List.of(
				"minecraft:gold_ore",
				"minecraft:deepslate_gold_ore",
				"minecraft:diamond_ore",
				"minecraft:deepslate_diamond_ore",
				"minecraft:amethyst_cluster"));
		/** Mỗi quặng chịu bao nhiêu giây tu luyện (cộng dồn) trước khi biến mất. */
		public int oreLifetimeSeconds = 300;
		/** Thưởng cố định khi ở trong hang thạch anh tím (0.5 = +50%). */
		public double amethystGeodeBonus = 0.5;
		/** Tổng thưởng cơ duyên tối đa (1.0 = +100%). */
		public double maxTotalBonus = 1.0;
		/** Cụm thạch anh tím mọc lại phải chờ bao lâu mới dùng được (giây). */
		public int amethystRegrowCooldownSeconds = 1800;
	}

	// ------------------------------------------------------------------ tra cứu

	public static LinhKhiConfig get() {
		return instance;
	}

	/** Trần HP theo số mốc n (kẹp vào 0..4). */
	public int capHp(int milestones) {
		return hearts.capHeartsByMilestones[clampN(milestones)] * hearts.hpPerHeart;
	}

	/** HP gốc (n = 0). */
	public int baseHp() {
		return capHp(0);
	}

	/** extraHp tối đa có thể tu luyện (trần n=4 trừ HP gốc). */
	public int maxExtraHp() {
		return capHp(MAX_MILESTONES) - baseHp();
	}

	/** Kinh nghiệm cần cho bước tiếp theo khi người chơi đang có {@code currentHp} HP; -1 nếu ngoài mọi đoạn. */
	public int expForNextStep(int currentHp) {
		for (ExpTier tier : hearts.expPerStepTiers) {
			if (currentHp >= tier.fromHearts * hearts.hpPerHeart && currentHp < tier.toHearts * hearts.hpPerHeart) {
				return tier.exp;
			}
		}
		return -1;
	}

	/** Hệ số boss theo n, đã giới hạn bởi {@link Monsters#bossMultiplierMax}. */
	public double bossMultiplier(int milestones) {
		return Math.min(monsters.bossMultiplierByMilestones[clampN(milestones)], monsters.bossMultiplierMax);
	}

	private static int clampN(int n) {
		return Math.max(0, Math.min(MAX_MILESTONES, n));
	}

	// ------------------------------------------------------------------ đọc / ghi

	public static Path defaultPath() {
		return FabricLoader.getInstance().getConfigDir().resolve(FILE_NAME);
	}

	/** Đọc config từ thư mục config của Fabric. */
	public static LinhKhiConfig load() {
		instance = load(defaultPath());
		return instance;
	}

	/** Đọc config từ {@code path}; tạo file mặc định nếu chưa có. Không bao giờ ném lỗi. */
	public static LinhKhiConfig load(Path path) {
		LinhKhiConfig config = null;
		if (Files.exists(path)) {
			try (Reader reader = Files.newBufferedReader(path, StandardCharsets.UTF_8)) {
				config = GSON.fromJson(reader, LinhKhiConfig.class);
			} catch (IOException | JsonParseException e) {
				LOGGER.error("Lỗi đọc {}: {}. Đổi tên thành {}.broken và dùng mặc định.", path, e.getMessage(), FILE_NAME);
				try {
					Files.move(path, path.resolveSibling(FILE_NAME + ".broken"), StandardCopyOption.REPLACE_EXISTING);
				} catch (IOException moveError) {
					LOGGER.error("Không đổi tên được file config hỏng", moveError);
				}
			}
		}
		if (config == null) {
			config = new LinhKhiConfig();
			LOGGER.info("Tạo file cấu hình mặc định: {}", path);
		}
		config.validate();
		config.save(path); // ghi lại để bổ sung các trường mới
		return config;
	}

	public void save(Path path) {
		try {
			Files.createDirectories(path.getParent());
			try (Writer writer = Files.newBufferedWriter(path, StandardCharsets.UTF_8)) {
				GSON.toJson(this, writer);
			}
		} catch (IOException e) {
			LOGGER.error("Không ghi được {}", path, e);
		}
	}

	/** Sửa các giá trị sai cấu trúc (mảng sai độ dài, null) về mặc định và cảnh báo. */
	void validate() {
		LinhKhiConfig d = new LinhKhiConfig();
		if (milestones == null) milestones = d.milestones;
		if (hearts == null) hearts = d.hearts;
		if (qiParticles == null) qiParticles = d.qiParticles;
		if (monsters == null) monsters = d.monsters;
		if (reincarnation == null) reincarnation = d.reincarnation;
		if (fortune == null) fortune = d.fortune;

		if (hearts.capHeartsByMilestones == null || hearts.capHeartsByMilestones.length != MAX_MILESTONES + 1) {
			warn("hearts.capHeartsByMilestones");
			hearts.capHeartsByMilestones = d.hearts.capHeartsByMilestones;
		}
		if (hearts.hpPerHeart <= 0) {
			warn("hearts.hpPerHeart");
			hearts.hpPerHeart = d.hearts.hpPerHeart;
		}
		if (hearts.expPerStepTiers == null || hearts.expPerStepTiers.isEmpty()) {
			warn("hearts.expPerStepTiers");
			hearts.expPerStepTiers = d.hearts.expPerStepTiers;
		}
		if (monsters.bossMultiplierByMilestones == null
				|| monsters.bossMultiplierByMilestones.length != MAX_MILESTONES + 1) {
			warn("monsters.bossMultiplierByMilestones");
			monsters.bossMultiplierByMilestones = d.monsters.bossMultiplierByMilestones;
		}
		if (monsters.bossEntityIds == null) monsters.bossEntityIds = d.monsters.bossEntityIds;
		if (qiParticles.expByColor == null || qiParticles.expByColor.isEmpty()) {
			warn("qiParticles.expByColor");
			qiParticles.expByColor = d.qiParticles.expByColor;
		}
		if (qiParticles.colorWeightsByMilestones == null) {
			warn("qiParticles.colorWeightsByMilestones");
			qiParticles.colorWeightsByMilestones = d.qiParticles.colorWeightsByMilestones;
		}
		if (reincarnation.lossPercentOptions == null || reincarnation.lossPercentOptions.length == 0) {
			warn("reincarnation.lossPercentOptions");
			reincarnation.lossPercentOptions = d.reincarnation.lossPercentOptions;
		}
		if (fortune.oreBlockIds == null) fortune.oreBlockIds = d.fortune.oreBlockIds;
	}

	private static void warn(String field) {
		LOGGER.warn("Config: giá trị '{}' không hợp lệ, dùng mặc định.", field);
	}

	private static <V> Map<String, V> orderedMap(Object... kv) {
		Map<String, V> map = new LinkedHashMap<>();
		for (int i = 0; i < kv.length; i += 2) {
			@SuppressWarnings("unchecked")
			V value = (V) kv[i + 1];
			map.put((String) kv[i], value);
		}
		return map;
	}
}
