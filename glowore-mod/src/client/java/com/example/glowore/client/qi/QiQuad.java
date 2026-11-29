package com.example.glowore.client.qi;

import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.particle.SingleQuadParticle;
import net.minecraft.client.renderer.texture.TextureAtlasSprite;

/**
 * Một tấm quad billboard do {@link QiOrb} / {@link QiBurst} / {@link QiAura} điều khiển từng tick (vị trí, kích thước, độ đục,
 * màu, góc xoay). Tự không di chuyển; engine particle của game lo việc vẽ (luôn quay về camera, nội suy theo partial tick).
 * Mỗi hạt dùng một số quad cố định suốt đời — không tạo đối tượng mới mỗi khung hình hay mỗi tick.
 */
public final class QiQuad extends SingleQuadParticle {
	/** Sáng tối đa (block light 15, sky light 15): tự phát sáng kể cả trong hang tối. */
	private static final int FULL_BRIGHT = 0xF000F0;
	/** An toàn: nếu chủ quên gỡ thì tự hết sau 60 giây. */
	private static final int SAFETY_LIFETIME = 1200;

	private boolean placed;

	public QiQuad(ClientLevel level, double x, double y, double z, TextureAtlasSprite sprite) {
		super(level, x, y, z, sprite);
		this.lifetime = SAFETY_LIFETIME;
		this.hasPhysics = false;
		this.gravity = 0;
		this.xd = this.yd = this.zd = 0;
		this.quadSize = 0.01f;
		style(0.01f, 0f, 0, 0f); // ẩn cho tới khi chủ đặt kiểu
	}

	@Override
	public void tick() {
		if (this.age++ >= this.lifetime) remove();
	}

	@Override
	protected Layer getLayer() {
		return QiRenderLayers.additive();
	}

	@Override
	public int getLightCoords(float partialTick) {
		return FULL_BRIGHT;
	}

	/** Dời tới vị trí mới; lần đầu đặt thẳng (không nội suy từ vị trí khởi tạo). */
	public void moveTo(double nx, double ny, double nz) {
		if (placed) {
			this.xo = this.x;
			this.yo = this.y;
			this.zo = this.z;
		} else {
			this.xo = nx;
			this.yo = ny;
			this.zo = nz;
			placed = true;
		}
		setPos(nx, ny, nz);
	}

	/**
	 * @param half       nửa kích thước quad (block)
	 * @param alpha      cường độ 0..1 (độ đục)
	 * @param rgb        màu 0xRRGGBB
	 * @param brightness nhân vào màu (≥1 làm sáng hơn, bị kẹp 1.0 ở từng kênh)
	 *
	 * <p>Cộng sáng: shader particle bỏ điểm ảnh có alpha &lt; 0.1 nên KHÔNG dùng alpha để mờ — giữ alpha = 1 và nhân cường độ vào
	 * màu (đóng góp cộng sáng = màu × alpha, nên hai cách tương đương nhưng cách này không "giật" khi dưới 0.1).
	 */
	public void style(float half, float alpha, int rgb, float brightness) {
		this.quadSize = Math.max(0.001f, half);
		float a = Math.max(0f, Math.min(1f, alpha));
		float k = QiRenderLayers.isAdditive() ? brightness * a : brightness;
		setAlpha(QiRenderLayers.isAdditive() ? 1f : a);
		setColor(Math.min(1f, ((rgb >> 16) & 0xFF) / 255f * k),
				Math.min(1f, ((rgb >> 8) & 0xFF) / 255f * k),
				Math.min(1f, (rgb & 0xFF) / 255f * k));
	}

	/** Góc xoay (radian), nội suy giữa các tick. */
	public void roll(float radians) {
		this.oRoll = this.roll;
		this.roll = radians;
	}

	public void hide() {
		style(this.quadSize, 0f, 0, 0f);
	}
}
