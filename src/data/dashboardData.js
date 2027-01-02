export const initialApplications = [
  {
    id: "application-linear",
    company: "Linear",
    title: "Product Designer",
    location: "Remote",
    type: "Full-time",
    salary: "$145k–$175k",
    applied: "2026-12-27",
    status: "Interview",
    description:
      "Design clear, thoughtful product experiences for teams building software.",
    url: "https://linear.app/careers",
    notes: "Recruiter screen completed. Prepare portfolio walkthrough.",
    tone: "indigo",
  },
  {
    id: "application-notion",
    company: "Notion",
    title: "UX Designer",
    location: "New York, NY",
    type: "Full-time",
    salary: "$130k–$160k",
    applied: "2026-12-22",
    status: "Applied",
    description:
      "Help make collaboration feel natural for teams of every size.",
    url: "https://www.notion.so/careers",
    notes: "Applied through company careers page.",
    tone: "ink",
  },
  {
    id: "application-figma",
    company: "Figma",
    title: "Senior Product Designer",
    location: "San Francisco, CA",
    type: "Full-time",
    salary: "$160k–$195k",
    applied: "2026-12-18",
    status: "Offer",
    description: "Shape tools that help people turn ideas into products.",
    url: "https://www.figma.com/careers/",
    notes: "Review offer details and follow up with recruiter.",
    tone: "rose",
  },
  {
    id: "application-stripe",
    company: "Stripe",
    title: "Product Design Lead",
    location: "Remote",
    type: "Contract",
    salary: "$120–$150 / hour",
    applied: "2026-12-12",
    status: "Interview",
    description:
      "Work with product and engineering to simplify online payments.",
    url: "https://stripe.com/jobs",
    notes: "Panel interview scheduled for next week.",
    tone: "purple",
  },
  {
    id: "application-webflow",
    company: "Webflow",
    title: "UX Researcher",
    location: "Remote",
    type: "Part-time",
    salary: "$90k–$110k",
    applied: "2026-12-08",
    status: "Rejected",
    description: "Bring customer insights into the product design process.",
    url: "https://webflow.com/careers",
    notes: "Thank-you note sent after final round.",
    tone: "blue",
  },
];

export const statusColors = {
  Applied: "#5669e8",
  Interview: "#a080ef",
  Offer: "#35ad81",
  Rejected: "#ef8d70",
};

export const APPLICATIONS_STORAGE_KEY = "smartjob.applications.v1";

const applicationStatuses = new Set(Object.keys(statusColors));
const jobTypes = new Set(["Full-time", "Part-time", "Contract", "Internship"]);

export function isValidApplicationDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return false;

  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysByMonth = [
    31,
    isLeapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  return day <= daysByMonth[month - 1];
}

export function isValidApplicationList(value) {
  if (!Array.isArray(value)) return false;

  const ids = new Set();
  for (const application of value) {
    if (
      !application ||
      typeof application !== "object" ||
      typeof application.id !== "string" ||
      !application.id.trim() ||
      ids.has(application.id) ||
      typeof application.company !== "string" ||
      typeof application.title !== "string" ||
      typeof application.location !== "string" ||
      !jobTypes.has(application.type) ||
      typeof application.salary !== "string" ||
      !isValidApplicationDate(application.applied) ||
      (application.interviewDate !== undefined &&
        application.interviewDate !== "" &&
        (typeof application.interviewDate !== "string" ||
          !isValidApplicationDate(application.interviewDate))) ||
      !applicationStatuses.has(application.status) ||
      typeof application.description !== "string" ||
      typeof application.url !== "string" ||
      typeof application.notes !== "string"
    )
      return false;

    ids.add(application.id);
  }

  return true;
}
