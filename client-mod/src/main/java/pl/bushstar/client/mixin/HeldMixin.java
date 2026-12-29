package pl.bushstar.client.mixin;
import net.minecraft.client.network.AbstractClientPlayerEntity;
import net.minecraft.client.render.VertexConsumerProvider;
import net.minecraft.client.render.item.HeldItemRenderer;
import net.minecraft.client.util.math.MatrixStack;
import net.minecraft.item.ItemStack;
import net.minecraft.util.Hand;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(HeldItemRenderer.class) abstract class HeldMixin {
    private static boolean bush$in;
    @Inject(method = "renderFirstPersonItem(Lnet/minecraft/client/network/AbstractClientPlayerEntity;FFLnet/minecraft/util/Hand;FLnet/minecraft/item/ItemStack;FLnet/minecraft/client/util/math/MatrixStack;Lnet/minecraft/client/render/VertexConsumerProvider;I)V", at = @At("HEAD"), require = 0)
    private void bush$a(AbstractClientPlayerEntity p, float d, float pitch, Hand h, float sw, ItemStack s, float eq, MatrixStack m, VertexConsumerProvider v, int l, CallbackInfo ci) {
        if (!Mods.hand.active() || s.isEmpty()) return; var o = Mods.hand; bush$in = true; boolean right = (((Enum<?>) (Object) h).ordinal() == 0) == (((Enum<?>) (Object) p.getMainArm()).ordinal() == 1); float k = o.size.f() / 100, x = right ? .56f : -.56f;
        m.push(); m.translate((right ? 1 : -1) * o.x.f() / 150, o.y.f() / 150, -o.z.f() / 150); m.translate(x, -.52f, -.72f); m.scale(k, k, k); m.translate(-x, .52f, .72f);
    }
    @Inject(method = "renderFirstPersonItem(Lnet/minecraft/client/network/AbstractClientPlayerEntity;FFLnet/minecraft/util/Hand;FLnet/minecraft/item/ItemStack;FLnet/minecraft/client/util/math/MatrixStack;Lnet/minecraft/client/render/VertexConsumerProvider;I)V", at = @At("RETURN"), require = 0)
    private void bush$b(AbstractClientPlayerEntity p, float d, float pitch, Hand h, float sw, ItemStack s, float eq, MatrixStack m, VertexConsumerProvider v, int l, CallbackInfo ci) { if (bush$in) { bush$in = false; m.pop(); } }
}
