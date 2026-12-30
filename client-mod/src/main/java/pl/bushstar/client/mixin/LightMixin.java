package pl.bushstar.client.mixin;
import net.minecraft.client.option.SimpleOption;
import net.minecraft.client.render.LightmapTextureManager;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(LightmapTextureManager.class) abstract class LightMixin {
    private static Object bush$was;
    @Inject(method = "update(F)V", at = @At("HEAD"), require = 0) private void bush$on(float d, CallbackInfo ci) { if (!Mods.bright.active()) return; SimpleOption o = Bush.mc().options.getGamma(); if (bush$was == null) bush$was = o.getValue(); ((SimpleOptionAcc) (Object) o).bush$value(Double.valueOf(1 + 14 * Mods.bright.power.v / 100)); }
    @Inject(method = "update(F)V", at = @At("RETURN"), require = 0) private void bush$off(float d, CallbackInfo ci) { if (bush$was != null) { ((SimpleOptionAcc) (Object) Bush.mc().options.getGamma()).bush$value(bush$was); bush$was = null; } }
}
