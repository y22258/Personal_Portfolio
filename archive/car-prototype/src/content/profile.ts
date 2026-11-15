/**
 * Everything a visitor reads about you lives here — both the 3D world and the
 * classic (?classic) page render from this file. Replace the placeholders.
 */

export interface Skill {
  name: string
  /** 1–5 */
  level: number
}

export interface Project {
  id: string
  title: string
  summary: string
  role: string
  year: string
  tags: string[]
  link?: string
  repo?: string
  /** Path under /public, e.g. '/images/projects/project-a.jpg' */
  cover?: string
}

export interface ExperienceItem {
  period: string
  title: string
  org: string
  summary: string
}

export const profile = {
  name: '你的名字',
  englishName: 'Your Name',
  role: '職稱 / 專業領域',
  tagline: '用一句話說明你能為團隊帶來的價值。',
  location: 'Taipei, Taiwan',

  about: {
    paragraphs: [
      '這裡放你的自我介紹第一段：你是誰、你在做什麼、你在乎什麼。',
      '第二段可以說明你的工作方式、擅長解決的問題，或是一段讓人記住你的故事。',
    ],
    highlights: [
      { label: '年資', value: '5+ 年' },
      { label: '完成專案', value: '30+' },
      { label: '專長', value: '互動體驗' },
    ],
    interests: ['設計', '攝影', '登山', '開源', '音樂'],
  },

  skills: [
    {
      category: 'Frontend',
      items: [
        { name: 'React', level: 5 },
        { name: 'TypeScript', level: 5 },
        { name: 'Three.js', level: 4 },
        { name: 'CSS / Motion', level: 4 },
      ],
    },
    {
      category: 'Backend',
      items: [
        { name: 'Node.js', level: 4 },
        { name: 'PostgreSQL', level: 3 },
        { name: 'REST / GraphQL', level: 4 },
      ],
    },
    {
      category: 'Design & Tools',
      items: [
        { name: 'Figma', level: 4 },
        { name: 'Blender', level: 3 },
        { name: 'Git', level: 5 },
      ],
    },
  ] satisfies { category: string; items: Skill[] }[],

  projects: [
    {
      id: 'project-a',
      title: '專案 A',
      summary: '一句話描述專案解決了什麼問題，以及成果（最好有數字）。',
      role: '前端主導',
      year: '2026',
      tags: ['React', 'WebGL'],
      link: 'https://example.com',
    },
    {
      id: 'project-b',
      title: '專案 B',
      summary: '一句話描述專案解決了什麼問題，以及成果（最好有數字）。',
      role: '全端開發',
      year: '2025',
      tags: ['Node.js', 'PostgreSQL'],
    },
    {
      id: 'project-c',
      title: '專案 C',
      summary: '一句話描述專案解決了什麼問題，以及成果（最好有數字）。',
      role: 'UI/UX 設計',
      year: '2024',
      tags: ['Figma', 'Design System'],
    },
    {
      id: 'project-d',
      title: '專案 D',
      summary: '一句話描述專案解決了什麼問題，以及成果（最好有數字）。',
      role: '個人專案',
      year: '2024',
      tags: ['Three.js', 'Blender'],
      repo: 'https://github.com/',
    },
  ] satisfies Project[],

  experience: [
    { period: '2024 — 現在', title: '職稱', org: '公司名稱', summary: '主要負責的事情與代表性成果。' },
    { period: '2022 — 2024', title: '職稱', org: '公司名稱', summary: '主要負責的事情與代表性成果。' },
    { period: '2020 — 2022', title: '職稱', org: '公司名稱', summary: '主要負責的事情與代表性成果。' },
    { period: '2016 — 2020', title: '學位 / 科系', org: '學校名稱', summary: '相關的研究、社團或得獎。' },
  ] satisfies ExperienceItem[],

  contact: {
    email: 'hello@example.com',
    links: [
      { label: 'GitHub', url: 'https://github.com/' },
      { label: 'LinkedIn', url: 'https://www.linkedin.com/' },
      { label: 'Resume', url: '/resume.pdf' },
    ],
  },
}
