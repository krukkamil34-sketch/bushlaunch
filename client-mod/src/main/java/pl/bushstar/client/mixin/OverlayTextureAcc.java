package pl.bushstar.client.mixin;
import net.minecraft.client.render.OverlayTexture;
import net.minecraft.client.texture.NativeImageBackedTexture;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Accessor;
@Mixin(OverlayTexture.class) public interface OverlayTextureAcc { @Accessor("texture") NativeImageBackedTexture bush$texture(); }
