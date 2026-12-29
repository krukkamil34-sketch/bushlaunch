package pl.bushstar.client.mixin;
import net.minecraft.client.option.InactivityFpsLimiter;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(InactivityFpsLimiter.class) abstract class LimitMixin {
    @Inject(method = "update()I", at = @At("RETURN"), cancellable = true, require = 0) private void bush$limit(CallbackInfoReturnable<Integer> r) { if (Bush.ready && Mods.dynamic.active()) r.setReturnValue(Mods.dynamic.limit(r.getReturnValueI())); }
}
