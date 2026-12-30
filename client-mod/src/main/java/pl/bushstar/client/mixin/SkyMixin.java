package pl.bushstar.client.mixin;
import net.minecraft.client.world.ClientWorld;
import net.minecraft.util.math.Vec3d;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(ClientWorld.class) abstract class SkyMixin {
    @Inject(method = "getSkyColor(Lnet/minecraft/util/math/Vec3d;F)I", at = @At("RETURN"), cancellable = true, require = 0) private void bush$sky(Vec3d p, float d, CallbackInfoReturnable<Integer> r) { if (Mods.sky.active()) r.setReturnValue(Mods.sky.sky(r.getReturnValueI())); }
}
