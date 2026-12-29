package pl.bushstar.client.mixin;
import java.util.Map;
import net.minecraft.client.gui.hud.BossBarHud;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Accessor;
@SuppressWarnings("rawtypes") @Mixin(BossBarHud.class) public interface BossBarHudAcc { @Accessor("bossBars") Map bush$bars(); }
