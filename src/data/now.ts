// What Upmaru is building. Keep this in line with https://upmaru.com, which is
// the public source for each product's description and status.
// `part` is the matching part of the drawing in src/utils/upmaruScene.ts.
export const NOW_BUILDING = [
  {
    part: "macus",
    question: "Where agents work",
    products: [
      { name: "Macus", href: "https://upmaru.com/products/macus" },
      { name: "Omacus", href: "https://upmaru.com/products/omacus" },
    ],
    answer:
      "Macus gives agents a Linux machine on your Mac, so they install packages and run tests there instead of on your own system. Omacus will do the same on Omarchy, without a virtual machine.",
  },
  {
    part: "exos",
    question: "What they’re allowed to do",
    products: [{ name: "ExOS", href: "https://upmaru.com/products/exos" }],
    answer:
      "ExOS sits between an agent and the machine. It checks each request against your permissions, waits for your approval before anything changes and records what happened.",
  },
  {
    part: "memovee",
    question: "What they remember",
    products: [
      { name: "Memovee", href: "https://memovee.com" },
      { name: "Source", href: "https://github.com/kritama/memovee" },
    ],
    answer:
      "Memovee is the computer that remembers you. It will keep your facts, preferences and decisions whichever agent you use, and record whether you said something or an agent inferred it.",
  },
  {
    part: "tama",
    question: "How they work together",
    products: [{ name: "Tama", href: "https://kritama.com" }],
    answer:
      "Tama coordinates agents through workflows your team has tested and approved, and asks for help when a step needs review. You define it all in Terraform.",
  },
  {
    part: "opsmaru",
    question: "When one machine isn’t enough",
    products: [{ name: "Opsmaru", href: "https://opsmaru.dev" }],
    answer:
      "Opsmaru will run ExOS machines in your own cloud accounts as one pool of compute, and decide which of them takes each piece of work.",
  },
];
