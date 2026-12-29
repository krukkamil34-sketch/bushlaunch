package pl.bushstar.client.mixin;
import net.minecraft.client.render.VertexConsumerProvider;
import net.minecraft.client.render.entity.ItemEntityRenderer;
import net.minecraft.client.render.entity.state.ItemEntityRenderState;
import net.minecraft.client.util.math.MatrixStack;
import net.minecraft.entity.ItemEntity;
import net.minecraft.util.math.RotationAxis;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(ItemEntityRenderer.class) abstract class ItemMixin {
    private static float bush$yaw, bush$pitch; private static boolean bush$in;
    @Inject(method = "updateRenderState(Lnet/minecraft/entity/ItemEntity;Lnet/minecraft/client/render/entity/state/ItemEntityRenderState;F)V", at = @At("TAIL"), require = 0)
    private void bush$state(ItemEntity e, ItemEntityRenderState s, float d, CallbackInfo ci) {
        if (!Mods.physics.active()) return; bush$yaw = (e.getId() * 73) % 360; bush$pitch = e.isOnGround() ? 90 : 90 + s.age * 14 * Mods.physics.spin.f() / 100; s.age = 0; s.uniqueOffset = (float) (-Math.PI / 2);
    }
    @Inject(method = "render(Lnet/minecraft/client/render/entity/state/ItemEntityRenderState;Lnet/minecraft/client/util/math/MatrixStack;Lnet/minecraft/client/render/VertexConsumerProvider;I)V", at = @At("HEAD"), require = 0)
    private void bush$in(ItemEntityRenderState s, MatrixStack m, VertexConsumerProvider v, int l, CallbackInfo ci) { if (!Mods.physics.active()) return; bush$in = true; m.push(); m.translate(0f, .06f, 0f); m.multiply(RotationAxis.POSITIVE_Y.rotationDegrees(bush$yaw)); m.multiply(RotationAxis.POSITIVE_X.rotationDegrees(bush$pitch)); m.translate(0f, -.25f, 0f); }
    @Inject(method = "render(Lnet/minecraft/client/render/entity/state/ItemEntityRenderState;Lnet/minecraft/client/util/math/MatrixStack;Lnet/minecraft/client/render/VertexConsumerProvider;I)V", at = @At("RETURN"), require = 0)
    private void bush$out(ItemEntityRenderState s, MatrixStack m, VertexConsumerProvider v, int l, CallbackInfo ci) { if (bush$in) { bush$in = false; m.pop(); } }
}
