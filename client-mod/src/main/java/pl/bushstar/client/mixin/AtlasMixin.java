package pl.bushstar.client.mixin;
import net.minecraft.client.texture.SpriteAtlasTexture;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;
import pl.bushstar.client.*;

@Mixin(SpriteAtlasTexture.class) abstract class AtlasMixin {
    @Inject(method = "tickAnimatedSprites()V", at = @At("HEAD"), cancellable = true, require = 0) private void bush$still(CallbackInfo ci) { if (Bush.ready && Mods.anims.active() && Mods.anims.tex.v) ci.cancel(); }
}
