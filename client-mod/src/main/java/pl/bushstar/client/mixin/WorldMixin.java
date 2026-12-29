package pl.bushstar.client.mixin;
import net.minecraft.client.world.ClientWorld;
import net.minecraft.world.World;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(World.class) abstract class WorldMixin {
    @Inject(method = "getRainGradient(F)F", at = @At("RETURN"), cancellable = true, require = 0) private void bush$rain(float d, CallbackInfoReturnable<Float> r) { if ((Object) this instanceof ClientWorld && Mods.weather.active()) r.setReturnValue(Mods.weather.rain()); }
    @Inject(method = "getThunderGradient(F)F", at = @At("RETURN"), cancellable = true, require = 0) private void bush$storm(float d, CallbackInfoReturnable<Float> r) { if ((Object) this instanceof ClientWorld && Mods.weather.active()) r.setReturnValue(Mods.weather.thunder()); }
}
