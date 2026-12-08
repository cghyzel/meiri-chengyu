import "./style.css";
import { createStore } from "./storage";
import { setPalette } from "./ui/palette-dom";

// R-59: the About page's example tiles follow the player's palette too.
setPalette(createStore(localStorage).loadSettings().colorBlind ? "cb" : "default");
