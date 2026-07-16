"use strict";

// app.js はここからビルドする。app.js 直編集はしないこと

import { stampMasthead } from "./edition.js";
import { initTheme } from "./theme.js";
import { initSpy, initProgress } from "./chrome.js";
import { publish } from "./publish.js";

function init() {
  stampMasthead();
  initTheme();
  initSpy();
  initProgress();
  publish();
}

document.addEventListener("DOMContentLoaded", init);
