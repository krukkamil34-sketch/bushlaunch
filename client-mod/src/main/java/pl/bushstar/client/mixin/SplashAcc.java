package pl.bushstar.client.mixin;
import net.minecraft.client.gui.screen.SplashOverlay;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Accessor;
@Mixin(SplashOverlay.class) public interface SplashAcc { @Accessor("progress") float bush$progress(); @Accessor("reloadCompleteTime") long bush$done(); @Accessor("reloading") boolean bush$reloading(); }
