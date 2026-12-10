export type Platform = "X" | "Instagram" | "YouTube" | "LinkedIn" | "GitHub" | "TikTok" | "Telegram";
export type Embed = { kind: "x" | "youtube" | "youtubeShort" | "instagram" | "instagramPost" | "tiktok"; id: string; start?: number };
export type CommunityPost = {
  id: string; platform: Platform; author: string; title: string; description: string;
  url: string; tag: string; date?: string; metric?: string; embed?: Embed; media?: "video";
};

/** Public originals, curated by hand. Metrics are labeled snapshots, never a live total. */
export const communityPosts: CommunityPost[] = [
  {
    "id": "launch",
    "media": "video",
    "platform": "X",
    "author": "Filiksyos Destaw",
    "title": "The GitReverse launch",
    "description": "The original launch post: turn a public GitHub repository into a starting prompt for an AI coding agent.",
    "url": "https://x.com/filiksyos/status/2039364035494215847",
    "tag": "Launch",
    "date": "2026-04-01",
    "embed": {
      "kind": "x",
      "id": "2039364035494215847"
    }
  },
  {
    "id": "marc-kaz",
    "platform": "Instagram",
    "author": "Marc Kaz",
    "title": "From GitHub repo to rebuild prompt",
    "description": "Marc Kaz shows GitReverse in a short demo for his Instagram audience.",
    "url": "https://www.instagram.com/reel/DWoZspWDo6F/",
    "tag": "Creator spotlight",
    "date": "2026-04-02",
    "embed": {
      "kind": "instagram",
      "id": "DWoZspWDo6F"
    },
    "metric": "43.5K likes"
  },
  {
    "id": "better-stack",
    "platform": "YouTube",
    "author": "Better Stack",
    "title": "Better Stack tries GitReverse",
    "description": "A walkthrough of GitReverse on a GitHub repo and on Better Stack’s own website.",
    "url": "https://www.youtube.com/shorts/ohswEFr4LVU",
    "tag": "Video spotlight",
    "date": "2026-07-27",
    "embed": {
      "kind": "youtubeShort",
      "id": "ohswEFr4LVU"
    },
    "metric": "50.4K views"
  },
  {
    "id": "ig-DZGsp2AhfGF",
    "platform": "Instagram",
    "author": "AI Mindscope",
    "title": "The GitHub URL swap",
    "description": "A quick demonstration of replacing github.com with gitreverse.com in a repository URL.",
    "url": "https://www.instagram.com/reel/DZGsp2AhfGF/",
    "tag": "Demo",
    "date": "2026-06-03",
    "metric": "9.6K likes",
    "embed": {
      "kind": "instagram",
      "id": "DZGsp2AhfGF"
    }
  },
  {
    "id": "ig-De7WIcEogeo",
    "platform": "Instagram",
    "author": "Louis Raillé",
    "title": "One-word GitHub URL tricks",
    "description": "A roundup of URL shortcuts for getting a prompt or architecture map from a repository.",
    "url": "https://www.instagram.com/reel/De7WIcEogeo/",
    "tag": "Tool roundup",
    "date": "2026-10-25",
    "metric": "8.3K likes",
    "embed": {
      "kind": "instagram",
      "id": "De7WIcEogeo"
    }
  },
  {
    "id": "ig-DaxbcDVIkW7",
    "platform": "Instagram",
    "author": "RammCodes",
    "title": "From a website to a design brief",
    "description": "A walkthrough of generating an AI prompt or design system from a website.",
    "url": "https://www.instagram.com/reel/DaxbcDVIkW7/",
    "tag": "Demo",
    "date": "2026-07-14",
    "metric": "7.8K likes",
    "embed": {
      "kind": "instagram",
      "id": "DaxbcDVIkW7"
    }
  },
  {
    "id": "yt-lTh0Zcu3EaM",
    "platform": "YouTube",
    "author": "GitHub Awesome",
    "title": "GitHub Trending Weekly #29",
    "description": "The GitReverse segment starts at 2:22 in this open-source roundup.",
    "url": "https://www.youtube.com/watch?v=lTh0Zcu3EaM&t=142s",
    "tag": "Roundup",
    "metric": "10.4K views",
    "embed": {
      "kind": "youtube",
      "id": "lTh0Zcu3EaM",
      "start": 142
    }
  },
  {
    "id": "ig-DcleLQqT1ea",
    "platform": "Instagram",
    "author": "Saideep Reddy Musku",
    "title": "A repo shortcut for students",
    "description": "Saideep shows students how to turn a public repository into a project breakdown and a coding prompt.",
    "url": "https://www.instagram.com/reel/DcleLQqT1ea/",
    "tag": "Demo",
    "date": "2026-08-28",
    "metric": "899 likes",
    "embed": {
      "kind": "instagram",
      "id": "DcleLQqT1ea"
    }
  },
  {
    "id": "ig-DcMIeuDK275",
    "platform": "Instagram",
    "author": "Petros Valvis",
    "title": "GitHub repository to AI prompt",
    "description": "Petros demonstrates the paste-a-repo workflow for AI coding tools.",
    "url": "https://www.instagram.com/reel/DcMIeuDK275/",
    "tag": "Demo",
    "date": "2026-08-18",
    "metric": "442 likes",
    "embed": {
      "kind": "instagram",
      "id": "DcMIeuDK275"
    }
  },
  {
    "id": "ig-DfPu94SxZO0",
    "platform": "Instagram",
    "author": "Guilherme Morais",
    "title": "Four GitHub URLs to try",
    "description": "A Portuguese-language roundup that features GitReverse alongside three other URL shortcuts.",
    "url": "https://www.instagram.com/reel/DfPu94SxZO0/",
    "tag": "Tool roundup",
    "date": "2026-11-02",
    "metric": "209 likes",
    "embed": {
      "kind": "instagram",
      "id": "DfPu94SxZO0"
    }
  },
  {
    "id": "ig-DachPLZgMN1",
    "platform": "Instagram",
    "author": "Alex Alberola",
    "title": "A URL shortcut for GitHub inspiration",
    "description": "A Spanish-language demo of using GitReverse as a starting point for a build.",
    "url": "https://www.instagram.com/reel/DachPLZgMN1/",
    "tag": "Demo",
    "date": "2026-07-06",
    "metric": "101 likes",
    "embed": {
      "kind": "instagram",
      "id": "DachPLZgMN1"
    }
  },
  {
    "id": "ig-Dcd0PeRRLN9",
    "platform": "Instagram",
    "author": "Akash Singh · DEVLORE",
    "title": "A prompt for exploring a codebase",
    "description": "A Hindi-language demo for developers learning from public repositories.",
    "url": "https://www.instagram.com/reel/Dcd0PeRRLN9/",
    "tag": "Demo",
    "date": "2026-08-25",
    "metric": "55 likes",
    "embed": {
      "kind": "instagram",
      "id": "Dcd0PeRRLN9"
    }
  },
  {
    "id": "walid-boulanouar",
    "platform": "LinkedIn",
    "author": "Walid Boulanouar",
    "title": "Trying a GitReverse prompt in Claude Code",
    "description": "Walid describes trying the generated prompt in Claude Code and credits GitReverse’s creator.",
    "url": "https://www.linkedin.com/posts/walid-boulanouar_if-any-repo-can-be-reverse-engineered-into-activity-7445843819197091840-ovNU",
    "tag": "Hands-on report"
  },
  {
    "id": "shady-ahmed",
    "platform": "LinkedIn",
    "author": "Shady Ahmed Mohamed",
    "title": "Testing the GitHub URL shortcut",
    "description": "Shady walks through generating a prompt and shares what worked and what he’d improve.",
    "url": "https://www.linkedin.com/posts/shady-ahmed97_reverse-engineered-prompt-extract-prompt-activity-7461385066389143552-tcBE",
    "tag": "Hands-on report"
  },
  {
    "id": "nicos-ai",
    "platform": "X",
    "author": "@nicos_ai",
    "title": "GitReverse in Spanish",
    "description": "A Spanish-language post introducing how GitReverse turns a public repo into a prompt.",
    "url": "https://x.com/nicos_ai/status/2061112334408372604",
    "tag": "Community post",
    "embed": {
      "kind": "x",
      "id": "2061112334408372604"
    }
  },
  {
    "id": "ke-yoni",
    "platform": "TikTok",
    "author": "@ke_yoni",
    "title": "GitReverse on Ethiopian TikTok",
    "description": "An Ethiopian creator shares the GitReverse link in a short video for the local AI community.",
    "url": "https://www.tiktok.com/@ke_yoni/video/7671925900363025685",
    "date": "2026-08-09",
    "metric": "7.7K views",
    "tag": "Community post",
    "embed": {
      "kind": "tiktok",
      "id": "7671925900363025685"
    }
  },
  {
    "id": "cunghocainha",
    "platform": "TikTok",
    "author": "@cunghocainha",
    "title": "The GitHub URL swap in Vietnamese",
    "description": "A Vietnamese-language tutorial showing how to switch from a GitHub repository to GitReverse.",
    "url": "https://www.tiktok.com/@cunghocainha/video/7659092516704242965",
    "date": "2026-07-05",
    "metric": "10.5K views",
    "tag": "Demo",
    "embed": {
      "kind": "tiktok",
      "id": "7659092516704242965"
    }
  },
  {
    "id": "ai-programming-telegram",
    "media": "video",
    "platform": "Telegram",
    "author": "AI Programming",
    "title": "A GitReverse tip for learning a repo",
    "description": "A short video tip on using GitReverse to understand, extend, or contribute to a public repository.",
    "url": "https://t.me/freecodecs/1926",
    "date": "2026-08-03",
    "metric": "3.3K views",
    "tag": "Community post"
  },
  {
    "id": "louis-rlee",
    "platform": "Instagram",
    "author": "Louis Raillé",
    "title": "The GitHub URL shortcut",
    "description": "Replace “hub” with “reverse” to get a starting prompt for the repo you’re viewing.",
    "url": "https://www.instagram.com/reel/DgFOQALgJb-/",
    "tag": "Demo",
    "date": "2026-11-23",
    "embed": {
      "kind": "instagram",
      "id": "DgFOQALgJb-"
    }
  },
  {
    "id": "godmode",
    "platform": "GitHub",
    "author": "Deb-git-dev",
    "title": "A prompt archive for 49 reference projects",
    "description": "The GODMODE maintainer cataloged GitReverse prompts and annotated where ideas fit into the project.",
    "url": "https://github.com/Deb-git-dev/godmode/blob/f347e470aa5014ffbe7ddca665aae550a4e143dc/docs/GITREVERSE_PROMPTS.md#L7",
    "tag": "Community build"
  },
  {
    "id": "abhyas",
    "platform": "GitHub",
    "author": "Rajgopal Pandilwar",
    "title": "A design spec for Abhyas",
    "description": "The fitness site credits GitReverse as a design reference and uses the corresponding colors and typography in its source.",
    "url": "https://github.com/RajgopalPandilwar/abhyasfitness/blob/06d80a91b1034178b7ba2b53895b3ea4a9e46586/README.md#L122",
    "tag": "Community build"
  },
  {
    "id": "pawan",
    "platform": "YouTube",
    "author": "Code With Pawan",
    "title": "Reverse engineering a website",
    "description": "A practical demo of turning a site into a prompt you can use for your own build.",
    "url": "https://www.youtube.com/watch?v=rzXdqTG8OXg",
    "tag": "Demo",
    "date": "2026-09-23",
    "embed": {
      "kind": "youtube",
      "id": "rzXdqTG8OXg"
    },
    "metric": "259 views"
  },
  {
    "id": "sukh",
    "platform": "Instagram",
    "author": "Sukh Singh",
    "title": "From a webpage to a starting prompt",
    "description": "A quick demo of using GitReverse with websites and public GitHub projects.",
    "url": "https://www.instagram.com/reel/DdTgqVYvIAA/",
    "tag": "Demo",
    "date": "2026-09-15",
    "embed": {
      "kind": "instagram",
      "id": "DdTgqVYvIAA"
    }
  },
  {
    "id": "tom-doerr",
    "platform": "X",
    "author": "Tom Dörr",
    "title": "One prompt for your coding agent",
    "description": "Tom shares how GitReverse packages public repository context for tools like Cursor, Claude Code, and Codex.",
    "url": "https://x.com/tom_doerr/status/2086096620987293769",
    "tag": "Community post",
    "embed": {
      "kind": "x",
      "id": "2086096620987293769"
    }
  },
  {
    "id": "vlad",
    "platform": "YouTube",
    "author": "Vlad @Joinee",
    "title": "Reconstructing repo prompts",
    "description": "A short video introducing the repo-to-prompt workflow.",
    "url": "https://www.youtube.com/shorts/k083W4_rp3I",
    "tag": "Demo",
    "date": "2026-05-03",
    "embed": {
      "kind": "youtubeShort",
      "id": "k083W4_rp3I"
    },
    "metric": "14.2K views"
  },
  {
    "id": "techinsixty",
    "platform": "Instagram",
    "author": "Techinsixty",
    "title": "A GitReverse walkthrough",
    "description": "A practical introduction to turning a public GitHub repo into a plain-language prompt.",
    "url": "https://www.instagram.com/reel/DWwUaulDcAL/",
    "tag": "Demo",
    "date": "2026-04-05",
    "embed": {
      "kind": "instagram",
      "id": "DWwUaulDcAL"
    },
    "metric": "350 likes"
  },
  {
    "id": "sai-jeevan",
    "platform": "LinkedIn",
    "author": "Sai Jeevan Puchakayala",
    "title": "Exploring the prompt behind a repo",
    "description": "Sai shares why a reconstructed prompt can be a useful way to explore a project’s intent.",
    "url": "https://www.linkedin.com/posts/saijeevanpuchakayala_you-can-now-reverse-engineer-a-github-repo-activity-7445826666444242944-L_W2",
    "tag": "Community post"
  },
  {
    "id": "ig-DbwmzxQESCH",
    "platform": "Instagram",
    "author": "Lucas Alves · Automatrix",
    "title": "Vibe coding in reverse",
    "description": "Lucas explains what GitReverse reads and covers both repo prompts and website design briefs.",
    "url": "https://www.instagram.com/reel/DbwmzxQESCH/",
    "tag": "Demo",
    "date": "2026-08-08",
    "metric": "38 likes",
    "embed": {
      "kind": "instagram",
      "id": "DbwmzxQESCH"
    }
  },
  {
    "id": "ig-DfsxBGSEl3S",
    "platform": "Instagram",
    "author": "Matheus Marcondes",
    "title": "Repo, prompt, and diagram",
    "description": "A Portuguese-language roundup comparing different ways to explore a GitHub repo.",
    "url": "https://www.instagram.com/reel/DfsxBGSEl3S/",
    "tag": "Tool roundup",
    "date": "2026-11-13",
    "metric": "34 likes",
    "embed": {
      "kind": "instagram",
      "id": "DfsxBGSEl3S"
    }
  },
  {
    "id": "ig-Dc3Db1BtUzH",
    "platform": "Instagram",
    "author": "Aria Ramin",
    "title": "A starting point for unfamiliar repositories",
    "description": "Aria explains how a reconstructed prompt helps orient an AI coding tool and where it falls short.",
    "url": "https://www.instagram.com/reel/Dc3Db1BtUzH/",
    "tag": "Demo",
    "date": "2026-09-04",
    "metric": "31 likes",
    "embed": {
      "kind": "instagram",
      "id": "Dc3Db1BtUzH"
    }
  },
  {
    "id": "ig-DcWbQRnAFc0",
    "platform": "Instagram",
    "author": "EZ Tech with Peter",
    "title": "Learn from a repo instead of copying it",
    "description": "Peter shares the GitReverse shortcut for developers learning from public repos.",
    "url": "https://www.instagram.com/reel/DcWbQRnAFc0/",
    "tag": "Demo",
    "date": "2026-08-22",
    "metric": "27 likes",
    "embed": {
      "kind": "instagram",
      "id": "DcWbQRnAFc0"
    }
  },
  {
    "id": "ig-DbGHvTLMCZP",
    "platform": "Instagram",
    "author": "speedy_devv",
    "title": "What a reconstructed prompt actually is",
    "description": "Explains the difference between generating a starting prompt and recovering the original author’s prompt.",
    "url": "https://www.instagram.com/reel/DbGHvTLMCZP/",
    "tag": "Demo",
    "date": "2026-07-22",
    "metric": "22 likes",
    "embed": {
      "kind": "instagram",
      "id": "DbGHvTLMCZP"
    }
  },
  {
    "id": "ig-DYCezholOYv",
    "platform": "Instagram",
    "author": "Rejoicehub LLP",
    "title": "The thinking behind a GitHub repo",
    "description": "Rejoicehub introduces GitReverse as a way to explore how a public repository is put together.",
    "url": "https://www.instagram.com/reel/DYCezholOYv/",
    "tag": "Demo",
    "date": "2026-05-07",
    "metric": "20 likes",
    "embed": {
      "kind": "instagram",
      "id": "DYCezholOYv"
    }
  },
  {
    "id": "ig-DbCmWRDPPV9",
    "platform": "Instagram",
    "author": "Steven Grant Tech",
    "title": "One prompt from a repo or website",
    "description": "Steven shows the repo and website workflows for coding agents.",
    "url": "https://www.instagram.com/reel/DbCmWRDPPV9/",
    "tag": "Demo",
    "date": "2026-07-21",
    "metric": "18 likes",
    "embed": {
      "kind": "instagram",
      "id": "DbCmWRDPPV9"
    }
  },
  {
    "id": "ig-DfrsGWAJUxu",
    "platform": "Instagram",
    "author": "Chanchal Malawat",
    "title": "From GitHub to Claude or Cursor",
    "description": "A short demo on generating context before reading a codebase in detail.",
    "url": "https://www.instagram.com/reel/DfrsGWAJUxu/",
    "tag": "Demo",
    "date": "2026-11-13",
    "metric": "17 likes",
    "embed": {
      "kind": "instagram",
      "id": "DfrsGWAJUxu"
    }
  },
  {
    "id": "ig-De2NwayAWX6",
    "platform": "Instagram",
    "author": "Ikram Rana",
    "title": "Architecture and build patterns",
    "description": "Ikram walks through entering a repo link or swapping the domain to generate a structured prompt.",
    "url": "https://www.instagram.com/reel/De2NwayAWX6/",
    "tag": "Demo",
    "date": "2026-10-23",
    "metric": "13 likes",
    "embed": {
      "kind": "instagram",
      "id": "De2NwayAWX6"
    }
  },
  {
    "id": "ig-DWpCOVzDEP9",
    "platform": "Instagram",
    "author": "Altobolt",
    "title": "A shareable prompt for a public repo",
    "description": "A launch-week walkthrough that uses the Next.js repo to illustrate GitReverse’s shareable URL.",
    "url": "https://www.instagram.com/reel/DWpCOVzDEP9/",
    "tag": "Demo",
    "date": "2026-04-02",
    "metric": "6 likes",
    "embed": {
      "kind": "instagram",
      "id": "DWpCOVzDEP9"
    }
  },
  {
    "id": "ig-DYVap2uCBLp",
    "platform": "Instagram",
    "author": "Dann Paker",
    "title": "An open-source GitReverse overview",
    "description": "Dann introduces the GitReverse project and its uses for browsing unfamiliar codebases.",
    "url": "https://www.instagram.com/reel/DYVap2uCBLp/",
    "tag": "Demo",
    "date": "2026-05-14",
    "embed": {
      "kind": "instagram",
      "id": "DYVap2uCBLp"
    }
  },
  {
    "id": "ig-DgPjkWIhoNN",
    "platform": "Instagram",
    "author": "g0dmode.ai",
    "title": "What GitReverse reads from a repo",
    "description": "A short explanation of the README and top-level file tree as inputs to a starter prompt.",
    "url": "https://www.instagram.com/reel/DgPjkWIhoNN/",
    "tag": "Demo",
    "date": "2026-11-27",
    "embed": {
      "kind": "instagram",
      "id": "DgPjkWIhoNN"
    }
  },
  {
    "id": "ig-DfuzqZbCGVO",
    "platform": "Instagram",
    "author": "Marketing by Spencer",
    "title": "A brief for a new website feature",
    "description": "Spencer suggests using a public site or repo as a starting reference for calculators, dashboards, and booking tools.",
    "url": "https://www.instagram.com/p/DfuzqZbCGVO/",
    "tag": "Use case",
    "date": "2026-11-14",
    "metric": "4 likes",
    "embed": {
      "kind": "instagramPost",
      "id": "DfuzqZbCGVO"
    }
  },
  {
    "id": "yt-q7LWVkBn-hk",
    "platform": "YouTube",
    "author": "鲲鹏Talk",
    "title": "A Mandarin walkthrough of GitReverse",
    "description": "A full Mandarin-language introduction to using a public repository to generate a natural-language prompt.",
    "url": "https://www.youtube.com/watch?v=q7LWVkBn-hk",
    "tag": "Walkthrough",
    "metric": "335 views",
    "embed": {
      "kind": "youtube",
      "id": "q7LWVkBn-hk"
    }
  },
  {
    "id": "yt-k-cLjwTvSig",
    "platform": "YouTube",
    "author": "TechWorld with Abdul",
    "title": "Four URLs for understanding an AI repo",
    "description": "GitReverse appears at 1:01 alongside tools for repo chat, summaries, and diagrams.",
    "url": "https://www.youtube.com/watch?v=k-cLjwTvSig&t=61s",
    "tag": "Roundup",
    "metric": "385 views",
    "embed": {
      "kind": "youtube",
      "id": "k-cLjwTvSig",
      "start": 61
    }
  },
  {
    "id": "yt-GFtB_tn8yOA",
    "platform": "YouTube",
    "author": "aiwithsurabhi",
    "title": "Type GitReverse into the repo address",
    "description": "A short introduction to the URL shortcut.",
    "url": "https://www.youtube.com/shorts/GFtB_tn8yOA",
    "tag": "Demo",
    "metric": "1.5K views",
    "embed": {
      "kind": "youtubeShort",
      "id": "GFtB_tn8yOA"
    }
  },
  {
    "id": "yt-qzuFXDnTvOM",
    "platform": "YouTube",
    "author": "Hexabirds",
    "title": "Repo prompts for Claude and Cursor",
    "description": "Hexabirds shows a public GitHub repository as the starting point for an AI coding prompt.",
    "url": "https://www.youtube.com/shorts/qzuFXDnTvOM",
    "tag": "Demo",
    "metric": "1.5K views",
    "embed": {
      "kind": "youtubeShort",
      "id": "qzuFXDnTvOM"
    }
  },
  {
    "id": "yt-r-5WHHPgCc4",
    "platform": "YouTube",
    "author": "AIbyKrish",
    "title": "Turn a public repo into a starting prompt",
    "description": "A quick overview of the free GitReverse workflow for coding agents.",
    "url": "https://www.youtube.com/shorts/r-5WHHPgCc4",
    "tag": "Demo",
    "metric": "79 views",
    "embed": {
      "kind": "youtubeShort",
      "id": "r-5WHHPgCc4"
    }
  },
  {
    "id": "yt-yHAHDqeP2gY",
    "platform": "YouTube",
    "author": "AI TOPPER",
    "title": "A Hindi GitReverse tutorial",
    "description": "A Hindi-language introduction to generating an AI prompt from a GitHub project.",
    "url": "https://www.youtube.com/shorts/yHAHDqeP2gY",
    "tag": "Demo",
    "metric": "46 views",
    "embed": {
      "kind": "youtubeShort",
      "id": "yHAHDqeP2gY"
    }
  },
  {
    "id": "yt-tqnw_8om32s",
    "platform": "YouTube",
    "author": "new era devs",
    "title": "GitHub to GitReverse",
    "description": "A quick Short on swapping the GitHub domain to get a repo prompt.",
    "url": "https://www.youtube.com/shorts/tqnw_8om32s",
    "tag": "Demo",
    "metric": "29 views",
    "embed": {
      "kind": "youtubeShort",
      "id": "tqnw_8om32s"
    }
  }
];

/** Only known video posts; generic social embeds can be text or photos. */
export function isCommunityVideo(post: CommunityPost): boolean {
  const kind = post.embed?.kind;
  return post.media === "video" || kind === "youtube" || kind === "youtubeShort" || kind === "instagram" || kind === "tiktok";
}

export function embedSource(embed: Embed): string | null {
  switch (embed.kind) {
    case "x":
      return /^\d{16,22}$/.test(embed.id)
        ? `https://platform.twitter.com/embed/Tweet.html?id=${embed.id}&dnt=true&theme=light` : null;
    case "youtube":
    case "youtubeShort":
      return /^[\w-]{11}$/.test(embed.id) ? `https://www.youtube-nocookie.com/embed/${embed.id}${embed.start && Number.isSafeInteger(embed.start) && embed.start > 0 ? `?start=${embed.start}` : ""}` : null;
    case "tiktok":
      return /^\d{19,22}$/.test(embed.id) ? `https://www.tiktok.com/player/v1/${embed.id}` : null;
    case "instagram":
    case "instagramPost":
      return /^[\w-]{5,25}$/.test(embed.id) ? `https://www.instagram.com/${embed.kind === "instagramPost" ? "p" : "reel"}/${embed.id}/embed/` : null;
  }
}
