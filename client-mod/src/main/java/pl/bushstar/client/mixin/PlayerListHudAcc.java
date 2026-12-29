package pl.bushstar.client.mixin;
import net.minecraft.client.gui.hud.PlayerListHud;
import net.minecraft.text.Text;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Accessor;
@Mixin(PlayerListHud.class) public interface PlayerListHudAcc { @Accessor("header") Text bush$header(); @Accessor("footer") Text bush$footer(); }
