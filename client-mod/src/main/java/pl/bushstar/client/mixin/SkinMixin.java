package pl.bushstar.client.mixin;
import net.minecraft.client.network.*;
import net.minecraft.client.util.SkinTextures;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(AbstractClientPlayerEntity.class) abstract class SkinMixin {
    @Inject(method = "getSkinTextures()Lnet/minecraft/client/util/SkinTextures;", at = @At("RETURN"), cancellable = true, require = 0)
    private void bush$cape(CallbackInfoReturnable<SkinTextures> r) { if (Bush.ready && Mods.cape.active() && (Object) this instanceof ClientPlayerEntity) Mods.cape.guard(() -> r.setReturnValue(Capes.wear(r.getReturnValue()))); }
}
