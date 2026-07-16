import { SRC } from "../config.js";
import { getFeed } from "../feed.js";

export const domesticFeedP = getFeed(SRC.domestic);   // 一面と国内面で共有する
