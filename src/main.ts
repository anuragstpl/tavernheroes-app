import "@fontsource/cinzel/700.css";
import "@fontsource/cinzel/900.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/800.css";
import "./styles.css";
import { banner, setupChrome } from "./kit/native";
import { currentScreen, go, onScreenChange } from "./kit/ui";
import { titleScreen } from "./screens";
import { installTestHooks } from "./testhooks";

onScreenChange((s) => void banner(s.banner));
history.pushState({ g: 1 }, "");
window.addEventListener("popstate", () => {
  if (currentScreen()?.back?.()) history.pushState({ g: 1 }, "");
});
installTestHooks();
setupChrome("#2A1E16", true)
  .catch((e) => console.warn("chrome", e))
  .finally(() => go(titleScreen()));
