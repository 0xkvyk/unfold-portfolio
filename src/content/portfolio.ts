export type PortfolioLink = { label: string; href: string }

export type PortfolioItem = {
  title: string
  text: string
  link?: PortfolioLink
  note?: string
}

export type PortfolioSection = {
  id: string
  title: string
  kicker: string
  accent: string
  intro: string
  items: PortfolioItem[]
}

export const DRAFT_NOTE = 'Draft text. Replace it with your own words in src/content/portfolio.ts.'

export const SECTIONS: PortfolioSection[] = [
  {
    id: 'about',
    title: 'About Kevin',
    kicker: 'About · Résumé · Contact',
    accent: '#426B52',
    intro: 'Based in Singapore. I work with IT systems and security, and I am building towards AI engineering.',
    items: [
      {
        title: 'Résumé',
        text: 'A one-page summary of my experience, education and skills.',
        link: { label: 'Download the résumé (PDF)', href: '/kevin-law-resume.pdf' },
        note: 'Add your PDF at public/kevin-law-resume.pdf, otherwise this link will not open.',
      },
      {
        title: 'What I am working on',
        text: 'Agents, retrieval-augmented generation, architecture and deployment, alongside a degree in computer science.',
      },
      {
        title: 'GitHub',
        text: 'My public projects and coursework.',
        link: { label: 'github.com/0xkvyk', href: 'https://github.com/0xkvyk' },
      },
      {
        title: 'Contact',
        text: 'Add your email address or LinkedIn link here.',
      },
    ],
  },
  {
    id: 'projects',
    title: 'Projects',
    kicker: 'Engineering · Security',
    accent: '#A78B6D',
    intro: 'Things I have built, from coursework to this site, and how I approach security work.',
    items: [
      {
        title: 'Best Cars dealership reviews',
        text: 'Full-stack capstone. Django, React and Express services with MongoDB, sentiment analysis of reviews, GitHub Actions CI, Docker and Kubernetes.',
        link: {
          label: 'View the repository',
          href: 'https://github.com/0xkvyk/xrwvm-fullstack_developer_capstone',
        },
        note: 'Check that this link matches your repository.',
      },
      {
        title: 'Paradise Nursery',
        text: 'A shopping cart app built with React and Redux.',
      },
      {
        title: 'Book review API',
        text: 'A Node.js and Express API for an online book review service.',
      },
      {
        title: 'Emotion detector',
        text: 'A Flask web app that uses Watson NLP to detect emotions in text.',
      },
      {
        title: 'UNFOLD, this site',
        text: 'A paper-craft Hallstatt that you launch a paper plane across. Built with Next.js, React Three Fiber and TypeScript.',
        link: { label: 'View the repository', href: 'https://github.com/0xkvyk/unfold-portfolio' },
      },
      {
        title: 'Security hardening method',
        text: 'Check first with a read-only script, review the results, then change only what needs changing. Record the before and after values, the evidence and a rollback.',
      },
    ],
  },
  {
    id: 'library',
    title: 'Library',
    kicker: 'Certifications · Education · Articles',
    accent: '#77966D',
    intro: 'Credentials, study and writing.',
    items: [
      {
        title: 'IBM Full Stack Software Developer Professional Certificate',
        text: 'Completed.',
        note: 'Add your credential verification link here.',
      },
      {
        title: 'BS Computer Science, University of the People',
        text: 'Planned start in January 2027.',
      },
      {
        title: 'Sophia courses',
        text: 'Completed, intended for transfer credit. Credit acceptance is the university’s decision.',
      },
      {
        title: 'Articles',
        text: 'Write-ups on what I build and what I learn will appear here.',
        note: 'No articles published yet.',
      },
    ],
  },
  {
    id: 'journey',
    title: 'Learning journey',
    kicker: 'Roadmap · Milestones · AI security',
    accent: '#367E91',
    intro: 'What I am learning now and where it is heading.',
    items: [
      {
        title: 'Eight-month AI engineering roadmap',
        text: 'Agents, retrieval-augmented generation, architecture and deployment, with a build project and a measurable milestone each month.',
      },
      {
        title: 'Milestones',
        text: 'Each milestone will appear here as a screenshot with a short note on what I learned.',
        note: 'No milestones published yet.',
      },
      {
        title: 'AI security',
        text: 'Studying how AI agents and retrieval systems can be attacked, and how to defend them.',
      },
      {
        title: 'Longer term',
        text: 'An online master’s degree in computer science or artificial intelligence.',
      },
    ],
  },
]

export function sectionById(id: string | null): PortfolioSection | null {
  if (!id) return null
  return SECTIONS.find((section) => section.id === id) ?? null
}
