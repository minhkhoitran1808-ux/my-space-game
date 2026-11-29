package com.example.glowore.client;

import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.particle.SingleQuadParticle;
import net.minecraft.client.renderer.texture.TextureAtlas;
import net.minecraft.client.renderer.texture.TextureAtlasSprite;
import net.minecraft.data.AtlasIds;
import net.minecraft.resources.Identifier;

/**
 * Một quả cầu sáng của hạt khí (Phần 6B).
 *
 * <p><b>Vì sao chọn cách này:</b> mỗi hạt khí là MỘT đối tượng {@code Particle} tự viết, đưa thẳng vào
 * {@code ParticleEngine} của vanilla ({@code Minecraft.particleEngine.add}). Vanilla lo việc vẽ (billboard luôn quay về camera,
 * đúng thứ tự trong suốt, không phải tự đụng vào pipeline vẽ thế giới đang thay đổi mạnh ở 26.x), còn ta chỉ cập nhật
 * vị trí / kích thước / độ trong suốt trong {@link #tick()} — không tạo đối tượng mới mỗi khung hình hay mỗi tick.
 * Particle vanilla có sẵn (dust, end_rod...) không điều khiển được dao động sin và độ mờ, còn tự vẽ bằng
 * {@code LevelRenderEvents} thì phải dựng pipeline/buffer riêng — phức tạp và dễ vỡ khi Minecraft cập nhật.
 * Vì {@code add} không đi qua {@code ClientLevel.addParticle}, hạt vẫn hiện khi người chơi chỉnh "Hạt: Tối thiểu".
 *
 * <p>Ảnh: {@code minecraft:flash} (chấm tròn sáng giữa, mờ dần ra rìa — dạng quả cầu sáng) cho lõi và quầng;
 * {@code minecraft:glow} (ngôi sao 4 cánh) cho tia lấp lánh của hạt cam. Có sẵn trong atlas particle, tô màu bằng {@link #setColor}.
 */
public class QiOrbParticle extends SingleQuadParticle {
	/** Sáng tối đa (block light 15, sky light 15) — hạt tự phát sáng kể cả trong hang tối. */
	private static final int FULL_BRIGHT = 0xF000F0;
	private static final int FADE_TICKS = 10; // 0.5 giây cuối
	private static final double BOB_AMPLITUDE = 0.06;
	private static final double BOB_SPEED = 0.15;

	private final double baseY;
	private final float baseSize;
	private final float baseAlpha;
	private final float phase;
	private final boolean sparkle;

	/**
	 * @param lifetime  tuổi thọ (tick) tính từ lúc client nhận
	 * @param size      kích thước quad (block)
	 * @param alpha     độ đục tối đa (lõi ≈ 1, quầng ≈ 0.3)
	 * @param sparkle   lấp lánh (hạt cam): kích thước và độ sáng nhấp nháy
	 */
	public QiOrbParticle(ClientLevel level, double x, double y, double z, String spriteName, int rgb, float size,
			float alpha, int lifetime, float phase, boolean sparkle) {
		super(level, x, y, z, sprite(spriteName));
		this.baseY = y;
		this.baseSize = size;
		this.baseAlpha = alpha;
		this.phase = phase;
		this.sparkle = sparkle;
		this.quadSize = size;
		this.lifetime = lifetime;
		this.hasPhysics = false;
		this.gravity = 0;
		this.xd = this.yd = this.zd = 0;
		setColor(((rgb >> 16) & 0xFF) / 255f, ((rgb >> 8) & 0xFF) / 255f, (rgb & 0xFF) / 255f);
		setAlpha(alpha);
	}

	private static TextureAtlasSprite sprite(String name) {
		// getAtlasOrThrow nhận ID ATLAS (AtlasIds.PARTICLES), không phải đường dẫn ảnh TextureAtlas.LOCATION_PARTICLES
		// (truyền nhầm → IllegalArgumentException "Invalid atlas id").
		TextureAtlas atlas = Minecraft.getInstance().getAtlasManager().getAtlasOrThrow(AtlasIds.PARTICLES);
		TextureAtlasSprite sprite = atlas.getSprite(Identifier.withDefaultNamespace(name));
		return sprite != null ? sprite : atlas.missingSprite();
	}

	@Override
	public void tick() {
		this.xo = this.x;
		this.yo = this.y;
		this.zo = this.z;
		if (this.age++ >= this.lifetime) {
			remove();
			return;
		}
		// Lơ lửng: dao động sin quanh vị trí server gửi
		this.y = baseY + Math.sin((age + phase) * BOB_SPEED) * BOB_AMPLITUDE;

		float a = baseAlpha;
		float size = baseSize;
		if (sparkle) {
			// Lấp lánh: kích thước "thở" + nhấp nháy độ sáng
			size *= 1.0f + 0.18f * (float) Math.sin((age + phase) * 0.9);
			a *= 0.75f + 0.25f * (float) Math.abs(Math.sin((age + phase) * 1.7));
		}
		int left = lifetime - age;
		if (left < FADE_TICKS) {
			float f = Math.max(0, left) / (float) FADE_TICKS; // mờ dần 0.5 giây cuối
			a *= f;
			size *= 0.6f + 0.4f * f;
		}
		this.quadSize = size;
		setAlpha(a);
	}

	@Override
	protected Layer getLayer() {
		return Layer.TRANSLUCENT;
	}

	@Override
	public int getLightCoords(float partialTick) {
		return FULL_BRIGHT;
	}
}
