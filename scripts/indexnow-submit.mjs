#!/usr/bin/env node
/**
 * Submit abtest.chat URLs to IndexNow (Bing / Yandex / Seznam / Naver).
 * Usage:
 *   node scripts/indexnow-submit.mjs                 # top priority URLs
 *   node scripts/indexnow-submit.mjs --from-sitemap  # all sitemap locs
 * Key file must be live at https://abtest.chat/{key}.txt
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const KEY = readFileSync(join(__dirname, "indexnow.key"), "utf8").trim();
const HOST = "abtest.chat";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

const PRIORITY = [
  `https://${HOST}/`,
  `https://${HOST}/faq/`,
  `https://${HOST}/about/`,
  `https://${HOST}/services/`,
  `https://${HOST}/services/decision-credibility-diagnostic/`,
  `https://${HOST}/services/experiment-platform/`,
  `https://${HOST}/services/ua-growth-diagnostic/`,
  `https://${HOST}/services/inhouse-ua-monitor/`,
  `https://${HOST}/llms.txt`,
  `https://${HOST}/sitemap.xml`,
  `https://${HOST}/checklist/`,
  `https://${HOST}/tools/experiment-checkup/`,
  `https://${HOST}/tools/checkup/`,
  "https://abtest.chat/posts/实验跑两周看到显著就全量假阳性可能已从-5-抬到-20/",
  "https://abtest.chat/posts/mmm-不是归因器为什么你花几十万建的模型最后都进了抽屉/",
  "https://abtest.chat/posts/from-abtest-to-eval当产品里开始跑大模型决策证据链该怎么升级/",
  "https://abtest.chat/posts/你批准的是-a平台实际投的是-bai-买量需要一本变更日志/",
  "https://abtest.chat/posts/竞对靠实验跑出了增长为什么我们不行/",
  "https://abtest.chat/posts/一个止于选型一个补上交付两个项目复盘以及咨询顾问的价值定位/",
];

async function urlsFromSitemap() {
  const res = await fetch(`https://${HOST}/sitemap.xml`);
  if (!res.ok) throw new Error(`sitemap ${res.status}`);
  const xml = await res.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
}

async function submit(urlList) {
  // IndexNow max 10k URLs per request; we stay well under.
  const body = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  };
  const endpoints = [
    "https://api.indexnow.org/indexnow",
    "https://www.bing.com/indexnow",
  ];
  for (const endpoint of endpoints) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    console.log(endpoint, res.status, text.slice(0, 200) || "(empty)");
  }
}

const fromSitemap = process.argv.includes("--from-sitemap");
const urls = fromSitemap ? await urlsFromSitemap() : PRIORITY;
console.log(`submitting ${urls.length} urls, key=${KEY.slice(0, 8)}…`);
await submit(urls);
