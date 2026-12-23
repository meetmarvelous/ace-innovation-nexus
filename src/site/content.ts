// All copy for the public site lives here. Case studies and client brands are
// managed in the admin panel; the case studies below are what visitors see while
// those load, or if the database can't be reached.

export const PHONE_DISPLAY = '+234 813 391 5634';
export const PHONE = '+2348133915634';
export const EMAIL = 'aceinnovationnexus@gmail.com';
export const ACEDEMY_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSdjdkSw7tPn6kz7WtXj2whf4KjvDveCHMqfn5VYv-WZZjlMzw/viewform';
export const wa = (text: string) => `https://wa.me/2348133915634?text=${encodeURIComponent(text)}`;

export const SERVICES = [
  {
    id: "ads",
    title: "Marketing and paid ads",
    short: "Facebook, Instagram, Google and WhatsApp campaigns planned around your sales goals.",
    long: "You have something people want, but new customers arrive by luck. We plan the campaign around the sale you need, run it, and show you each month what it brought in.",
    items: [
      "Campaign plan tied to a sales goal",
      "Facebook, Instagram, Google and WhatsApp ads",
      "Ad creative and copy made by our own team",
      "A clear report every month"
    ]
  },
  {
    id: "brand",
    title: "Branding and design",
    short: "Logos, identity, packaging and campaign creative people recognise and trust.",
    long: "If your sign, your Instagram and your packaging look like three different businesses, customers hesitate. We give you one look and the rules to keep it.",
    items: [
      "Logo and brand identity",
      "Packaging and print",
      "Campaign creative",
      "Brand guidelines your team can follow"
    ]
  },
  {
    id: "content",
    title: "Content, photo and video",
    short: "Product shoots, reels and social content produced by our in-house team.",
    long: "People decide with their eyes. We photograph and film your real place, people and product, then turn each shoot into weeks of content.",
    items: [
      "Product and location photography",
      "Short-form video and reels",
      "Event coverage before, during and after",
      "Social content planned and posted"
    ]
  },
  {
    id: "web",
    title: "Websites and mobile apps",
    short: "Fast, mobile-first sites and apps that work well on Nigerian networks.",
    long: "Most of your customers will meet you on a phone, often on a weak connection. We design and build for that first.",
    items: [
      "Business websites and landing pages",
      "Mobile apps and web dashboards",
      "UI and UX design",
      "White-label builds for other agencies"
    ]
  },
  {
    id: "seo",
    title: "Search engine optimisation",
    short: "Technical, on-page and local SEO, so customers in Ibadan, Lagos and beyond find you.",
    long: "When someone searches for what you sell in your city, you should be there. We fix the site, the pages and your local listing so that you are.",
    items: [
      "Technical fixes and site speed",
      "Page titles, content and structure",
      "Google Business Profile and local search",
      "Tracking tied to enquiries"
    ]
  },
  {
    id: "training",
    title: "Training for teams",
    short: "Practical digital skills for students, professionals and staff.",
    long: "Some businesses want the skill in-house. We train your people on live briefs, taught by practitioners. Individuals can learn free through ACEDEMY.",
    items: [
      "Marketing, design, photo, video and web",
      "Taught by working professionals",
      "Hands-on projects",
      "Programmes for schools and organisations"
    ]
  }
];

export interface Story {
  slug: string;
  client: string;
  title: string;
  summary: string;
  category: string;
  facts: { value: string; label: string }[];
  why: string[];
  did: string[];
  scope: string[];
  image: string;
  imageWidth: number;
  imageHeight: number;
  /** Background colour class. */
  tone: string;
  /** True for photos and posters, which fill the card. Logos sit inside it. */
  cover: boolean;
  link?: { href: string; label: string };
}

export const STORIES: Story[] = [
  {
    slug: "bbfresh-seafood-experience",
    client: "BBFresh Seafood Experience",
    title: "Taking a seafood festival from 30 varieties to 50",
    summary: "The first edition drew about 500 guests. BBFresh wanted the second to be bigger, and full of people who came for more than the food.",
    category: "Digital Marketing",
    facts: [
      {
        value: "500",
        label: "guests at the first edition"
      },
      {
        value: "30+",
        label: "seafood varieties shown the first time"
      },
      {
        value: "50",
        label: "varieties as the headline of 2.0"
      }
    ],
    why: [
      "The maiden edition had worked: more than 30 varieties of seafood and about 500 guests. The job was to build on that and make 2.0 an event about seafood, culture, healthy living, business and community."
    ],
    did: [
      "We built the campaign around one easy idea, The Big 50, and ran it through the brand identity, product photography, video and social media.",
      "Promotional content set the expectation, event creatives explained the experience, and steady audience engagement kept people talking up to the day."
    ],
    scope: [
      "Brand identity redesign",
      "Product photography",
      "Video production",
      "Social media campaigns"
    ],
    image: "/images/site/bbfresh-poster.webp",
    imageWidth: 1195,
    imageHeight: 536,
    tone: "c-bb",
    cover: true
  },
  {
    slug: "find-me-an-internship",
    client: "Find Me An Internship",
    title: "A way past “no experience, no job”",
    summary: "A platform that matches African students with organisations ready to give them a real internship.",
    category: "Tech Products",
    facts: [
      {
        value: "500+",
        label: "students placed"
      },
      {
        value: "85%",
        label: "employment rate"
      },
      {
        value: "120+",
        label: "partner organisations"
      }
    ],
    why: [
      "Talent is everywhere; opportunity is not. Students cannot get experience without a job, or a job without experience."
    ],
    did: [
      "Discover: students find internships that fit their course and career goals.",
      "Verify: candidates and organisations are both vetted, so the experience is safer for everyone.",
      "Connect: one application process takes a student from opportunity to placement."
    ],
    scope: [
      "Mobile app development",
      "Web dashboard",
      "UI and UX design",
      "SEO and content marketing"
    ],
    image: "/images/site/case-fmai.webp",
    imageWidth: 397,
    imageHeight: 185,
    tone: "c-fm",
    cover: false,
    link: {
      href: "https://findmeaninternship.com/",
      label: "Visit findmeaninternship.com"
    }
  },
  {
    slug: "acedemy",
    client: "ACEDEMY",
    title: "A free digital skills school people actually finish",
    summary: "We built our own training programme, and marketed it the way we market our clients.",
    category: "Digital Marketing",
    facts: [
      {
        value: "100+",
        label: "students enrolled"
      },
      {
        value: "55%",
        label: "enrolment growth"
      },
      {
        value: "80.6%",
        label: "completion rate"
      }
    ],
    why: [
      "Many young people want digital and creative skills but have no access to practical, structured training."
    ],
    did: [
      "We designed a course where every lesson leads to an assignment, and learners work in teams on briefs that look like real ones.",
      "Facebook and Instagram ads, WhatsApp and content brought learners in. Community support helped them stay to the end."
    ],
    scope: [
      "Facebook and Instagram ads",
      "WhatsApp marketing",
      "Content creation",
      "Web design"
    ],
    image: "/images/site/case-acedemy.webp",
    imageWidth: 267,
    imageHeight: 297,
    tone: "c-ac",
    cover: false,
    link: {
      href: "/acedemy",
      label: "See the programme"
    }
  },
  {
    slug: "upgrade-conference",
    client: "Upgrade Conference",
    title: "Making one conference last longer than one day",
    summary: "EmpowerEdge Initiative needed people to hear about Upgrade Conference 2.0 beforehand, and keep talking about it afterwards.",
    category: "Digital Marketing",
    facts: [
      {
        value: "1,000+",
        label: "expected attendees"
      },
      {
        value: "2.0",
        label: "the edition we covered"
      },
      {
        value: "3",
        label: "phases: before, during and after"
      }
    ],
    why: [
      "The conference needed visibility before the doors opened, live coverage while it ran, and a conversation that carried on once everyone went home."
    ],
    did: [
      "Before the event, publicity and promotional content built awareness and anticipation.",
      "On the day, our team covered the conference in real time.",
      "Afterwards, highlights and recap stories extended its reach beyond the room."
    ],
    scope: [
      "Pre-event publicity",
      "Live event coverage",
      "Highlights and recap content"
    ],
    image: "/images/site/case-upgrade.webp",
    imageWidth: 300,
    imageHeight: 325,
    tone: "c-up",
    cover: false
  }
];

export const TEAM = [
  {
    id: "peace",
    name: "Ikeoluwa Peace Abiodun",
    role: "Founder and Chief Operating Officer",
    bio: "Runs operations and makes sure every project is delivered. Trained in business administration, IT and cinematography."
  },
  {
    id: "ayomide",
    name: "Ale Ayomide",
    role: "Co-founder and Chief Marketing Officer",
    bio: "Leads marketing and growth: Google Ads, social campaigns, SEO and analytics."
  },
  {
    id: "evangel",
    name: "Evangel Afolabi",
    role: "Co-founder and Chief Product Officer",
    bio: "Turns a business problem into a product people can use, from strategy to interface."
  },
  {
    id: "marvelous",
    name: "Marvelous Adegbiji",
    role: "Co-founder and Chief Technology Officer",
    bio: "Builds the websites, apps and systems, and keeps them fast and secure."
  }
];

export const FAQ = [
  {
    q: "What will it cost?",
    a: "It depends on what you need, so we scope first. After a free consultation you get a written plan covering what we will do, how long it will take and what to expect, before you commit to anything."
  },
  {
    q: "Do you only work in Ibadan?",
    a: "No. We are headquartered in Jericho, Ibadan, and work with businesses across Nigeria, the rest of Africa, Europe and North America, in person or online."
  },
  {
    q: "How will I know it is working?",
    a: "You get clear reports tied to leads, sales and revenue. If something is not performing we tell you, along with the plan to fix it."
  },
  {
    q: "Can I hire you for just one thing?",
    a: "Yes. Some clients come for one shoot or one website. Others hand us everything so that strategy, creative, media and technology sit with one team."
  },
  {
    q: "Do you build for other agencies?",
    a: "Yes, we build websites and apps under your brand for your clients. The partnerships page explains how."
  }
];
