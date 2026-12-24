export interface Job {
  company: string;
  role: string;
  start: string;
  end: string;
  when: string;
  summary: string;
  /** Row in the timeline, and whether its name fits inside the bar. */
  row: number;
  label: "inside" | "after";
}

// Newest first.
export const CAREER: Job[] = [
  {
    company: "Upmaru",
    role: "Founder",
    start: "2023-01",
    end: "2026-12-31",
    when: "2023 to now",
    summary:
      "Building software that lets an organization own its AI: where agents run, what they remember and how they work together.",
    row: 0,
    label: "inside",
  },
  {
    company: "DeeMoney",
    role: "Chief Technology Officer",
    start: "2019-04",
    end: "2022-11",
    when: "2019 to 2022",
    summary:
      "Built the core banking platform and the engineering team behind a Thai money-transfer company.",
    row: 0,
    label: "inside",
  },
  {
    company: "Drivehub",
    role: "Interim CTO",
    start: "2017-01",
    end: "2018-07",
    when: "2017 to 2018",
    summary:
      "Took a car-rental booking product from nothing to launch and helped hire a team of about five. Revenue reached about 10 million baht a month within 10 months.",
    row: 1,
    label: "inside",
  },
  {
    company: "Artellectual",
    role: "Founder",
    start: "2016-02",
    end: "2019-04",
    when: "2016 to 2023",
    summary:
      "Product and engineering consulting for clients, paused while I was full-time at DeeMoney.",
    row: 2,
    label: "inside",
  },
  {
    company: "Uteeni",
    role: "CEO and CTO",
    start: "2015-01",
    end: "2016-01",
    when: "2015",
    summary:
      "Built the onboarding platform that brought more than 3,000 merchants onto a location-search service, and shipped its mobile app.",
    row: 0,
    label: "inside",
  },
  {
    company: "Moxy Street",
    role: "CTO",
    start: "2014-06",
    end: "2014-12-31",
    when: "2014",
    summary: "Moved the company’s platform from PHP and Magento to Rails.",
    row: 1,
    label: "after",
  },
  {
    company: "Oozou",
    role: "Developer",
    start: "2012-01",
    end: "2012-12-31",
    when: "2012",
    summary: "Ruby on Rails development.",
    row: 0,
    label: "inside",
  },
  {
    company: "Web Courses Bangkok",
    role: "Instructor",
    start: "2010-01",
    end: "2010-12-31",
    when: "2010",
    summary: "Taught web design and development.",
    row: 1,
    label: "after",
  },
];
