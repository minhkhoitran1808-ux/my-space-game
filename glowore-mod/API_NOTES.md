# API_NOTES — tên API thật trong Minecraft 26.3 + Fabric API 0.167.0+26.3

Mọi tên dưới đây đã tra bằng `javap` trên jar thật trong gradle cache
(`minecraft-clientonly-deobf-26.3.jar`, `minecraft-common-deobf-26.3.jar`, các module `fabric-*-v*.jar`).
26.x không còn obfuscate → dùng thẳng tên Mojang, không có Yarn.

## Phím (KeyMapping)
| Việc | API |
|---|---|
| Tạo phím | `new net.minecraft.client.KeyMapping(String nameKey, int keyCode, KeyMapping.Category)` |
| Mã phím | `com.mojang.blaze3d.platform.InputConstants.KEY_G`, `KEY_H`, `KEY_K` (không dùng được `org.lwjgl.glfw.GLFW` — không có trên classpath biên dịch) |
| Nhóm phím | `KeyMapping.Category.register(Identifier)` → tên hiển thị lấy từ lang `key.category.<namespace>.<path>` |
| Đăng ký | `net.fabricmc.fabric.api.client.keymapping.v1.KeyMappingHelper.registerKeyMapping(KeyMapping)` (module `fabric-key-mapping-api-v1`; module cũ `fabric-key-binding-api-v1` vẫn còn nhưng không dùng) |
| Đọc lần bấm | `KeyMapping.consumeClick()` trong `ClientTickEvents.END_CLIENT_TICK` |
| Tên phím đang gán | `KeyMapping.getTranslatedKeyMessage()` |
| Phím vanilla | `Minecraft.options.keyAttack / keyUse / keyUp / keyDown / keyLeft / keyRight / keyJump` (field `public final KeyMapping`) |

## HUD (vẽ lên màn hình trong game)
| Việc | API |
|---|---|
| Đăng ký phần tử HUD | `net.fabricmc.fabric.api.client.rendering.v1.hud.HudElementRegistry.attachElementBefore(Identifier vanillaId, Identifier id, HudElement)` (cũng có `addFirst`, `addLast`, `attachElementAfter`, `replaceElement`, `removeElement`) |
| Giao diện phần tử | `HudElement#extractRenderState(GuiGraphicsExtractor, DeltaTracker)` |
| Id phần tử vanilla | `VanillaHudElements.HOTBAR, HEALTH_BAR, ARMOR_BAR, FOOD_BAR, EXPERIENCE_LEVEL, CHAT, OVERLAY_MESSAGE, ...` |
| Kích thước GUI | `GuiGraphicsExtractor#guiWidth()`, `guiHeight()` |
| Vẽ | `GuiGraphicsExtractor#fill(x1,y1,x2,y2,argb)`, `fillGradient(...)`, `outline(x,y,w,h,argb)`, `text(Font, Component, x, y, argb[, shadow])`, `centeredText(...)`, `pose()` → `org.joml.Matrix3x2fStack` (`pushMatrix/translate/scale/popMatrix`) |
| Thời gian khung | `net.minecraft.client.DeltaTracker#getGameTimeDeltaPartialTick(boolean)` |
| Ẩn HUD (F1) | `Minecraft.gui.hud.isHidden()` (lớp mới `net.minecraft.client.gui.Hud`; **không còn** `Options.hideGui`) |
| Lưu ý | Màu là ARGB 32 bit (phải có alpha, vd `0xFFFFFFFF`). 26.x vẽ theo kiểu "extract render state" — không còn `GuiGraphics`/`render(...)` |

## Màn hình (Screen) và widget
| Việc | API |
|---|---|
| Vẽ màn hình | override `Screen#extractRenderState(GuiGraphicsExtractor, int, int, float)` và `extractBackground(...)` |
| Mở/đóng, màn hình hiện tại | `Minecraft.gui.setScreen(Screen)`, `Minecraft.gui.screen()` (không còn `Minecraft.screen` / `Minecraft.setScreen`) |
| Nút tùy biến | kế thừa `AbstractButton`: `onPress(InputWithModifiers)`, `extractContents(GuiGraphicsExtractor, int, int, float)`, `updateWidgetNarration(NarrationElementOutput)` |
| Không cho Esc đóng | `Screen#shouldCloseOnEsc()` |

## Vẽ trong thế giới (cho 6B — chưa dùng ở 6A)
| Việc | API |
|---|---|
| Sự kiện vẽ thế giới | `net.fabricmc.fabric.api.client.rendering.v1.level.LevelRenderEvents` (thay cho `WorldRenderEvents` cũ): `START_MAIN, AFTER_OPAQUE_TERRAIN, COLLECT_SUBMITS, AFTER_SOLID_FEATURES, AFTER_TRANSLUCENT_FEATURES, BEFORE_TRANSLUCENT_TERRAIN, AFTER_TRANSLUCENT_TERRAIN, BEFORE_BLOCK_OUTLINE, BEFORE_GIZMOS, END_MAIN, ...` |
| Ngữ cảnh | `LevelRenderContext`: `submitNodeCollector()`, `poseStack()`, `gameRenderer()`, `levelRenderer()`, `levelState()` |
| Particle vanilla | `ClientLevel#addParticle(ParticleOptions, x, y, z, vx, vy, vz)`; `new DustParticleOptions(int rgb, float scale)` (26.3: màu dạng int, không còn Vector3f); `ParticleTypes.END_ROD/FLAME/WITCH/POOF` |
| Hạt tự viết | kế thừa `net.minecraft.client.particle.SingleQuadParticle(ClientLevel, x, y, z, TextureAtlasSprite)`; field `quadSize`, `alpha` (qua `setAlpha`), `setColor(r,g,b)`, `lifetime`, `age`, `xo/yo/zo`; override `tick()`, `getLayer()` → `SingleQuadParticle.Layer.TRANSLUCENT`, `getLightCoords(float)` (0xF000F0 = sáng tối đa). Thêm vào: `Minecraft.particleEngine.add(Particle)` (không qua `ClientLevel.addParticle` nên không bị cài đặt "Hạt: Tối thiểu" lọc) |
| Sprite trong atlas particle | `Minecraft.getAtlasManager().getAtlasOrThrow(net.minecraft.data.AtlasIds.PARTICLES).getSprite(Identifier.withDefaultNamespace("glow"))` — **phải** dùng `AtlasIds.PARTICLES`; truyền `TextureAtlas.LOCATION_PARTICLES` (đường dẫn ảnh) sẽ ném `IllegalArgumentException: Invalid atlas id` |
| Ngẫu nhiên / âm thanh | `ClientLevel#getRandom()` (field `random` là protected); `ClientLevel#playLocalSound(x, y, z, SoundEvent, SoundSource, volume, pitch, distanceDelay)` |

## Input chuột (6C)
| Việc | API |
|---|---|
| Chặn đánh/đào phía client | `net.fabricmc.fabric.api.event.client.player.ClientPreAttackCallback.EVENT` — `boolean onClientPlayerPreAttack(Minecraft, LocalPlayer, int clicks)`; trả `true` = hủy đòn đánh/đào (module `fabric-events-interaction-v0`) |
| Phạm vi chặn | Fabric gọi callback trong `Minecraft.handleKeybinds` (`MinecraftMixin`), rồi hủy ở HEAD của **cả** `Minecraft.startAttack` (một lần bấm) **và** `continueAttack` (giữ chuột để đào). `clicks` = số lần bấm trong tick (0 khi chỉ đang giữ) |
| Tia nhìn | `Entity#getEyePosition(float partialTick)`, `Entity#getViewVector(float)` → `Vec3`; xoay: `setYRot/setXRot(float)` |
| Phía server (dự phòng) | `AttackBlockCallback`, `AttackEntityCallback`, `UseItemCallback` (cùng module) |

## Khóa di chuyển khi tu luyện (6C)
- Không có sự kiện Fabric cho input di chuyển → dùng **mixin client** `KeyboardInputMixin` (`glowore.client.mixins.json`, khai báo
  trong `fabric.mod.json` với `"environment": "client"`).
- Đích: `net.minecraft.client.player.KeyboardInput#tick()` tại `TAIL` (sau khi đọc phím). Khi đang tu luyện:
  `this.keyPresses = net.minecraft.world.entity.player.Input.EMPTY` (đi/nhảy/ngồi/chạy = false) và
  `this.moveVector = net.minecraft.world.phys.Vec2.ZERO`.
- `keyPresses` là field `public` của `ClientInput`, `moveVector` là `protected` → lớp mixin `extends ClientInput` để gán.
- Chuột (xoay góc nhìn) không đi qua `KeyboardInput` nên vẫn nhìn quanh được. Dừng tu luyện → tick sau đọc phím bình thường.
- Đã kiểm chứng trong game: giữ W 2 giây khi tu luyện → vị trí không đổi; sau khi dừng → đi được.

## Mạng phía client
| Việc | API |
|---|---|
| Nhận gói S2C | `ClientPlayNetworking.registerGlobalReceiver(CustomPacketPayload.Type<T>, (payload, ctx) -> ...)`; `ctx.client()`, `ctx.player()`; chạy trên luồng client |
| Gửi gói C2S | `ClientPlayNetworking.send(CustomPacketPayload)` |
| Ngắt kết nối | `ClientPlayConnectionEvents.DISCONNECT` (`(handler, client) -> ...`) |
| Đăng ký kiểu gói | `PayloadTypeRegistry.serverboundPlay()/clientboundPlay().register(type, codec)` — **phải gọi trước mọi `registerGlobalReceiver`** (xem `ModPayloads.registerAll()`) |
| Server kiểm tra client nhận được không | `ServerPlayNetworking.canSend(ServerPlayer, Type)` |

## Vòng đời client
| Việc | API |
|---|---|
| Tick | `ClientTickEvents.END_CLIENT_TICK` (`client -> ...`) |
| Đổi chiều / đổi thế giới phía client | `net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientLevelEvents.AFTER_CLIENT_LEVEL_CHANGE` — `afterLevelChange(Minecraft, ClientLevel)` |
| Chiều hiện tại | `Level#dimension()` → `ResourceKey<Level>` |

## Phía server liên quan (đã dùng ở Phần 4–5)
- `ServerLivingEntityEvents.ALLOW_DAMAGE / AFTER_DAMAGE / ALLOW_DEATH / AFTER_DEATH`
- `ServerEntityLevelChangeEvents.AFTER_PLAYER_CHANGE_LEVEL` (thay cho `ServerEntityWorldChangeEvents`)
- `ServerPlayerEvents.COPY_FROM / AFTER_RESPAWN / JOIN` — attachment `copyOnDeath` được Fabric sao chép SAU cả `COPY_FROM` và `AFTER_RESPAWN` (đã kiểm chứng), nên mod tự sao chép ở `COPY_FROM`.
- `ServerPlayConnectionEvents.JOIN / DISCONNECT` — `handler.getPlayer()`

## Vẽ hạt tự viết — phần port refs/qi-vfx (client/qi)
Tất cả đã tra bằng javap + kiểm chứng trong game.

| Việc | API / kết luận |
|---|---|
| Pipeline particle của game | `RenderPipelines.PARTICLE_SNIPPET` là **private** → mở bằng class-tweaker `glowore.classtweaker` (`accessible field ... PARTICLE_SNIPPET`), khai báo `loom { accessWidenerPath = file(...) }` và `"accessWidener": "glowore.classtweaker"` trong fabric.mod.json (định dạng `classTweaker v1 official`, phân cách bằng TAB) |
| Dựng pipeline cộng sáng | `RenderPipeline.builder(PARTICLE_SNIPPET).withLocation(Identifier).withColorTargetState(new ColorTargetState(BlendFunction.ADDITIVE)).withDepthStencilState(new DepthStencilState(CompareOp.GREATER_THAN_OR_EQUAL, false)).build()` — độ sâu **đảo** (so sánh GREATER_THAN_OR_EQUAL như các pipeline particle khác), tắt ghi độ sâu |
| Lớp vẽ riêng | `new SingleQuadParticle.Layer(false, TextureAtlas.LOCATION_PARTICLES, pipeline)` (3 tham số: không bán trong suốt → không đi qua đường OIT). `getLayer()` của particle trả về lớp này. Pipeline không cần đăng ký thủ công — dùng được ngay |
| **Cắt alpha** | shader `core/particle.fsh`: `color = texture * vertexColor * ColorModulator; if (color.a < 0.1) discard;` → gradient alpha bị cắt cứng thành viền. Giải pháp: ảnh mã hóa độ mờ trong **RGB** (alpha = 1), mờ dần bằng cách nhân **màu** (không nhân alpha) |
| Sprite của mod trong atlas particle | đặt ảnh ở `assets/<mod>/textures/particle/x.png` → mã sprite `<mod>:x` (không cần file mô tả); `getAtlasOrThrow(AtlasIds.PARTICLES).getSprite(Identifier)`; thiếu → `atlas.missingSprite()` |
| Điều khiển từng quad | kế thừa `SingleQuadParticle`: `quadSize` là **nửa** cạnh; `setPos` cập nhật cả AABB (cần cho cắt khung nhìn); đặt `xo/yo/zo` = vị trí cũ trước `setPos` để nội suy mượt; `roll/oRoll` để xoay; `getLightCoords` trả `0xF000F0` = sáng tối đa |
| Vị trí camera thật | `Minecraft.gameRenderer.mainCamera().position()` (góc nhìn thứ nhất = mắt, thứ ba = sau lưng) |
| Âm thanh chỉ phát ở client | `SoundEvent.createVariableRangeEvent(Identifier)` **không cần đăng ký registry**; `ClientLevel.playLocalSound(x,y,z,event,SoundSource,vol,pitch,false)`; khai báo trong `assets/<mod>/sounds.json`, file mono ogg ở `assets/<mod>/sounds/...` (không đăng ký → không bắt buộc đồng bộ registry với server) |
