package pl.bushstar.client.mixin;
import net.minecraft.client.render.*;
import net.minecraft.client.world.ClientWorld;
import org.joml.Vector4f;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(BackgroundRenderer.class) abstract class FogMixin {
    @Inject(method = "getFogColor(Lnet/minecraft/client/render/Camera;FLnet/minecraft/client/world/ClientWorld;IF)Lorg/joml/Vector4f;", at = @At("RETURN"), cancellable = true, require = 0)
    private static void bush$fog(Camera c, float d, ClientWorld w, int v, float s, CallbackInfoReturnable<Vector4f> r) { int f = Mods.sky.fogColor(); if (f == 0) return; Vector4f q = r.getReturnValue(); float k = Mods.sky.strength(); r.setReturnValue(new Vector4f(q.x + ((f >> 16 & 255) / 255f - q.x) * k, q.y + ((f >> 8 & 255) / 255f - q.y) * k, q.z + ((f & 255) / 255f - q.z) * k, q.w)); }
}
