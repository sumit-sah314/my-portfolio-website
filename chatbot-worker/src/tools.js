// Sigma's tools. One runs on the server (search_site); the rest are actions the website carries
// out in the visitor's browser (scrolling, showing an email draft, a link, or a theme switch).
// Everything here is pure so it can be tested without network access.

export const SECTIONS = {
  about: "Introduction and bio at the top",
  highlights: "Highlights: Microsoft internship, Outstanding Undergraduate Student Award, PyTorch Conference, Intuimation",
  experience: "Work and research experience",
  education: "Education, coursework and skills",
  projects: "Projects",
  awards: "Awards and honors",
  talks: "Talks and publications",
  leadership: "Leadership and service",
  photos: "Photo gallery",
  contact: "Contact details at the bottom of the page",
};

export const LINKS = {
  resume: { label: "Sumit's resume (PDF)", url: "assets/Sumit-Sah-Resume.pdf" },
  blog: { label: "Sumit's blog", url: "blog/" },
  github: { label: "GitHub", url: "https://github.com/sumit-sah314" },
  linkedin: { label: "LinkedIn", url: "https://linkedin.com/in/sumit-sah-4a487622b" },
  youtube: { label: "Intuimation on YouTube", url: "https://youtube.com/@intuimation.314" },
};

export const THEMES = ["paper", "neural", "terminal"];

export const CONTACT_EMAIL = "sahsumit.dsml@gmail.com";
const MAX_SUBJECT = 150;
const MAX_BODY = 2500;

export const TOOLS = [
  {
    type: "function",
    function: {
      name: "search_site",
      description:
        "Search Sumit's resume, notes and website for facts. Use it when the CONTEXT you were given does not answer the question, or for a follow-up on a different topic.",
      parameters: {
        type: "object",
        properties: { query: { type: "string", description: "What to look for, in a few words." } },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "navigate_to_section",
      description:
        "Scroll the website to one of its sections. Use when the visitor asks to go to, see, show or open a part of the site.",
      parameters: {
        type: "object",
        properties: {
          section: {
            type: "string",
            enum: Object.keys(SECTIONS),
            description: Object.entries(SECTIONS)
              .map(([id, what]) => `${id}: ${what}`)
              .join("; "),
          },
        },
        required: ["section"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "draft_email",
      description: `Draft an email from the visitor to Sumit (${CONTACT_EMAIL}). The visitor sees the draft and can open it in their own email app or copy it; nothing is sent automatically. Write it in the visitor's voice, using only details the visitor gave plus facts about Sumit from the context. Use placeholders like [Your name] for anything the visitor didn't say.`,
      parameters: {
        type: "object",
        properties: {
          subject: { type: "string" },
          body: { type: "string", description: "Plain text, under 200 words, signed with the visitor's name or [Your name]." },
        },
        required: ["subject", "body"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "open_link",
      description: "Give the visitor a button to open Sumit's resume, blog, GitHub, LinkedIn or YouTube channel.",
      parameters: {
        type: "object",
        properties: { link: { type: "string", enum: Object.keys(LINKS) } },
        required: ["link"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "set_theme",
      description:
        "Switch the website's look: paper (math notebook, light), neural (machine learning, dark purple) or terminal (programming, dark green).",
      parameters: {
        type: "object",
        properties: { theme: { type: "string", enum: THEMES } },
        required: ["theme"],
      },
    },
  },
];

function parseArgs(raw) {
  if (raw && typeof raw === "object") return raw;
  try {
    const value = JSON.parse(raw || "{}");
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

const clip = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/**
 * Check a browser action requested by the model and turn it into what the widget runs.
 * Returns {action, result} where result is what the model is told, or {error}.
 * @param {string} name
 * @param {string | object} rawArgs
 */
export function clientAction(name, rawArgs) {
  const args = parseArgs(rawArgs);
  switch (name) {
    case "navigate_to_section": {
      if (!Object.hasOwn(SECTIONS, args.section)) return { error: `Unknown section. Use one of: ${Object.keys(SECTIONS).join(", ")}.` };
      return { action: { type: "navigate", section: args.section }, result: `Scrolled the page to the ${args.section} section.` };
    }
    case "draft_email": {
      const subject = clip(args.subject, MAX_SUBJECT);
      const body = clip(args.body, MAX_BODY);
      if (!subject || !body) return { error: "An email draft needs a subject and a body." };
      return {
        action: { type: "email", to: CONTACT_EMAIL, subject, body },
        result: "The draft is shown to the visitor with buttons to open it in their email app or copy it. Do not repeat the draft in your reply.",
      };
    }
    case "open_link": {
      const link = LINKS[args.link];
      if (!link) return { error: `Unknown link. Use one of: ${Object.keys(LINKS).join(", ")}.` };
      return { action: { type: "link", label: link.label, url: link.url }, result: `Showed the visitor a button to open ${link.label}.` };
    }
    case "set_theme": {
      if (!THEMES.includes(args.theme)) return { error: `Unknown theme. Use one of: ${THEMES.join(", ")}.` };
      return { action: { type: "theme", theme: args.theme }, result: `Switched the site to the ${args.theme} theme.` };
    }
    default:
      return { error: `Unknown tool: ${name}.` };
  }
}

/** The search query from a search_site call, or "" when it is missing. */
export function searchQuery(rawArgs) {
  return clip(parseArgs(rawArgs).query, 200);
}
