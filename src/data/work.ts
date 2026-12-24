export interface Work {
  problem: string;
  name: string;
  answer: string;
  /** Dates place the project on the timeline rule above each entry. */
  start: string;
  end: string;
  when: string;
  links: { label: string; href: string }[];
}

const NOW = "2026-12-31";

export const WORK: Work[] = [
  {
    problem: "Piping data into a container over TLS could cut off the reply.",
    name: "Teals, and a fix in Erlang/OTP",
    answer:
      "I traced it to how Erlang handles a half-closed TLS 1.3 connection, reported it, and had a related fix merged into OTP. Teals is the library I wrote so the rest of the reply gets through. It’s built on rustls, and in its benchmarks the server used 49 to 65% less CPU per handshake than OTP 27.",
    start: "2026-11-27",
    end: NOW,
    when: "2026",
    links: [
      { label: "Teals", href: "https://github.com/upmaru/teals" },
      {
        label: "The OTP fix",
        href: "https://github.com/erlang/otp/pull/12352",
      },
    ],
  },
  {
    problem:
      "An agent with hundreds of tools fills its context before it starts.",
    name: "Tama Dex",
    answer:
      "Indexes every operation an agent could run and gives it two tools instead, search and execute. Search only shows what that agent is allowed to use, and execute checks again before anything runs.",
    start: "2026-11-12",
    end: NOW,
    when: "2026",
    links: [{ label: "Tama Dex", href: "https://github.com/kritama/tama-dex" }],
  },
  {
    problem: "Production containers carry a shell that only an attacker needs.",
    name: "Hako",
    answer:
      "Packages Elixir releases and Linux programs into container images with no shell and no root user, without a Dockerfile. If a shell, a package manager or curl slips in, the build fails.",
    start: "2026-12-17",
    end: NOW,
    when: "2026",
    links: [
      { label: "Hako", href: "https://github.com/upmaru/hako" },
      {
        label: "Why we built it",
        href: "https://upmaru.com/blog/introducing-hako",
      },
    ],
  },
  {
    problem: "Film search works best when you already know the title.",
    name: "Memovee, as a movie app",
    answer:
      "AI-powered movie discovery with custom dashboards for Apple TV. I shipped it on the web, iOS and Apple TV, and subscriptions launched in July 2026. The name now belongs to what I’m building next, a memory your agents share.",
    start: "2026-07-01",
    end: "2026-07-31",
    when: "2026",
    links: [],
  },
  {
    problem: "Most teams don’t need Kubernetes to run on their own cloud.",
    name: "Opsmaru, as a deployment platform",
    answer:
      "Before agents, Opsmaru turned your own AWS account into a place to deploy apps. Uplink ran inside the cluster and handled releases, load balancing and the resources apps asked for, and Terraform modules set up the servers.",
    start: "2021-11-23",
    end: "2026-06-12",
    when: "2021 to 2026",
    links: [
      { label: "Uplink", href: "https://github.com/upmaru/uplink" },
      {
        label: "How Uplink sets up its own database",
        href: "/posts/self-provisioning-ecto-based-application/",
      },
    ],
  },
  {
    problem: "Deploying a small app meant shipping hundreds of megabytes.",
    name: "PAKman",
    answer:
      "A build system that turns an app into a small Alpine Linux package instead of a Docker image. It runs in GitHub Actions, and servers install the result with the package manager they already have.",
    start: "2019-12-15",
    end: "2026-05-20",
    when: "2019 to 2026",
    links: [
      { label: "PAKman", href: "https://github.com/upmaru/pakman" },
      { label: "Why I created it", href: "/posts/why-i-created-pakman/" },
    ],
  },
  {
    problem: "LXD and Incus clusters need images from somewhere you control.",
    name: "Polar",
    answer:
      "An image server you host yourself. Each team gets its own space and credentials, and a companion tool, Icepak, publishes new images from GitHub Actions.",
    start: "2023-12-26",
    end: "2024-07-05",
    when: "2023 to 2024",
    links: [
      { label: "Polar", href: "https://github.com/upmaru/polar" },
      { label: "Icepak", href: "https://github.com/upmaru/icepak" },
    ],
  },
  {
    problem: "Knowing a record’s state doesn’t tell you who changed it.",
    name: "Eventful",
    answer:
      "A state machine for Elixir apps that keeps an audit trail. Every transition stores who made it and when, and guards block the ones that shouldn’t happen. It has been downloaded more than 28,000 times.",
    start: "2019-10-23",
    end: "2026-12-11",
    when: "2019 to 2026",
    links: [
      { label: "Eventful", href: "https://github.com/zacksiri/eventful" },
      { label: "Hex package", href: "https://hex.pm/packages/eventful" },
    ],
  },
  {
    problem: "New developers learn more from whole apps than from snippets.",
    name: "Codemy",
    answer:
      "Courses and screencasts on Rails, React and Elasticsearch, each built around a real open source app. Shopper is a full shopping cart and Writefully is a publishing engine. They’re archived now, and the code is still there to read.",
    start: "2013-04-24",
    end: "2019-01-29",
    when: "2013 to 2019",
    links: [
      {
        label: "Writefully",
        href: "https://github.com/code-ops-show/writefully-old",
      },
      { label: "Shopper", href: "https://github.com/code-ops-show/shopper" },
      {
        label: "Transponder",
        href: "https://github.com/code-ops-show/transponder",
      },
    ],
  },
];

export const UPSTREAM = [
  {
    project: "Erlang/OTP",
    fix: "TLS reads no longer hang after the other side closes",
    year: "2026",
    href: "https://github.com/erlang/otp/pull/12352",
  },
  {
    project: "Anubis MCP",
    fix: "Task workers keep the context of the request that started them",
    year: "2026",
    href: "https://github.com/zoedsoupe/anubis-mcp/pull/302",
  },
  {
    project: "polymorphic_embed",
    fix: "Fixed a crash when a parent field decides the embedded type",
    year: "2025",
    href: "https://github.com/mathieuprog/polymorphic_embed/pull/138",
  },
  {
    project: "rustler_precompiled",
    fix: "Recognises Alpine Linux build targets",
    year: "2024",
    href: "https://github.com/philss/rustler_precompiled/pull/81",
  },
  {
    project: "Elixir Nx (XLA)",
    fix: "Tightened the supported cuDNN version range",
    year: "2024",
    href: "https://github.com/elixir-nx/xla/pull/87",
  },
  {
    project: "LXC distrobuilder",
    fix: "Repaired image builds for Debian sid",
    year: "2024",
    href: "https://github.com/lxc/distrobuilder/pull/826",
  },
];
