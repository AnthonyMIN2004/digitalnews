/* ==========================================================================
   （エンドポイント）
   ========================================================================== */

const nhk = (cat) => "https://www3.nhk.or.jp/rss/news/" + cat + ".xml";

export const SRC = {
  domestic: nhk("cat0"),                                  // NHK 主要
  world:    nhk("cat6"),                                  // NHK 国際
  sports:   nhk("cat7"),                                  // NHK スポーツ
  net:      "https://b.hatena.ne.jp/hotentry.rss",        // はてブ総合
  gaming:   "https://www.4gamer.net/rss/index.xml",
  trends:   "https://trends.google.co.jp/trending/rss?geo=JP",
  hn:       "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=12",
  coins:    "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=jpy&include_24hr_change=true",
  anime:    "https://api.jikan.moe/v4/seasons/now?sfw=true&limit=10",
  movies:   "https://itunes.apple.com/jp/rss/topmovies/limit=10/json",
  music:    "https://rss.applemarketingtools.com/api/v2/jp/music/most-played/10/songs.json",
};

export const PROXIES = [
  (u) => "https://api.allorigins.win/raw?url=" + encodeURIComponent(u),
  (u) => "https://corsproxy.io/?url=" + encodeURIComponent(u),
];

export const FETCH_TIMEOUT_MS = 14000;
export const CACHE_TTL_MS = 10 * 60 * 1000;
