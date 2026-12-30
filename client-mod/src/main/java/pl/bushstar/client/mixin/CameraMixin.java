package pl.bushstar.client.mixin;
import net.minecraft.client.render.Camera;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import pl.bushstar.client.*;

@Mixin(Camera.class) abstract class CameraMixin {
    @ModifyVariable(method = "setRotation(FF)V", at = @At("HEAD"), argsOnly = true, ordinal = 0, require = 0) private float bush$yaw(float v) { return Bush.ready ? Mods.freelook.yaw(v) : v; }
    @ModifyVariable(method = "setRotation(FF)V", at = @At("HEAD"), argsOnly = true, ordinal = 1, require = 0) private float bush$pitch(float v) { return Bush.ready ? Mods.freelook.pitch(v) : v; }
}
