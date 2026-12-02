export type Platform = "X" | "Instagram" | "YouTube" | "LinkedIn" | "GitHub";
export type Embed = { kind: "x" | "youtube" | "youtubeShort" | "instagram"; id: string };
export type CommunityPost = {
  id: string; platform: Platform; author: string; title: string; description: string;
  url: string; tag: string; date?: string; metric?: string; embed?: Embed;
};

/** Public originals, curated by hand. Metrics are labeled snapshots, never a live total. */
export const communityPosts: CommunityPost[] = [
  {
    "id": "launch",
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
  }
];

export function embedSource(embed: Embed): string | null {
  switch (embed.kind) {
    case "x":
      return /^\d{16,22}$/.test(embed.id)
        ? `https://platform.twitter.com/embed/Tweet.html?id=${embed.id}&dnt=true&theme=light` : null;
    case "youtube":
    case "youtubeShort":
      return /^[\w-]{11}$/.test(embed.id) ? `https://www.youtube-nocookie.com/embed/${embed.id}` : null;
    case "instagram":
      return /^[\w-]{5,25}$/.test(embed.id) ? `https://www.instagram.com/reel/${embed.id}/embed/` : null;
  }
}
