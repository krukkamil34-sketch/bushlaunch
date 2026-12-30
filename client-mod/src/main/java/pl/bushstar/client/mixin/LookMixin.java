package pl.bushstar.client.mixin;
import net.minecraft.entity.Entity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(Entity.class) abstract class LookMixin {
    @ModifyVariable(method = "changeLookDirection(DD)V", at = @At("HEAD"), argsOnly = true, ordinal = 0, require = 0) private double bush$x(double v) { return Bush.ready && (Object) this == Bush.mc().player ? Mods.freelook.x(Mods.zoom.look(v)) : v; }
    @ModifyVariable(method = "changeLookDirection(DD)V", at = @At("HEAD"), argsOnly = true, ordinal = 1, require = 0) private double bush$y(double v) { return Bush.ready && (Object) this == Bush.mc().player ? Mods.freelook.y(Mods.zoom.look(v)) : v; }
}
