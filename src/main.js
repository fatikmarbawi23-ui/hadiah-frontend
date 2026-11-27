import { initPasswordGate } from "./components/PasswordGate.js";
import { initGift } from "./components/GiftFolder.js";

const gate = document.getElementById("gate");
const gift = document.getElementById("gift");

initPasswordGate({
  onSuccess() {
    gate.hidden = true;
    gift.hidden = false;
    initGift();
  },
});