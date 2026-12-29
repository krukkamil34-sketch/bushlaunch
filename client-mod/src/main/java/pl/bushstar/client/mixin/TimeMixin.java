package pl.bushstar.client.mixin;
import net.minecraft.client.world.ClientWorld;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(ClientWorld.Properties.class) abstract class TimeMixin {
    @Inject(method = "getTimeOfDay()J", at = @At("RETURN"), cancellable = true, require = 0) private void bush$time(CallbackInfoReturnable<Long> r) { if (Mods.sky.active()) r.setReturnValue(Mods.sky.time(r.getReturnValueJ())); }
}
