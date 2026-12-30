package pl.bushstar.client.mixin;
import net.minecraft.client.render.*;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(GameRenderer.class) abstract class GameRendererMixin {
    @Inject(method = "getFov(Lnet/minecraft/client/render/Camera;FZ)F", at = @At("RETURN"), cancellable = true, require = 0)
    private void bush$fov(Camera c, float d, boolean change, CallbackInfoReturnable<Float> r) { if (!change) return; float f = r.getReturnValueF(); if (Bush.ready && Mods.zoom.active()) { float k = Mods.zoom.factor(); if (k > 1.001f) { f = (float) Math.toDegrees(2 * Math.atan(Math.tan(Math.toRadians(f) / 2) / k)); r.setReturnValue(f); } } Proj.fov = f; }
    @Inject(method = "renderWorld(Lnet/minecraft/client/render/RenderTickCounter;)V", at = @At("TAIL"), require = 0)
    private void bush$blur(RenderTickCounter t, CallbackInfo ci) { if (Mods.blur.active()) Mods.blur.guard(() -> MotionBlur.frame(Mods.blur.power.f() / 100)); }
}
